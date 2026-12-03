// Daily option snapshots for /spread Screen 3. Derived statistics only (ATM IV
// band, 25Δ skew, open interest per expiry) — never raw bid/ask tables.
// History begins the day the snapshot job is switched on.

export const HISTORY_CAP = 800;
export const CONSTANT_MATURITY_DAYS = 30;

export function snapshotFromChains(chains, { date, takenAt, discounts = null } = {}) {
  const tickers = {};
  for (const [t, c] of Object.entries(chains || {})) {
    if (!c?.expiries) continue;
    tickers[t] = {
      spot: c.underlying?.price ?? null,
      spotAsOf: c.underlying?.asOfDate ?? null,
      expiries: c.expiries.map((e) => ({
        expiry: e.expiry,
        dte: e.dte,
        atmStrike: e.atmStrike,
        atmIv: e.atmIv,
        atmIvBid: e.atmIvBid,
        atmIvAsk: e.atmIvAsk,
        atmIvBasis: e.atmIvBasis,
        skew25: e.skew25,
        callOi: e.callOi,
        putOi: e.putOi,
        volume: e.volume,
      })),
    };
  }
  return { date, takenAt, tickers, discounts };
}

// How many expiries' ATM IV came from two-sided mids (vs last trades).
export function midQuality(tickerSnap) {
  return (tickerSnap?.expiries || []).filter((e) => e.atmIvBasis === "mid").length;
}

// One entry per date. Per ticker, a same-day re-run replaces the earlier
// capture only if it has at least as many mid-based ATM IVs, so a flap (ticker
// missing) or a run that lands after quotes go blank never overwrites better
// data captured earlier that day.
export function mergeHistory(history, snap, cap = HISTORY_CAP) {
  const prior = (history || []).find((h) => h.date === snap.date);
  let merged = snap;
  if (prior) {
    const tickers = { ...prior.tickers };
    for (const [t, x] of Object.entries(snap.tickers || {})) {
      if (!tickers[t] || midQuality(x) >= midQuality(tickers[t])) tickers[t] = x;
    }
    merged = { ...snap, tickers };
  }
  const rest = (history || []).filter((h) => h.date !== snap.date);
  return [...rest, merged].sort((a, b) => a.date.localeCompare(b.date)).slice(-cap);
}

// Constant-maturity ATM IV by interpolating total variance (σ²T) between the
// expiries that bracket `days`. Null when no bracket exists (no
// extrapolation) or a bracketing IV is missing.
export function constantMaturityIv(expiries, days = CONSTANT_MATURITY_DAYS) {
  const pts = (expiries || []).filter((e) => e.dte > 0 && Number.isFinite(e.atmIv)).sort((a, b) => a.dte - b.dte);
  if (!pts.length) return null;
  const exact = pts.find((e) => e.dte === days);
  if (exact) return exact.atmIv;
  let lo = null;
  let hi = null;
  for (const e of pts) {
    if (e.dte < days) lo = e;
    else if (e.dte > days && !hi) hi = e;
  }
  if (!lo || !hi) return null;
  const v1 = lo.atmIv ** 2 * lo.dte;
  const v2 = hi.atmIv ** 2 * hi.dte;
  const v = v1 + ((v2 - v1) * (days - lo.dte)) / (hi.dte - lo.dte);
  return v > 0 ? Math.sqrt(v / days) : null;
}

// Compact per-day constant-maturity IVs, the only history the page needs
// (keeps /api/option-chains small as the stored history grows).
export function cmIvSeries(history, { days = CONSTANT_MATURITY_DAYS } = {}) {
  return (history || []).map((h) => ({
    date: h.date,
    iv: Object.fromEntries(Object.entries(h.tickers || {}).map(([t, x]) => [t, constantMaturityIv(x.expiries, days)])),
  }));
}

// Today's constant-maturity IV vs the stored history (percentile and z),
// with N. Today's own snapshot is excluded from the reference set.
// `history` is the cmIvSeries output.
export function ivHistoryStats(history, ticker, current, { today = null } = {}) {
  const series = (history || [])
    .filter((h) => h.date !== today)
    .map((h) => ({ date: h.date, iv: h.iv?.[ticker] }))
    .filter((p) => Number.isFinite(p.iv));
  const n = series.length;
  if (!Number.isFinite(current) || n === 0) return { n, series, percentile: null, z: null };
  const below = series.filter((p) => p.iv < current).length;
  const mean = series.reduce((s, p) => s + p.iv, 0) / n;
  const sd = n > 1 ? Math.sqrt(series.reduce((s, p) => s + (p.iv - mean) ** 2, 0) / (n - 1)) : null;
  return { n, series, percentile: below / n, z: sd > 0 ? (current - mean) / sd : null, mean };
}
