// /spread — wrapper discount and residual monitor for ANT, SPCX, DXYZ and VCX.
// Pure functions; app/api/spread/route.js fetches Yahoo bars and calls these.
//
// Screen 1: each fund's look-through NAV at every 30-minute bar, from the same
//   ledgers as /dxyz (calculateDxyzNav + ATM bridge) and /vcx (vcxNavPerShareAt),
//   with ANT and SPCX at that bar's price. Discount = price ÷ NAV − 1.
// Screen 2: 30-minute intraday returns of each fund regressed on ANT and SPCX;
//   the residual is the move the holdings don't explain.
import { calculateDxyzNav, SHARE_DENOMINATED as DXYZ_SHARE_ROWS } from "./dxyzNav.mjs";
import { computeAtmBridge, FILED } from "./dxyzAtm.mjs";
import { vcxNavPerShareAt, VCX_ANT_SHARE_EQUIVALENTS, VCX_SHARES_OUTSTANDING_M } from "./vcxNav.mjs";
import {
  etDateKey,
  etMinutesOfDay,
  isNyseSessionDate,
  RTH_OPEN_MIN,
  RTH_CLOSE_MIN,
  linearRegression,
  pearsonCorrelation,
} from "./privateTape.mjs";

export const SPREAD_TICKERS = ["ANT", "SPCX", "DXYZ", "VCX"];
export const FUNDS = ["DXYZ", "VCX"];
export const FACTORS = ["ANT", "SPCX"];
// First ANT trade (424B4 priced Nov 18; first trading day Nov 19). Before this
// the Anthropic sleeves sit at filed marks, so discounts are not comparable.
export const ANT_FIRST_TRADE = "2026-11-19";
export const BAR_MS = 30 * 60 * 1000;
export const BARS_PER_SESSION = 13;
export const TRADING_DAYS = 252;
export const MIN_SAMPLES = 20; // below this, stats are shown greyed with N
export const RECENT_SESSIONS = 5;

// ── Yahoo bars ────────────────────────────────────────────────────────────

// Yahoo stamps each bar with its START time; endMs = start + interval.
export function parseYahooBars(payload, ticker, intervalMs) {
  const result = payload?.chart?.result?.[0];
  if (!result || result.meta?.symbol !== ticker) return null;
  const ts = result.timestamp || [];
  const q = result.indicators?.quote?.[0] || {};
  const bars = [];
  for (let i = 0; i < ts.length; i++) {
    const close = q.close?.[i];
    if (!(typeof close === "number" && close > 0)) continue;
    // Zero-volume bars are no-trade placeholders (e.g. ANT's $83 IPO-price
    // bar before its first print); drop them rather than treat them as prices.
    if (q.volume?.[i] === 0) continue;
    const startMs = ts[i] * 1000;
    bars.push({
      startMs,
      endMs: startMs + intervalMs,
      date: etDateKey(startMs),
      close,
      volume: typeof q.volume?.[i] === "number" ? q.volume[i] : 0,
    });
  }
  bars.sort((a, b) => a.endMs - b.endMs);
  return bars;
}

export function rthBars(bars) {
  return (bars || []).filter((b) => {
    if (!isNyseSessionDate(b.date)) return false;
    const m = etMinutesOfDay(b.endMs);
    return m > RTH_OPEN_MIN && m <= RTH_CLOSE_MIN;
  });
}

// Rows where every ticker printed a bar ending at the same minute. A missing
// bar drops the row; prices are never carried forward (a stale VCX bar would
// fake a lag).
export function alignBars(barsByTicker, tickers = SPREAD_TICKERS) {
  const maps = tickers.map((t) => new Map((barsByTicker[t] || []).map((b) => [b.endMs, b])));
  const out = [];
  for (const [endMs, bar] of maps[0]) {
    if (!maps.every((m) => m.has(endMs))) continue;
    const row = { endMs, date: bar.date };
    tickers.forEach((t, i) => { row[t] = maps[i].get(endMs).close; });
    out.push(row);
  }
  return out.sort((a, b) => a.endMs - b.endMs);
}

// ── NAV models ────────────────────────────────────────────────────────────

const DXYZ_BASE_PPS = Object.fromEntries(DXYZ_SHARE_ROWS.map((p) => [p.name, p.mark_pps_1231]));

