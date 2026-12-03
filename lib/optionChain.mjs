// Option-chain parsing and Black-Scholes math for /spread (Screen 3).
// Source: Nasdaq's public option-chain JSON (api.nasdaq.com/api/quote/<T>/option-chain).
// It carries bid/ask/last/volume/open interest only — no IV or greeks — and is
// delayed. IVs here are backed out of each side of the quote with a European
// Black-Scholes model (no dividends). These are listed American options; for
// deep in-the-money and long-dated puts a European IV is only an approximation.

export const OPTION_TICKERS = ["ANT", "SPCX", "DXYZ", "VCX"];
export const RISK_FREE_RATE = 0.0378; // money-market yield used on /dxyz (DEFAULTS.moneyMarketYield)
export const YEAR_MS = 365 * 24 * 60 * 60 * 1000;
export const IV_MIN = 0.01;
export const IV_MAX = 5;

// One request normally returns the whole chain (limit=3000). If Nasdaq ever
// returns fewer rows than totalRecord, the rest is fetched by offset.
// Nasdaq also flaps: for a minute or two at a time it answers 200 with
// "Options are not available for this symbol" and no rows (seen 2026-12-03,
// any limit). That is treated as transient and retried, never as "no options".
export const NASDAQ_LIMIT = 3000;
export const NASDAQ_PAGE_SIZE = 500;
export const NASDAQ_MAX_PAGES = 12;

export function nasdaqChainUrl(ticker, { offset = 0, limit = NASDAQ_LIMIT } = {}) {
  const t = encodeURIComponent(ticker);
  const off = offset > 0 ? `&offset=${offset}` : "";
  return `https://api.nasdaq.com/api/quote/${t}/option-chain?assetclass=stocks&limit=${limit}${off}&fromdate=all&todate=undefined&excode=oprac&callput=callput&money=all&type=all`;
}

// Offsets still needed when the first response held `got` of `totalRecord` rows.
export function remainingOffsets(totalRecord, got = NASDAQ_PAGE_SIZE, pageSize = NASDAQ_PAGE_SIZE, maxPages = NASDAQ_MAX_PAGES) {
  const out = [];
  if (!(got > 0)) return out;
  for (let off = got; off < (totalRecord || 0) && out.length < maxPages - 1; off += pageSize) out.push(off);
  return out;
}

// Concatenate page payloads into one, so parseNasdaqChain sees a single table.
export function mergeNasdaqPages(pages) {
  const first = pages[0];
  if (!first?.data) return first;
  const rows = pages.flatMap((p) => p?.data?.table?.rows || []);
  return { ...first, data: { ...first.data, table: { ...(first.data.table || {}), rows } } };
}

const num = (v) => {
  if (v == null) return null;
  const s = String(v).replace(/[$,]/g, "").trim();
  if (s === "" || s === "--" || s === "N/A") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};

const MONTHS = { JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5, JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11 };

// "LAST TRADE: $25.95 (AS OF DEC 2, 2026)" → { price, asOfDate: "2026-12-02" }
export function parseLastTrade(text) {
  if (typeof text !== "string") return { price: null, asOfDate: null, label: null };
  const price = num(text.match(/\$([\d.,]+)/)?.[1]);
  const m = text.match(/AS OF ([A-Z]{3})[A-Z]* (\d{1,2}), (\d{4})/i);
  let asOfDate = null;
  if (m && MONTHS[m[1].toUpperCase()] != null) {
    const mm = String(MONTHS[m[1].toUpperCase()] + 1).padStart(2, "0");
    asOfDate = `${m[3]}-${mm}-${m[2].padStart(2, "0")}`;
  }
  return { price, asOfDate, label: text.trim() };
}

