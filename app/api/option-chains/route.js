import { NextResponse } from "next/server";
import { OPTION_TICKERS, RISK_FREE_RATE } from "../../../lib/optionChain.mjs";
import { fetchChainSummary } from "../../../lib/optionChainFetch.mjs";
import { readSnapshotHistory } from "../../../lib/optionSnapshotStore.mjs";
import { cmIvSeries } from "../../../lib/optionSnapshots.mjs";
import { mapLimit } from "../../../lib/liveQuoteCache.mjs";

// Delayed option chains for /spread (Screen 3). Nasdaq's public chain JSON,
// parsed and summarized (ATM IV band, 25Δ skew, near-the-money contracts with
// IVs backed out of each side of the quote). Raw quotes stay runtime-only.
// 10-minute in-memory cache per ticker; a failed ticker keeps its last good
// summary (source "stale") or is reported in `errors`.

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 10 * 60 * 1000;
const FAILURE_TTL_MS = 60 * 1000;
const cache = new Map(); // ticker → { summary, fetchedAt }
const failures = new Map(); // ticker → { at, error }
let inFlight = null;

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
      cache.set(t, { summary: await fetchChainSummary(t), fetchedAt: Date.now() });
      failures.delete(t);
    } catch (err) {
      failures.set(t, { at: Date.now(), error: String(err?.message || err) });
    }
  });
}

export async function GET() {
  if (!inFlight) inFlight = refresh().finally(() => { inFlight = null; });
  const [, history] = await Promise.all([inFlight, readSnapshotHistory()]);
  const now = Date.now();
  const chains = {};
  const errors = {};
  for (const t of OPTION_TICKERS) {
    const c = cache.get(t);
    // nearMoney stays server-side: the page uses each expiry's ATM call/put.
    if (c) chains[t] = { ticker: c.summary.ticker, underlying: c.summary.underlying, expiries: c.summary.expiries, fetchedAt: new Date(c.fetchedAt).toISOString(), source: now - c.fetchedAt < CACHE_TTL_MS ? "live" : "stale" };
    const f = failures.get(t);
    if (f) errors[t] = f.error;
  }
  const source = Object.keys(chains).length === 0 ? "unavailable" : Object.keys(errors).length ? "partial" : "live";
  return NextResponse.json(
    {
      source,
      asOf: new Date(now).toISOString(),
      riskFreeRate: RISK_FREE_RATE,
      chains,
      errors,
      history: { configured: history.configured, days: history.entries.length, cmIv: cmIvSeries(history.entries), error: history.error },
    },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
  );
}
