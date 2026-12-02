import { NextResponse } from "next/server";
import { YAHOO_CHART_HEADERS, YAHOO_CHART_HOSTS } from "../../../lib/yahooQuote.mjs";
import { completedTradingRows } from "../../../lib/dxyzAtm.mjs";
import { etDateKey, etMinutesOfDay } from "../../../lib/privateTape.mjs";
import {
  SPREAD_TICKERS,
  FUNDS,
  ANT_FIRST_TRADE,
  BAR_MS,
  RECENT_SESSIONS,
  BARS_PER_SESSION,
  parseYahooBars,
  rthBars,
  alignBars,
  makeDxyzNavModel,
  vcxNavModel,
  navSensitivity,
  VCX_NAV_PER_ANT,
  discountSeries,
  latestZ,
  intradayReturns,
  residualTape,
  correlationMatrix,
  dailyCorrelationMatrix,
  realizedVol,
  dailyRealizedVol,
  priceBetaToDollars,
} from "../../../lib/spreadMonitor.mjs";
import { VCX_ANT_SHARE_EQUIVALENTS } from "../../../lib/vcxNav.mjs";
import { SHARE_DENOMINATED as DXYZ_ROWS } from "../../../lib/dxyzNav.mjs";

// /spread payload: Yahoo 30-minute (60 days) and daily (1 year) bars for ANT,
// SPCX, DXYZ and VCX → look-through NAVs, discounts, z-scores, residual tape,
// correlations and realized vols. 5-minute in-memory cache, stale fallback.

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 5 * 60 * 1000;
const FAILURE_TTL_MS = 60 * 1000;
let cached = null; // { payload, at }
let failureAt = 0;
let inFlight = null;

