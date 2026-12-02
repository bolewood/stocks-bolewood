import { NextResponse } from "next/server";
import { OPTION_TICKERS, nasdaqChainUrl, parseNasdaqChain, buildChainSummary } from "../../../lib/optionChain.mjs";
import { mapLimit } from "../../../lib/liveQuoteCache.mjs";

// Delayed option chains for /spread (Screen 3). Nasdaq's public chain JSON,
// parsed and summarized (ATM IV band, 25Δ skew, near-the-money contracts with
// IVs backed out of each side of the quote). Raw quotes stay runtime-only.
// 10-minute in-memory cache per ticker; a failed ticker keeps its last good
// summary (source "stale") or is reported in `errors`.

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 10 * 60 * 1000;
const FAILURE_TTL_MS = 60 * 1000;
const TIMEOUT_MS = 10_000;
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Origin: "https://www.nasdaq.com",
  Referer: "https://www.nasdaq.com/",
};

const cache = new Map(); // ticker → { summary, fetchedAt }
const failures = new Map(); // ticker → { at, error }
let inFlight = null;

async function fetchChain(ticker) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(nasdaqChainUrl(ticker), { headers: HEADERS, signal: ctrl.signal, cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const parsed = parseNasdaqChain(await res.json(), ticker);
    if (!parsed || parsed.contracts.length === 0) throw new Error("empty chain");
    const summary = buildChainSummary(parsed, Date.now());
    if (!summary) throw new Error("no underlying price");
    return summary;
  } finally {
    clearTimeout(timer);
  }
}

async function refresh() {
  const now = Date.now();
  const due = OPTION_TICKERS.filter((t) => {
    const c = cache.get(t);
    if (c && now - c.fetchedAt < CACHE_TTL_MS) return false;
    const f = failures.get(t);
    return !(f && now - f.at < FAILURE_TTL_MS);
  });
  await mapLimit(due, 2, async (t) => {
    try {
      cache.set(t, { summary: await fetchChain(t), fetchedAt: Date.now() });
      failures.delete(t);
    } catch (err) {
      failures.set(t, { at: Date.now(), error: String(err?.message || err) });
    }
  });
}

export async function GET() {
  if (!inFlight) inFlight = refresh().finally(() => { inFlight = null; });
  await inFlight;
  const now = Date.now();
  const chains = {};
  const errors = {};
  for (const t of OPTION_TICKERS) {
    const c = cache.get(t);
    if (c) chains[t] = { ...c.summary, fetchedAt: new Date(c.fetchedAt).toISOString(), source: now - c.fetchedAt < CACHE_TTL_MS ? "live" : "stale" };
    const f = failures.get(t);
    if (f) errors[t] = f.error;
  }
  const source = Object.keys(chains).length === 0 ? "unavailable" : Object.keys(errors).length ? "partial" : "live";
  return NextResponse.json(
    { source, asOf: new Date(now).toISOString(), riskFreeRate: 0.0378, chains, errors },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
  );
}
