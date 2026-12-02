// Server-only Nasdaq chain fetch, shared by /api/option-chains and the daily
// snapshot job (/api/option-snapshot).
import { nasdaqChainUrl, parseNasdaqChain, buildChainSummary } from "./optionChain.mjs";

const TIMEOUT_MS = 10_000;
export const NASDAQ_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Origin: "https://www.nasdaq.com",
  Referer: "https://www.nasdaq.com/",
};

export async function fetchChainSummary(ticker, nowMs = Date.now()) {
  const res = await fetch(nasdaqChainUrl(ticker), {
    headers: NASDAQ_HEADERS,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const parsed = parseNasdaqChain(await res.json(), ticker);
  if (!parsed || parsed.contracts.length === 0) throw new Error("empty chain");
  const summary = buildChainSummary(parsed, nowMs);
  if (!summary) throw new Error("no underlying price");
  return summary;
}