// The OSI-style symbol in drillDownURL ("dxyz--261218c00012500") is the only
// field that carries the expiry year; expiryDate is "Dec 18".
export function parseOsi(url) {
  const m = String(url || "").match(/--(\d{6})([cp])(\d{8})$/i);
  if (!m) return null;
  const [, ymd] = m;
  return {
    expiry: `20${ymd.slice(0, 2)}-${ymd.slice(2, 4)}-${ymd.slice(4, 6)}`,
    strike: Number(m[3]) / 1000,
  };
}

export function parseNasdaqChain(payload, ticker) {
  const data = payload?.data;
  const rows = data?.table?.rows;
  if (!Array.isArray(rows)) return null;
  const underlying = parseLastTrade(data.lastTrade);
  const contracts = [];
  const seen = new Set(); // page boundaries can repeat a row
  for (const r of rows) {
    if (r.strike == null || r.strike === "") continue;
    const osi = parseOsi(r.drillDownURL);
    if (!osi) continue;
    const key = `${osi.expiry}|${osi.strike}`;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const [type, p] of [["C", "c_"], ["P", "p_"]]) {
      contracts.push({
        type,
        expiry: osi.expiry,
        strike: num(r.strike) ?? osi.strike,
        bid: num(r[`${p}Bid`]),
        ask: num(r[`${p}Ask`]),
        last: num(r[`${p}Last`]),
        volume: num(r[`${p}Volume`]) ?? 0,
        openInterest: num(r[`${p}Openinterest`]) ?? 0,
      });
    }
  }
  return { ticker, underlying, contracts };
}

// Abramowitz–Stegun 26.2.17 normal CDF (|error| < 7.5e-8).
export function normCdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327 * Math.exp(-x * x / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - p : p;
}

export function bsPrice(type, S, K, T, r, sigma) {
  if (!(S > 0 && K > 0 && T > 0 && sigma > 0)) return null;
  const sq = sigma * Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r + sigma * sigma / 2) * T) / sq;
  const d2 = d1 - sq;
  const df = Math.exp(-r * T);
  return type === "C" ? S * normCdf(d1) - K * df * normCdf(d2) : K * df * normCdf(-d2) - S * normCdf(-d1);
}

export function bsDelta(type, S, K, T, r, sigma) {
  if (!(S > 0 && K > 0 && T > 0 && sigma > 0)) return null;
  const d1 = (Math.log(S / K) + (r + sigma * sigma / 2) * T) / (sigma * Math.sqrt(T));
  return type === "C" ? normCdf(d1) : normCdf(d1) - 1;
}

// Bisection on σ ∈ [IV_MIN, IV_MAX]. Null when the price is missing, sits at or
// below the European no-arbitrage floor, or needs σ beyond IV_MAX.
export function impliedVol(type, price, S, K, T, r = RISK_FREE_RATE) {
  if (!(price > 0 && S > 0 && K > 0 && T > 0)) return null;
  const lo0 = bsPrice(type, S, K, T, r, IV_MIN);
  const hi0 = bsPrice(type, S, K, T, r, IV_MAX);
  if (!(price > lo0) || !(price < hi0)) return null;
  let lo = IV_MIN, hi = IV_MAX;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (bsPrice(type, S, K, T, r, mid) > price) hi = mid; else lo = mid;
    if (hi - lo < 1e-7) break;
  }
  return (lo + hi) / 2;
}

// Listed equity options expire at the 4:00 pm ET close; 21:00 UTC is a
// fixed approximation (EST) that is within an hour all year.
export function yearsToExpiry(expiry, nowMs) {
  const end = Date.parse(`${expiry}T21:00:00Z`);
  return (end - nowMs) / YEAR_MS;
}