// DXYZ: /dxyz's ledger (post-9/30 deals included) with Anthropic and SpaceX at
// the given prices, then the ATM bridge as of that date (fees, other expenses,
// money-market interest, any modeled issuance) on the filed share count.
// `dailyRows` are completed DXYZ sessions { date, close, volume }.
export function makeDxyzNavModel(dailyRows) {
  const cache = new Map();
  return function navAt({ ant, spcx, date }) {
    const key = `${ant}|${spcx}|${date}`;
    if (cache.has(key)) return cache.get(key);
    const pps = { ...DXYZ_BASE_PPS };
    if (ant > 0) pps.Anthropic = ant;
    if (spcx > 0) pps.SpaceX = spcx;
    const holdings = calculateDxyzNav({ ppsOverrides: pps });
    const rows = (dailyRows || []).filter((r) => r.date < date);
    const bridge = computeAtmBridge({
      rows,
      markedNetAssets: holdings.totalNAV,
      baselineShares: FILED.sharesOutstanding,
      asOfDate: date,
    });
    const out = { nav: bridge.proFormaNav, holdingsNav: holdings.navPerShare, shares: bridge.proFormaShares };
    cache.set(key, out);
    return out;
  };
}

export function vcxNavModel({ ant }) {
  return { nav: vcxNavPerShareAt({ ant }), holdingsNav: vcxNavPerShareAt({ ant }), shares: VCX_SHARES_OUTSTANDING_M * 1e6 };
}

// NAV sensitivity to ANT, $ of NAV per fund share per $1 of ANT.
export function navSensitivity(navAt, { ant, spcx, date }) {
  const a = navAt({ ant, spcx, date }).nav;
  const b = navAt({ ant: ant + 1, spcx, date }).nav;
  return b - a;
}
export const VCX_NAV_PER_ANT = VCX_ANT_SHARE_EQUIVALENTS / (VCX_SHARES_OUTSTANDING_M * 1e6);

// ── Screen 1: discounts ───────────────────────────────────────────────────

export function discountSeries(aligned, { dxyzNavAt, vcxNavAt = vcxNavModel, since = ANT_FIRST_TRADE } = {}) {
  const out = [];
  for (const r of aligned) {
    if (r.date < since) continue;
    const d = dxyzNavAt({ ant: r.ANT, spcx: r.SPCX, date: r.date }).nav;
    const v = vcxNavAt({ ant: r.ANT, spcx: r.SPCX, date: r.date }).nav;
    const dxyzDisc = r.DXYZ / d - 1;
    const vcxDisc = r.VCX / v - 1;
    out.push({ ...r, dxyzNav: d, vcxNav: v, dxyzDisc, vcxDisc, spread: dxyzDisc - vcxDisc });
  }
  return out;
}

export function meanSd(values) {
  const v = values.filter(Number.isFinite);
  const n = v.length;
  if (n < 2) return { n, mean: n ? v[0] : null, sd: null };
  const mean = v.reduce((s, x) => s + x, 0) / n;
  const sd = Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1));
  return { n, mean, sd };
}

// z of the latest value vs the trailing window BEFORE it (the latest point
// does not dampen its own score). windowBars null = everything before it.
export function latestZ(series, key, { windowBars = null } = {}) {
  if (series.length < 2) return { value: series.at(-1)?.[key] ?? null, n: 0, mean: null, sd: null, z: null };
  const value = series.at(-1)[key];
  const prior = series.slice(0, -1);
  const win = windowBars ? prior.slice(-windowBars) : prior;
  const { n, mean, sd } = meanSd(win.map((r) => r[key]));
  return { value, n, mean, sd, z: sd > 0 ? (value - mean) / sd : null };
}

// ── Screen 2: returns, regressions, correlations ─────────────────────────

// Consecutive same-session 30-minute bars only (overnight gaps excluded).
export function intradayReturns(aligned, keys = SPREAD_TICKERS) {
  const out = [];
  for (let i = 1; i < aligned.length; i++) {
    const a = aligned[i - 1];
    const b = aligned[i];
    if (a.date !== b.date || b.endMs - a.endMs > BAR_MS * 1.6) continue;
    const s = { endMs: b.endMs, date: b.date };
    for (const k of keys) s[k] = b[k] / a[k] - 1;
    out.push(s);
  }
  return out;
}

export function lastSessions(samples, k) {
  const dates = [...new Set(samples.map((s) => s.date))].slice(-k);
  const set = new Set(dates);
  return samples.filter((s) => set.has(s.date));
}