async function fetchBars(ticker, query, intervalMs) {
  let lastErr = null;
  for (const host of YAHOO_CHART_HOSTS) {
    try {
      const res = await fetch(`https://${host}/v8/finance/chart/${encodeURIComponent(ticker)}?${query}`, {
        headers: YAHOO_CHART_HEADERS,
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) { lastErr = new Error(`${ticker} HTTP ${res.status}`); continue; }
      const bars = parseYahooBars(await res.json(), ticker, intervalMs);
      if (bars?.length) return bars;
      lastErr = new Error(`${ticker} no bars`);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

function nyNow() {
  const now = Date.now();
  return { date: etDateKey(now), minutes: etMinutesOfDay(now) };
}

const round = (x, d = 6) => (Number.isFinite(x) ? Number(x.toFixed(d)) : null);

async function build() {
  const intraday = {};
  const daily = {};
  await Promise.all(
    SPREAD_TICKERS.map(async (t) => {
      const [i, d] = await Promise.all([
        fetchBars(t, "interval=30m&range=60d", BAR_MS),
        fetchBars(t, "interval=1d&range=1y", 24 * 60 * 60 * 1000),
      ]);
      intraday[t] = rthBars(i);
      daily[t] = d;
    })
  );
  const ny = nyNow();
  const dailyDone = Object.fromEntries(
    Object.entries(daily).map(([t, rows]) => [t, completedTradingRows(rows.map((r) => ({ date: r.date, close: r.close, volume: r.volume })), ny.date, ny.minutes)])
  );

  const aligned = alignBars(intraday);
  const dxyzNavAt = makeDxyzNavModel(dailyDone.DXYZ);
  const series = discountSeries(aligned, { dxyzNavAt });
  const last = series.at(-1) ?? null;
  const windowBars = BARS_PER_SESSION * RECENT_SESSIONS;
  const z = {};
  for (const key of ["dxyzDisc", "vcxDisc", "spread"]) {
    z[key] = { recent: latestZ(series, key, { windowBars }), all: latestZ(series, key) };
  }

  // Returns since ANT listed (all four needed); a SPCX/DXYZ/VCX-only set
  // reaches back the full 60 days for the non-ANT pairs.
  const samples = intradayReturns(aligned).filter((s) => s.date >= ANT_FIRST_TRADE);
  const aligned3 = alignBars(intraday, ["SPCX", "DXYZ", "VCX"]);
  const samples3 = intradayReturns(aligned3, ["SPCX", "DXYZ", "VCX"]);
  const residuals = Object.fromEntries(FUNDS.map((f) => [f, residualTape(samples, f)]));

  const latestPx = Object.fromEntries(SPREAD_TICKERS.map((t) => [t, intraday[t].at(-1)]));
  const sens = last
    ? {
        DXYZ: {
          navPerAnt: navSensitivity(dxyzNavAt, { ant: last.ANT, spcx: last.SPCX, date: last.date }),
          navPerSpcx: dxyzNavAt({ ant: last.ANT, spcx: last.SPCX + 1, date: last.date }).nav - last.dxyzNav,
          antShareEquivalents: DXYZ_ROWS.find((r) => r.name === "Anthropic").units,
        },
        VCX: { navPerAnt: VCX_NAV_PER_ANT, navPerSpcx: 0, antShareEquivalents: VCX_ANT_SHARE_EQUIVALENTS },
      }
    : null;
  if (sens) {
    for (const f of FUNDS) {
      const beta = residuals[f].enough ? residuals[f].betas.ANT : null;
      sens[f].priceBetaAnt = beta;
      sens[f].pricePerAnt = priceBetaToDollars(beta, last[f], last.ANT);
      // $ of ANT exposure per $100 of fund at today's price (look-through).
      sens[f].antPer100 = ((sens[f].navPerAnt * last.ANT) / last[f]) * 100;
    }
  }

  const vols = {};
  for (const t of SPREAD_TICKERS) {
    vols[t] = {
      intraday: realizedVol(samples, t),
      daily20: dailyRealizedVol(dailyDone[t], 20),
    };
  }

  return {
    asOf: new Date().toISOString(),
    antFirstTrade: ANT_FIRST_TRADE,
    latestBar: Object.fromEntries(Object.entries(latestPx).map(([t, b]) => [t, b ? { close: b.close, endMs: b.endMs } : null])),
    barCounts: Object.fromEntries(SPREAD_TICKERS.map((t) => [t, { intraday: intraday[t].length, daily: dailyDone[t].length, firstDaily: dailyDone[t][0]?.date }])),
    last,
    z,
    series: series.map((r) => ({
      t: r.endMs,
      d: r.date,
      ANT: round(r.ANT, 4),
      SPCX: round(r.SPCX, 4),
      DXYZ: round(r.DXYZ, 4),
      VCX: round(r.VCX, 4),
      dxyzNav: round(r.dxyzNav, 4),
      vcxNav: round(r.vcxNav, 4),
      dxyzDisc: round(r.dxyzDisc),
      vcxDisc: round(r.vcxDisc),
      spread: round(r.spread),
    })),
    residuals,
    correlations: {
      intraday: correlationMatrix(samples),
      intraday3: correlationMatrix(samples3, ["SPCX", "DXYZ", "VCX"]),
      daily: dailyCorrelationMatrix(dailyDone),
    },
    vols,
    sensitivities: sens,
    samples: { sinceAnt: samples.length, threeWay: samples3.length },
  };
}

export async function GET() {
  const now = Date.now();
  if (cached && now - cached.at < CACHE_TTL_MS) {
    return NextResponse.json({ ...cached.payload, source: "cache" }, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } });
  }
  if (!(now - failureAt < FAILURE_TTL_MS)) {
    if (!inFlight) inFlight = build().finally(() => { inFlight = null; });
    try {
      const payload = await inFlight;
      cached = { payload, at: Date.now() };
      return NextResponse.json({ ...payload, source: "live" }, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } });
    } catch (err) {
      failureAt = Date.now();
      if (!cached) return NextResponse.json({ source: "unavailable", error: String(err?.message || err) }, { status: 503 });
    }
  }
  if (cached) return NextResponse.json({ ...cached.payload, source: "stale" });
  return NextResponse.json({ source: "unavailable", error: "upstream failing" }, { status: 503 });
}