export function enrichContract(c, S, nowMs, r = RISK_FREE_RATE) {
  const T = yearsToExpiry(c.expiry, nowMs);
  const mid = c.bid != null && c.ask != null && c.ask >= c.bid && c.bid > 0 ? (c.bid + c.ask) / 2 : null;
  const ivBid = impliedVol(c.type, c.bid, S, c.strike, T, r);
  const ivAsk = impliedVol(c.type, c.ask, S, c.strike, T, r);
  const ivMid = impliedVol(c.type, mid, S, c.strike, T, r);
  // Outside market hours the composite bid/ask is often blank; the last
  // trade then stands in (flagged ivBasis "last"), never silently.
  const ivLast = ivMid == null ? impliedVol(c.type, c.last, S, c.strike, T, r) : null;
  const iv = ivMid ?? ivLast;
  const ivBasis = ivMid != null ? "mid" : ivLast != null ? "last" : null;
  const delta = iv != null ? bsDelta(c.type, S, c.strike, T, r, iv) : null;
  const spreadPct = mid ? (c.ask - c.bid) / mid : null;
  return { ...c, T, mid, ivBid, ivAsk, ivMid, ivLast, iv, ivBasis, delta, spreadPct };
}

function nearest(list, target, key) {
  let best = null;
  for (const x of list) if (best == null || Math.abs(x[key] - target) < Math.abs(best[key] - target)) best = x;
  return best;
}