// Fund return on ANT and SPCX returns. Residual z over a recent block =
// Σ residuals ÷ (σ_resid × √k): "the fund did X% its holdings didn't do".
export function residualTape(samples, fund, { xKeys = FACTORS, minN = MIN_SAMPLES } = {}) {
  const reg = linearRegression(samples, fund, xKeys, { minN: Math.max(minN, xKeys.length + 3) });
  if (!reg) return { fund, n: samples.length, enough: false };
  const p = xKeys.length + 1;
  const sse = reg.residuals.reduce((s, r) => s + r.residual ** 2, 0);
  const sigma = Math.sqrt(sse / (reg.n - p));
  const block = (rows) => {
    const sum = rows.reduce((s, r) => s + r.residual, 0);
    return { k: rows.length, sum, z: sigma > 0 && rows.length ? sum / (sigma * Math.sqrt(rows.length)) : null };
  };
  const lastDate = reg.residuals.at(-1)?.date;
  const session = block(reg.residuals.filter((r) => r.date === lastDate));
  const recent = block(lastSessions(reg.residuals, RECENT_SESSIONS));
  let cum = 0;
  const cumulative = lastSessions(reg.residuals, RECENT_SESSIONS).map((r) => ({ endMs: r.endMs, date: r.date, cum: (cum += r.residual) }));
  return {
    fund,
    n: reg.n,
    enough: true,
    intercept: reg.intercept,
    betas: reg.slopes,
    r2: reg.r2,
    sigma,
    lastDate,
    session,
    recent,
    cumulative,
  };
}

export function correlationMatrix(samples, keys = SPREAD_TICKERS) {
  const cells = {};
  for (const a of keys) for (const b of keys) {
    if (a === b) continue;
    const n = samples.filter((s) => Number.isFinite(s[a]) && Number.isFinite(s[b])).length;
    cells[`${a}|${b}`] = { n, r: n >= 3 ? pearsonCorrelation(samples, a, b) : null };
  }
  return { keys, cells };
}

// Daily close-to-close returns, each pair on the dates both traded (so SPCX
// pairs reach back to June and ANT pairs only to Nov 19).
export function dailyReturnsByTicker(dailyByTicker) {
  const out = {};
  for (const [t, rows] of Object.entries(dailyByTicker)) {
    const r = [];
    for (let i = 1; i < rows.length; i++) r.push({ date: rows[i].date, ret: rows[i].close / rows[i - 1].close - 1 });
    out[t] = r;
  }
  return out;
}

export function dailyCorrelationMatrix(dailyByTicker, keys = SPREAD_TICKERS) {
  const rets = dailyReturnsByTicker(dailyByTicker);
  const cells = {};
  for (const a of keys) for (const b of keys) {
    if (a === b) continue;
    const mb = new Map((rets[b] || []).map((x) => [x.date, x.ret]));
    const samples = (rets[a] || []).filter((x) => mb.has(x.date)).map((x) => ({ date: x.date, a: x.ret, b: mb.get(x.date) }));
    cells[`${a}|${b}`] = { n: samples.length, r: samples.length >= 3 ? pearsonCorrelation(samples, "a", "b") : null, since: samples[0]?.date ?? null };
  }
  return { keys, cells };
}

// Annualized realized vol. Intraday: 30-minute returns × √(13 × 252), which
// leaves out overnight gaps and so runs low vs close-to-close. Daily: the last
// `days` close-to-close log returns × √252.
export function realizedVol(samples, key) {
  const { n, sd } = meanSd(samples.map((s) => Math.log(1 + s[key])));
  return { n, vol: sd != null ? sd * Math.sqrt(BARS_PER_SESSION * TRADING_DAYS) : null };
}
export function dailyRealizedVol(rows, days = 20) {
  const r = [];
  for (let i = Math.max(1, rows.length - days); i < rows.length; i++) r.push(Math.log(rows[i].close / rows[i - 1].close));
  const { n, sd } = meanSd(r);
  return { n, vol: sd != null ? sd * Math.sqrt(TRADING_DAYS) : null };
}

// Empirical price sensitivity to ANT in $ per $1 of ANT, from a return beta:
// h = β × fund price ÷ ANT price.
export function priceBetaToDollars(beta, fundPrice, antPrice) {
  if (!Number.isFinite(beta) || !(fundPrice > 0) || !(antPrice > 0)) return null;
  return (beta * fundPrice) / antPrice;
}
