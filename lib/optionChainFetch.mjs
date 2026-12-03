// Server-only Nasdaq chain fetch, shared by /api/option-chains and the daily
// snapshot job (/api/option-snapshot).
import { nasdaqChainUrl, parseNasdaqChain, buildChainSummary, remainingOffsets, mergeNasdaqPages, NASDAQ_LIMIT, NASDAQ_PAGE_SIZE } from "./optionChain.mjs";

const TIMEOUT_MS = 10_000;
export const NASDAQ_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Origin: "https://www.nasdaq.com",
  Referer: "https://www.nasdaq.com/",
};

async function fetchPageOnce(ticker, offset, limit) {
  const res = await fetch(nasdaqChainUrl(ticker, { offset, limit }), {
    headers: NASDAQ_HEADERS,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json?.data?.table?.rows?.length) throw new Error(json?.message || "no rows");
  return json;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Retries cover Nasdaq's transient empty answers (see optionChain.mjs).
async function fetchPage(ticker, offset, limit, { attempts, backoffMs }) {
  let err;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fetchPageOnce(ticker, offset, limit);
    } catch (e) {
      err = e;
      if (i < attempts - 1) await sleep(backoffMs[Math.min(i, backoffMs.length - 1)]);
    }
  }
  throw new Error(`${err?.message || err} (after ${attempts} tries)`);
}

export const PAGE_RETRY = { attempts: 3, backoffMs: [1500, 4000] };
export const SNAPSHOT_RETRY = { attempts: 6, backoffMs: [5000, 10000, 20000, 30000, 30000] };

// Pages are fetched one after another (not in parallel) to stay polite.
export async function fetchChainSummary(ticker, nowMs = Date.now(), retry = PAGE_RETRY) {
  const first = await fetchPage(ticker, 0, NASDAQ_LIMIT, retry);
  const pages = [first];
  const got = first.data.table.rows.length;
  for (const off of remainingOffsets(first.data.totalRecord, got)) pages.push(await fetchPage(ticker, off, NASDAQ_PAGE_SIZE, retry));
  const parsed = parseNasdaqChain(mergeNasdaqPages(pages), ticker);
  if (!parsed || parsed.contracts.length === 0) throw new Error("empty chain");
  const summary = buildChainSummary(parsed, nowMs);
  if (!summary) throw new Error("no underlying price");
  return summary;
}