// One row per expiry: ATM IV band (bid/mid/ask, calls and puts at the strike
// nearest spot), 25-delta skew from mid IVs, open interest, ATM spread width.
export function summarizeExpiries(enriched, S) {
  const byExp = new Map();
  for (const c of enriched) {
    if (!byExp.has(c.expiry)) byExp.set(c.expiry, []);
    byExp.get(c.expiry).push(c);
  }
  const out = [];
  for (const [expiry, list] of [...byExp.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const T = list[0].T;
    if (!(T > 0)) continue;
    const strikes = [...new Set(list.map((c) => c.strike))].map((strike) => ({ strike }));
    const atmK = nearest(strikes, S, "strike")?.strike;
    const call = list.find((c) => c.type === "C" && c.strike === atmK);
    const put = list.find((c) => c.type === "P" && c.strike === atmK);
    const withDelta = list.filter((c) => c.delta != null);
    const c25 = nearest(withDelta.filter((c) => c.type === "C"), 0.25, "delta");
    const p25 = nearest(withDelta.filter((c) => c.type === "P"), -0.25, "delta");
    const ivs = [call?.iv, put?.iv].filter((v) => v != null);
    const basis = [call?.ivBasis, put?.ivBasis].filter(Boolean);
    const bids = [call?.ivBid, put?.ivBid].filter((v) => v != null);
    const asks = [call?.ivAsk, put?.ivAsk].filter((v) => v != null);
    const avg = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
    const usable25 = (c) => c && Math.abs(Math.abs(c.delta) - 0.25) <= 0.1;
    out.push({
      expiry,
      dte: Math.round(T * 365),
      T,
      atmStrike: atmK,
      call: call ? pick(call) : null,
      put: put ? pick(put) : null,
      atmIv: avg(ivs),
      atmIvBasis: basis.length === 0 ? null : basis.every((b) => b === "mid") ? "mid" : basis.every((b) => b === "last") ? "last" : "mixed",
      atmIvBid: avg(bids),
      atmIvAsk: avg(asks),
      skew25: usable25(c25) && usable25(p25) ? p25.iv - c25.iv : null,
      callOi: list.filter((c) => c.type === "C").reduce((s, c) => s + c.openInterest, 0),
      putOi: list.filter((c) => c.type === "P").reduce((s, c) => s + c.openInterest, 0),
      volume: list.reduce((s, c) => s + c.volume, 0),
    });
  }
  return out;
}

function pick(c) {
  return { strike: c.strike, bid: c.bid, ask: c.ask, mid: c.mid, last: c.last, ivBid: c.ivBid, ivMid: c.ivMid, ivAsk: c.ivAsk, iv: c.iv, ivBasis: c.ivBasis, delta: c.delta, spreadPct: c.spreadPct, openInterest: c.openInterest };
}

const quoteMid = (c) => (c && c.bid > 0 && c.ask >= c.bid ? (c.bid + c.ask) / 2 : null);
export const PARITY_MAX_SPREAD = 0.15;

// Spot implied by put-call parity for one expiry: median over the three
// strikes nearest spot of C_mid − P_mid + K·e^(−rT), using only strikes where
// both sides are two-sided and within PARITY_MAX_SPREAD of mid. This folds in
// the stock/option timestamp mismatch (Nasdaq's last trade vs delayed option
// quotes) and any borrow cost, so calls and puts at a strike get the same IV.
// Null when quotes are too wide or missing — callers then use the last trade.
export function parityImpliedSpot(contracts, S, T, r = RISK_FREE_RATE) {
  if (!(T > 0) || !(S > 0)) return null;
  const byK = new Map();
  for (const c of contracts) {
    if (!byK.has(c.strike)) byK.set(c.strike, {});
    byK.get(c.strike)[c.type] = c;
  }
  const est = [...byK.entries()]
    .sort((a, b) => Math.abs(a[0] - S) - Math.abs(b[0] - S))
    .slice(0, 3)
    .map(([K, { C, P }]) => {
      const cm = quoteMid(C);
      const pm = quoteMid(P);
      if (cm == null || pm == null) return null;
      if ((C.ask - C.bid) / cm > PARITY_MAX_SPREAD || (P.ask - P.bid) / pm > PARITY_MAX_SPREAD) return null;
      return cm - pm + K * Math.exp(-r * T);
    })
    .filter((x) => Number.isFinite(x) && x > 0)
    .sort((a, b) => a - b);
  if (!est.length) return null;
  const med = est[Math.floor(est.length / 2)];
  // Guard against a bad print: ignore implied spots more than 5% from the last trade.
  return Math.abs(med / S - 1) <= 0.05 ? med : null;
}

export function buildChainSummary(parsed, nowMs, { band = 0.35, r = RISK_FREE_RATE } = {}) {
  const S = parsed?.underlying?.price;
  if (!(S > 0)) return null;
  const byExp = new Map();
  for (const c of parsed.contracts) {
    if (!byExp.has(c.expiry)) byExp.set(c.expiry, []);
    byExp.get(c.expiry).push(c);
  }
  const spotByExpiry = {};
  const enriched = [];
  for (const [exp, list] of byExp) {
    const T = yearsToExpiry(exp, nowMs);
    const implied = parityImpliedSpot(list, S, T, r);
    spotByExpiry[exp] = { spot: implied ?? S, basis: implied != null ? "parity" : "last" };
    for (const c of list) enriched.push(enrichContract(c, implied ?? S, nowMs, r));
  }
  const expiries = summarizeExpiries(enriched, S).map((e) => ({ ...e, spot: spotByExpiry[e.expiry].spot, spotBasis: spotByExpiry[e.expiry].basis }));
  const nearMoney = enriched
    .filter((c) => c.T > 0 && Math.abs(c.strike / S - 1) <= band)
    .map((c) => ({ type: c.type, expiry: c.expiry, ...pick(c), volume: c.volume }));
  return { ticker: parsed.ticker, underlying: parsed.underlying, expiries, nearMoney };
}

// Screen 3 "cost of ANT exposure". A fund call's ANT delta per contract is
// Δ_call × 100 × h, where h = ∂(fund price)/∂(ANT price). Two h's are shown:
// the NAV look-through sensitivity and the empirical price beta (screen 2,
// beta_ret × fund price ÷ ANT price). Returns premium per $1 of ANT
// delta-notional at the mid (and at the ask, which is what a buyer pays).
export function antExposureCost({ option, h, antPrice }) {
  if (!option || !(h > 0) || !(antPrice > 0) || option.delta == null) return null;
  const antShares = Math.abs(option.delta) * 100 * h;
  if (!(antShares > 0)) return null;
  const notional = antShares * antPrice;
  return {
    antShares,
    notional,
    perDollarMid: option.mid != null ? (option.mid * 100) / notional : null,
    perDollarAsk: option.ask != null ? (option.ask * 100) / notional : null,
  };
}
