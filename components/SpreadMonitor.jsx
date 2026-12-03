"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { startJsonPoll } from "../lib/pollLivePrices.mjs";
import { antExposureCost } from "../lib/optionChain.mjs";
import { constantMaturityIv, ivHistoryStats, CONSTANT_MATURITY_DAYS } from "../lib/optionSnapshots.mjs";

// /spread — is one of ANT, SPCX, DXYZ and VCX momentarily out of line with the
// others? Screen 1: look-through discounts. Screen 2: residual tape. Screen 3:
// options (ATM IV term structure, IV vs realized, cost of ANT exposure).

// Entity colors, fixed per ticker (validated: categorical slots 1–4 on #fefdf8;
// contrast < 3:1 for 2–4, so every chart has direct labels and a table).
const COLOR = { DXYZ: "#257de0", VCX: "#f47230", ANT: "#00b894", SPCX: "#f2a600" };
const TICKERS = ["ANT", "SPCX", "DXYZ", "VCX"];
const Z_FLAG = 2;
const MIN_N = 20;

// On phones charts keep a 600px minimum and scroll; start at the latest bar.
function useScrollToEnd(dep) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollLeft = ref.current.scrollWidth;
  }, [dep]);
  return ref;
}

const pct = (x, d = 1) => (Number.isFinite(x) ? `${(x * 100).toFixed(d)}%` : "—");
const spct = (x, d = 1) => (Number.isFinite(x) ? `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(d)}%` : "—");
const pts = (x, d = 1) => (Number.isFinite(x) ? `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(d)} pts` : "—");
const usd = (x, d = 2) => (Number.isFinite(x) ? `$${x.toFixed(d)}` : "—");
const num = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : "—");
const zf = (z) => (Number.isFinite(z) ? `${z >= 0 ? "+" : "−"}${Math.abs(z).toFixed(1)}σ` : "—");
const etTime = (ms) =>
  new Date(ms).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const shortDate = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

// ── Charts ───────────────────────────────────────────────────────────────

// Index-spaced line chart (overnight gaps compressed); day ticks at each
// session's first bar; crosshair + tooltip; direct end labels.
function LineChart({ rows, series, yFormat, band = null, height = 220, ariaLabel, zero = false }) {
  const [hover, setHover] = useState(null);
  const scrollRef = useScrollToEnd(rows.length);
  const W = 720;
  const pad = { l: 56, r: 64, t: 12, b: 26 };
  const vals = rows.flatMap((r) => series.map((s) => r[s.key])).filter(Number.isFinite);
  if (band) vals.push(band.lo, band.hi);
  if (zero) vals.push(0);
  if (vals.length < 2) return <p className="sm-muted">Not enough bars yet.</p>;
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  const padY = (hi - lo || Math.abs(hi) || 1) * 0.08;
  lo -= padY;
  hi += padY;
  const x = (i) => pad.l + (i / Math.max(rows.length - 1, 1)) * (W - pad.l - pad.r);
  const y = (v) => pad.t + (1 - (v - lo) / (hi - lo)) * (height - pad.t - pad.b);
  const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4);
  const days = rows.map((r, i) => (i === 0 || r.d !== rows[i - 1].d ? i : null)).filter((i) => i != null);
  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (rows.length - 1));
    setHover(i >= 0 && i < rows.length ? i : null);
  };
  const h = hover != null ? rows[hover] : null;
  return (
    <div className="sm-chart" ref={scrollRef}>
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={ariaLabel} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#e7e5e4" strokeWidth="1" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="sm-axis">{yFormat(t)}</text>
          </g>
        ))}
        {zero && lo < 0 && hi > 0 && <line x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} stroke="#a8a29e" strokeWidth="1" />}
        {band && (
          <g>
            <rect x={pad.l} width={W - pad.l - pad.r} y={y(band.hi)} height={Math.max(y(band.lo) - y(band.hi), 0)} fill="#e7e5e4" opacity="0.55" />
            <line x1={pad.l} x2={W - pad.r} y1={y(band.mid)} y2={y(band.mid)} stroke="#a8a29e" strokeDasharray="4 3" strokeWidth="1" />
            <text x={W - pad.r + 4} y={y(band.hi) + 4} className="sm-axis">+2σ</text>
            <text x={W - pad.r + 4} y={y(band.lo) + 4} className="sm-axis">−2σ</text>
          </g>
        )}
        {days.map((i) => (
          <g key={i}>
            <line x1={x(i)} x2={x(i)} y1={pad.t} y2={height - pad.b} stroke="#f5f5f4" strokeWidth="1" />
            {(days.length <= 12 || days.indexOf(i) % Math.ceil(days.length / 12) === 0) && (
              <text x={x(i) + 2} y={height - 8} className="sm-axis">{shortDate(rows[i].d)}</text>
            )}
          </g>
        ))}
        {series.map((s) => {
          const d = rows
            .map((r, i) => (Number.isFinite(r[s.key]) ? `${x(i)},${y(r[s.key])}` : null))
            .filter(Boolean)
            .join(" L");
          const last = [...rows].reverse().find((r) => Number.isFinite(r[s.key]));
          return (
            <g key={s.key}>
              <path d={`M${d}`} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" />
              {last && (
                <text x={W - pad.r + 4} y={y(last[s.key]) + 4} className="sm-label">{s.label}</text>
              )}
            </g>
          );
        })}
        {h && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={height - pad.b} stroke="#78716c" strokeWidth="1" />
            {series.map((s) => Number.isFinite(h[s.key]) && (
              <circle key={s.key} cx={x(hover)} cy={y(h[s.key])} r="4" fill={s.color} stroke="#fefdf8" strokeWidth="2" />
            ))}
          </g>
        )}
      </svg>
      {h && (
        <div className="sm-tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <div className="sm-tip-h">{etTime(h.t)} ET</div>
          {series.map((s) => (
            <div key={s.key}><span className="sm-swatch" style={{ background: s.color }} />{s.label} {yFormat(h[s.key])}</div>
          ))}
        </div>
      )}
    </div>
  );
}

// ATM IV vs days to expiry (log x), one line per ticker, bid→ask IV whiskers.
function TermChart({ chains }) {
  const [hover, setHover] = useState(null);
  const scrollRef = useScrollToEnd(chains);
  const W = 720;
  const H = 260;
  const pad = { l: 48, r: 60, t: 12, b: 30 };
  const points = TICKERS.flatMap((t) =>
    (chains[t]?.expiries || []).filter((e) => Number.isFinite(e.atmIv) && e.dte > 0).map((e) => ({ t, ...e }))
  );
  if (!points.length) return <p className="sm-muted">No IVs yet (quotes are blank outside market hours and no last trades were usable).</p>;
  const ivs = points.flatMap((p) => [p.atmIv, p.atmIvBid, p.atmIvAsk]).filter(Number.isFinite);
  const hi = Math.min(Math.max(...ivs) * 1.08, 3);
  const lo = Math.max(Math.min(...ivs) * 0.9, 0);
  const minD = Math.max(1, Math.min(...points.map((p) => p.dte)));
  const maxD = Math.max(...points.map((p) => p.dte));
  const lx = (d) => Math.log(Math.max(d, 1));
  const x = (d) => pad.l + ((lx(d) - lx(minD)) / Math.max(lx(maxD) - lx(minD), 1e-9)) * (W - pad.l - pad.r);
  const y = (v) => pad.t + (1 - (Math.min(v, hi) - lo) / (hi - lo)) * (H - pad.t - pad.b);
  const xt = [7, 30, 90, 180, 365, 730].filter((d) => d >= minD && d <= maxD * 1.05);
  const yt = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4);
  return (
    <div className="sm-chart" ref={scrollRef}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="At-the-money implied volatility by days to expiry">
        {yt.map((v, i) => (
          <g key={i}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="#e7e5e4" />
            <text x={pad.l - 6} y={y(v) + 4} textAnchor="end" className="sm-axis">{pct(v, 0)}</text>
          </g>
        ))}
        {xt.map((d) => (
          <text key={d} x={x(d)} y={H - 10} textAnchor="middle" className="sm-axis">{d}d</text>
        ))}
        {TICKERS.map((t) => {
          const ps = points.filter((p) => p.t === t).sort((a, b) => a.dte - b.dte);
          if (!ps.length) return null;
          const last = ps.at(-1);
          return (
            <g key={t}>
              <path d={`M${ps.map((p) => `${x(p.dte)},${y(p.atmIv)}`).join(" L")}`} fill="none" stroke={COLOR[t]} strokeWidth="2" />
              {ps.map((p) => (
                <g key={p.expiry} onMouseEnter={() => setHover(p)} onMouseLeave={() => setHover(null)}>
                  {Number.isFinite(p.atmIvBid) && Number.isFinite(p.atmIvAsk) && (
                    <line x1={x(p.dte)} x2={x(p.dte)} y1={y(p.atmIvBid)} y2={y(p.atmIvAsk)} stroke={COLOR[t]} strokeWidth="2" opacity="0.45" />
                  )}
                  <circle cx={x(p.dte)} cy={y(p.atmIv)} r="4.5" fill={p.atmIvBasis === "mid" ? COLOR[t] : "#fefdf8"} stroke={COLOR[t]} strokeWidth="2" />
                  <circle cx={x(p.dte)} cy={y(p.atmIv)} r="12" fill="transparent" />
                </g>
              ))}
              <text x={Math.min(x(last.dte) + 8, W - pad.r + 4)} y={y(last.atmIv) + 4} className="sm-label">{t}</text>
            </g>
          );
        })}
      </svg>
      {hover && (
        <div className="sm-tip" style={{ left: `${(x(hover.dte) / W) * 100}%` }}>
          <div className="sm-tip-h">{hover.t} · {shortDate(hover.expiry)} ({hover.dte}d) · K {hover.atmStrike}</div>
          <div>ATM IV {pct(hover.atmIv)} ({hover.atmIvBasis === "mid" ? "mid" : hover.atmIvBasis === "last" ? "last trade" : "mid/last"})</div>
          <div>bid→ask IV {pct(hover.atmIvBid)} → {pct(hover.atmIvAsk)}</div>
          <div>OI calls {hover.callOi.toLocaleString()} · puts {hover.putOi.toLocaleString()}</div>
          <div>spot used {usd(hover.spot)} ({hover.spotBasis === "parity" ? "put-call parity" : "last trade"})</div>
        </div>
      )}
      <p className="sm-note">Filled dot: IV from the bid/ask mid. Hollow: from the last trade (quotes blank). Where calls and puts are both quoted tightly, IVs are priced off the spot implied by put-call parity for that expiry, not Nasdaq&apos;s last trade, so calls and puts agree (checked against IBKR on Dec 3: ANT Jan 15 IVs within ~0.5 vol pts). Whisker: IV at the bid to IV at the ask, so a long whisker means the market is too wide to say where IV really is.</p>
    </div>
  );
}

// ── Pieces ───────────────────────────────────────────────────────────────

function ZChip({ z, n }) {
  const thin = !(n >= MIN_N);
  const flag = Number.isFinite(z) && Math.abs(z) >= Z_FLAG && !thin;
  return (
    <span className={`sm-z ${flag ? "flag" : ""} ${thin ? "thin" : ""}`} title={thin ? `Only ${n} prior bars` : undefined}>
      {flag ? "▲ " : ""}{zf(z)} <span className="sm-n">N={n ?? 0}</span>
    </span>
  );
}

function Stat({ label, value, sub }) {
  return (
    <div className="sm-stat">
      <div className="sm-stat-l">{label}</div>
      <div className="sm-stat-v">{value}</div>
      {sub && <div className="sm-stat-s">{sub}</div>}
    </div>
  );
}

function CorrTable({ matrix, title, note }) {
  if (!matrix) return null;
  const { keys, cells } = matrix;
  return (
    <div className="sm-corr">
      <div className="sm-h4">{title}</div>
      <table className="sm-table">
        <thead>
          <tr><th />{keys.map((k) => <th key={k}>{k}</th>)}</tr>
        </thead>
        <tbody>
          {keys.map((a) => (
            <tr key={a}>
              <th>{a}</th>
              {keys.map((b) => {
                if (a === b) return <td key={b} className="sm-muted">—</td>;
                const c = cells[`${a}|${b}`];
                const thin = !(c?.n >= MIN_N);
                return (
                  <td key={b} className={thin ? "sm-thin" : ""}>
                    {num(c?.r, 2)} <span className="sm-n">N={c?.n ?? 0}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {note && <p className="sm-note">{note}</p>}
    </div>
  );
}

function verdict(z, n, richText, cheapText) {
  if (!(n >= MIN_N) || !Number.isFinite(z)) return "Too few bars to call.";
  if (z >= Z_FLAG) return richText;
  if (z <= -Z_FLAG) return cheapText;
  return "Inside its normal range.";
}

// ── Page ─────────────────────────────────────────────────────────────────

export default function SpreadMonitor() {
  const [spread, setSpread] = useState(null);
  const [spreadErr, setSpreadErr] = useState(null);
  const [chains, setChains] = useState(null);
  const [chainErr, setChainErr] = useState(null);
  const [window_, setWindow] = useState("recent");
  const [hBasis, setHBasis] = useState("nav");
  const [expiryPick, setExpiryPick] = useState(null);
  const [showTable, setShowTable] = useState(false);

  useEffect(
    () =>
      startJsonPoll("/api/spread", {
        intervalMs: 5 * 60_000,
        pauseWhenHidden: true,
        onData: (d) => (d.source === "unavailable" ? setSpreadErr(d.error || "unavailable") : (setSpread(d), setSpreadErr(null))),
        onError: (e) => setSpreadErr(String(e.message || e)),
      }),
    []
  );
  useEffect(
    () =>
      startJsonPoll("/api/option-chains", {
        intervalMs: 10 * 60_000,
        pauseWhenHidden: true,
        onData: (d) => (setChains(d), setChainErr(d.source === "unavailable" ? "unavailable" : null)),
        onError: (e) => setChainErr(String(e.message || e)),
      }),
    []
  );

  const series = useMemo(() => spread?.series || [], [spread]);
  const last = spread?.last;
  const z = spread?.z;
  const sens = spread?.sensitivities;
  const zw = (k) => z?.[k]?.[window_];

  const spreadBand = useMemo(() => {
    const s = zw("spread");
    if (!s || !Number.isFinite(s.sd)) return null;
    return { mid: s.mean, lo: s.mean - 2 * s.sd, hi: s.mean + 2 * s.sd };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spread, window_]);

  const sessionCloses = useMemo(() => {
    const out = [];
    for (let i = 0; i < series.length; i++) if (i === series.length - 1 || series[i + 1].d !== series[i].d) out.push(series[i]);
    return out.reverse();
  }, [series]);

  // ── Screen 3 derived ──
  const ch = useMemo(() => chains?.chains || {}, [chains]);
  const fundExpiries = useMemo(() => {
    const s = new Set();
    for (const t of ["DXYZ", "VCX"]) for (const e of ch[t]?.expiries || []) s.add(e.expiry);
    return [...s].sort();
  }, [ch]);
  const target = expiryPick ?? fundExpiries[0] ?? null;

  const atmCall = (t) => {
    const c = ch[t];
    if (!c || !target) return null;
    const exps = c.expiries.filter((e) => e.call?.iv != null);
    if (!exps.length) return null;
    const tMs = Date.parse(target);
    const e = exps.reduce((b, x) => (Math.abs(Date.parse(x.expiry) - tMs) < Math.abs(Date.parse(b.expiry) - tMs) ? x : b));
    const opt = e.call;
    return { ...opt, mid: opt.mid ?? (opt.ivBasis === "last" ? opt.last : null), expiry: e.expiry, spot: c.underlying.price };
  };
  const antSpot = ch.ANT?.underlying?.price ?? last?.ANT;
  const costRows = ["DXYZ", "VCX", "ANT"].map((t) => {
    const opt = atmCall(t);
    const h = t === "ANT" ? 1 : hBasis === "nav" ? sens?.[t]?.navPerAnt : sens?.[t]?.pricePerAnt;
    return { t, opt, h, cost: antExposureCost({ option: opt, h, antPrice: antSpot }) };
  });

  const history = chains?.history;
  const today = chains?.asOf ? new Date(chains.asOf).toLocaleDateString("en-CA", { timeZone: "America/New_York" }) : null;

  return (
    <main className="sm-root">
      <style>{CSS}</style>
      <header className="sm-header">
        <div className="sm-eyebrow">ANT · SPCX · DXYZ · VCX · WRAPPER SPREAD MONITOR</div>
        <h1 className="sm-title">Spread <em>monitor</em></h1>
        <p className="sm-sub">
          DXYZ and VCX both hold Anthropic, and DXYZ also holds SpaceX. Now that ANT and SPCX trade, each fund has a live look-through NAV. This page tracks how far each fund trades from it, whether one fund has moved in a way its holdings don&apos;t explain, and what the option markets charge for the same ANT exposure. A flag (▲, |z| ≥ {Z_FLAG}) means a gap is unusual for its own recent history. It does not mean the gap will close.
        </p>
        <div className="sm-badges">
          <span className="sm-badge">Bars: {spread ? `${spread.source.toUpperCase()} · ${last ? `last ${etTime(last.endMs)} ET` : ""}` : spreadErr ? `unavailable (${spreadErr})` : "loading…"}</span>
          <span className="sm-badge">Options: {chains ? `${chains.source.toUpperCase()} · Nasdaq delayed` : chainErr ? `unavailable (${chainErr})` : "loading…"}</span>
        </div>
      </header>

      {/* ── 01 ───────────────────────────────────────────────────── */}
      <section className="sm-section">
        <div className="sm-kicker">01</div>
        <h2 className="sm-h2">Look-through discounts</h2>
        <p className="sm-lede">
          NAV at every 30-minute bar since ANT&apos;s first trade ({spread ? shortDate(spread.antFirstTrade) : "Nov 19"}), using the same ledgers as the calculators. <strong>DXYZ</strong> is the <a href="/dxyz">/dxyz</a> Sept 30 ledger with ANT and SPCX at the bar&apos;s price and the ATM bridge (fees, expenses, money-market interest) as of that day. <strong>VCX</strong> is the <a href="/vcx">/vcx</a> Sept 30 ledger with the Anthropic vehicles scaled by ANT ÷ $58.90, everything else at Sept 30 marks. Both are gross of any lock-up discount.
        </p>
        <div className="sm-window">
          z-score window:
          {[["recent", "last 5 sessions"], ["all", "since ANT listed"]].map(([k, l]) => (
            <button key={k} className={window_ === k ? "on" : ""} onClick={() => setWindow(k)}>{l}</button>
          ))}
        </div>
        {last ? (
          <>
            <div className="sm-cards">
              {["DXYZ", "VCX"].map((f) => {
                const disc = f === "DXYZ" ? "dxyzDisc" : "vcxDisc";
                const nav = f === "DXYZ" ? last.dxyzNav : last.vcxNav;
                const zz = zw(disc);
                return (
                  <div key={f} className="sm-card" style={{ borderTopColor: COLOR[f] }}>
                    <div className="sm-card-h">{f}</div>
                    <div className="sm-stats">
                      <Stat label="Price" value={usd(last[f])} />
                      <Stat label="Look-through NAV" value={usd(nav)} />
                      <Stat label="Discount" value={spct(last[disc])} sub={<ZChip z={zz?.z} n={zz?.n} />} />
                    </div>
                    <div className="sm-card-f">
                      ANT exposure: <strong>${num(sens?.[f]?.antPer100, 0)}</strong> per $100 of {f} at today&apos;s price. NAV moves {usd(sens?.[f]?.navPerAnt, 4)} per $1 of ANT
                      {f === "DXYZ" ? ` and ${usd(sens?.DXYZ?.navPerSpcx, 4)} per $1 of SPCX` : ""}. A NAV-neutral hedge is {num((sens?.[f]?.navPerAnt ?? 0) * 100, 1)} ANT shares short per 100 {f}
                      {f === "DXYZ" ? `, plus ${num((sens?.DXYZ?.navPerSpcx ?? 0) * 100, 1)} SPCX` : ""}.
                    </div>
                  </div>
                );
              })}
              <div className="sm-card sm-card-wide">
                <div className="sm-card-h">Spread · DXYZ discount − VCX discount</div>
                <div className="sm-stats">
                  <Stat label="Now" value={pts(last.spread)} sub={<ZChip z={zw("spread")?.z} n={zw("spread")?.n} />} />
                  <Stat label="Window mean" value={pts(zw("spread")?.mean)} sub={`σ ${Number.isFinite(zw("spread")?.sd) ? (zw("spread").sd * 100).toFixed(1) : "—"} pts`} />
                </div>
                <div className="sm-card-f">
                  Positive means DXYZ&apos;s discount is narrower than VCX&apos;s. {verdict(zw("spread")?.z, zw("spread")?.n,
                    "DXYZ is unusually rich relative to VCX right now, so the relative value leans to VCX.",
                    "DXYZ is unusually cheap relative to VCX right now, so the relative value leans to DXYZ.")}
                </div>
              </div>
            </div>
            <div className="sm-h4">Discount to look-through NAV, 30-minute bars</div>
            <LineChart
              rows={series}
              series={[{ key: "dxyzDisc", label: "DXYZ", color: COLOR.DXYZ }, { key: "vcxDisc", label: "VCX", color: COLOR.VCX }]}
              yFormat={(v) => pct(v, 0)}
              ariaLabel="DXYZ and VCX discount to look-through NAV"
            />
            <div className="sm-h4">Spread (DXYZ − VCX discount) with the window&apos;s mean ± 2σ</div>
            <LineChart
              rows={series}
              series={[{ key: "spread", label: "Spread", color: "#44403c" }]}
              yFormat={(v) => pts(v, 0)}
              band={spreadBand}
              zero
              ariaLabel="Discount spread between DXYZ and VCX"
            />
            <button className="sm-link" onClick={() => setShowTable((v) => !v)}>{showTable ? "Hide" : "Show"} session-close table</button>
            {showTable && (
              <table className="sm-table sm-wide">
                <thead><tr><th>Session</th><th>ANT</th><th>SPCX</th><th>DXYZ</th><th>NAV</th><th>Disc.</th><th>VCX</th><th>NAV</th><th>Disc.</th><th>Spread</th></tr></thead>
                <tbody>
                  {sessionCloses.map((r) => (
                    <tr key={r.t}>
                      <td>{shortDate(r.d)}</td><td>{usd(r.ANT)}</td><td>{usd(r.SPCX)}</td><td>{usd(r.DXYZ)}</td><td>{usd(r.dxyzNav)}</td><td>{spct(r.dxyzDisc)}</td>
                      <td>{usd(r.VCX)}</td><td>{usd(r.vcxNav)}</td><td>{spct(r.vcxDisc)}</td><td>{pts(r.spread)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        ) : (
          <p className="sm-muted">{spreadErr ? `Bars unavailable: ${spreadErr}` : "Loading bars…"}</p>
        )}
      </section>

      {/* ── 02 ───────────────────────────────────────────────────── */}
      <section className="sm-section">
        <div className="sm-kicker">02</div>
        <h2 className="sm-h2">Residual tape</h2>
        <p className="sm-lede">
          Each fund&apos;s 30-minute return regressed on ANT&apos;s and SPCX&apos;s over the same bars (regular hours only, overnight gaps left out, {`N = ${spread?.samples?.sinceAnt ?? "—"} bars since ANT listed`}). The residual is the part of the fund&apos;s move its holdings don&apos;t explain. Its z = Σ residuals ÷ (σ × √bars): −2σ means the fund lagged what ANT and SPCX did by an unusual amount.
        </p>
        {spread && (
          <>
            <div className="sm-cards">
              {["DXYZ", "VCX"].map((f) => {
                const r = spread.residuals[f];
                return (
                  <div key={f} className="sm-card" style={{ borderTopColor: COLOR[f] }}>
                    <div className="sm-card-h">{f}</div>
                    {r.enough ? (
                      <>
                        <div className="sm-stats">
                          <Stat label={`Last session (${shortDate(r.lastDate)})`} value={spct(r.session.sum, 2)} sub={<ZChip z={r.session.z} n={r.n} />} />
                          <Stat label="Last 5 sessions" value={spct(r.recent.sum, 2)} sub={<ZChip z={r.recent.z} n={r.n} />} />
                        </div>
                        <div className="sm-card-f">
                          β to ANT {num(r.betas.ANT, 2)}, to SPCX {num(r.betas.SPCX, 2)} · R² {num(r.r2, 2)} · residual σ {pct(r.sigma, 2)} per bar.{" "}
                          {verdict(r.recent.z, r.n, `${f} has run ahead of its holdings over the last 5 sessions.`, `${f} has lagged its holdings over the last 5 sessions.`)}
                        </div>
                      </>
                    ) : (
                      <p className="sm-muted">Only {r.n} bars, need {MIN_N}.</p>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="sm-h4">Cumulative residual, last 5 sessions</div>
            <LineChart
              rows={(() => {
                const m = new Map();
                for (const f of ["DXYZ", "VCX"]) for (const p of spread.residuals[f].cumulative || []) {
                  const row = m.get(p.endMs) || { t: p.endMs, d: p.date };
                  row[f] = p.cum;
                  m.set(p.endMs, row);
                }
                return [...m.values()].sort((a, b) => a.t - b.t);
              })()}
              series={[{ key: "DXYZ", label: "DXYZ", color: COLOR.DXYZ }, { key: "VCX", label: "VCX", color: COLOR.VCX }]}
              yFormat={(v) => spct(v, 1)}
              zero
              height={200}
              ariaLabel="Cumulative unexplained return over the last five sessions"
            />
            <div className="sm-grid2">
              <CorrTable matrix={spread.correlations.intraday} title="30-minute return correlation, since ANT listed" />
              <CorrTable
                matrix={spread.correlations.daily}
                title="Daily return correlation, each pair since both traded"
                note="ANT pairs have only a handful of daily returns. Greyed cells are under 20 observations, so read them as noise."
              />
            </div>
            <CorrTable matrix={spread.correlations.intraday3} title="30-minute correlation without ANT (60 days)" />
            <div className="sm-h4">Realized volatility (annualized)</div>
            <table className="sm-table">
              <thead><tr><th /><th>Intraday 30-min, since ANT listed</th><th>Daily, last 20 sessions</th></tr></thead>
              <tbody>
                {TICKERS.map((t) => (
                  <tr key={t}>
                    <th><span className="sm-swatch" style={{ background: COLOR[t] }} />{t}</th>
                    <td>{pct(spread.vols[t].intraday.vol, 0)} <span className="sm-n">N={spread.vols[t].intraday.n}</span></td>
                    <td className={spread.vols[t].daily20.n < MIN_N ? "sm-thin" : ""}>{pct(spread.vols[t].daily20.vol, 0)} <span className="sm-n">N={spread.vols[t].daily20.n}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="sm-note">Intraday vol leaves out overnight gaps, so it runs below close-to-close vol.</p>
          </>
        )}
      </section>

      {/* ── 03 ───────────────────────────────────────────────────── */}
      <section className="sm-section">
        <div className="sm-kicker">03</div>
        <h2 className="sm-h2">Options</h2>
        <p className="sm-lede">
          Nasdaq&apos;s delayed composite chains. Nasdaq publishes no IVs or greeks, so implied vols are backed out of each side of the quote with Black-Scholes (European, no dividends, r = {pct(chains?.riskFreeRate ?? 0.0378, 2)}), against Nasdaq&apos;s own delayed underlying price. These are American options, so long-dated puts are approximate. DXYZ and especially VCX quotes are wide, so read their IVs as ranges.
        </p>
        {chains && Object.keys(ch).length ? (
          <>
            <div className="sm-h4">ATM implied vol by expiry</div>
            <TermChart chains={ch} />

            <div className="sm-h4">Implied vs realized</div>
            <table className="sm-table">
              <thead><tr><th /><th>Spot (Nasdaq)</th><th>{CONSTANT_MATURITY_DAYS}-day ATM IV</th><th>Realized, 20d</th><th>IV ÷ realized</th><th>vs IV history</th></tr></thead>
              <tbody>
                {TICKERS.map((t) => {
                  const iv = constantMaturityIv(ch[t]?.expiries);
                  const rv = spread?.vols?.[t]?.daily20;
                  const hs = history?.cmIv?.length ? ivHistoryStats(history.cmIv, t, iv, { today }) : null;
                  return (
                    <tr key={t}>
                      <th><span className="sm-swatch" style={{ background: COLOR[t] }} />{t}</th>
                      <td>{usd(ch[t]?.underlying?.price)}</td>
                      <td>{pct(iv)}</td>
                      <td className={rv?.n < MIN_N ? "sm-thin" : ""}>{pct(rv?.vol)} <span className="sm-n">N={rv?.n ?? 0}</span></td>
                      <td>{Number.isFinite(iv) && rv?.vol ? `${num(iv / rv.vol, 2)}×` : "—"}</td>
                      <td>{hs?.n ? `${pct(hs.percentile, 0)} pctile · ${zf(hs.z)} (N=${hs.n})` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="sm-note">
              {CONSTANT_MATURITY_DAYS}-day IV interpolates total variance between the expiries on either side, and is blank when no expiry falls on each side. ANT&apos;s 20-day realized vol covers only its trading days so far.{" "}
              {history?.configured
                ? `Snapshot history: ${history.days} day${history.days === 1 ? "" : "s"} stored (daily at 3:30 pm ET).`
                : "Snapshot history: the daily snapshot job is built but not yet storing (no Blob store connected), so the history column stays blank until it is switched on."}
            </p>

            <div className="sm-h4">Cost of ANT exposure through each wrapper&apos;s options</div>
            <div className="sm-window">
              Expiry:
              <select value={target ?? ""} onChange={(e) => setExpiryPick(e.target.value)}>
                {fundExpiries.map((e) => <option key={e} value={e}>{shortDate(e)} {e.slice(0, 4)}</option>)}
              </select>
              <span style={{ marginLeft: 12 }}>Fund sensitivity to ANT:</span>
              {[["nav", "NAV look-through"], ["beta", "Empirical price beta"]].map(([k, l]) => (
                <button key={k} className={hBasis === k ? "on" : ""} onClick={() => setHBasis(k)}>{l}</button>
              ))}
            </div>
            <table className="sm-table sm-wide">
              <thead>
                <tr><th>ATM call</th><th>Expiry</th><th>Strike</th><th>Bid / ask</th><th>IV</th><th>Δ</th><th>$ per $1 ANT</th><th>ANT shares / contract</th><th>Premium per $1 of ANT Δ-notional (mid · ask)</th></tr>
              </thead>
              <tbody>
                {costRows.map(({ t, opt, h, cost }) => (
                  <tr key={t}>
                    <th><span className="sm-swatch" style={{ background: COLOR[t] }} />{t}</th>
                    <td>{opt ? `${shortDate(opt.expiry)} ${opt.expiry.slice(2, 4)}` : "—"}</td>
                    <td>{opt ? usd(opt.strike) : "—"}</td>
                    <td>{opt ? `${usd(opt.bid)} / ${usd(opt.ask)}` : "—"}</td>
                    <td>{opt ? `${pct(opt.iv)}${opt.ivBasis === "last" ? " (last)" : ""}` : "—"}</td>
                    <td>{num(opt?.delta, 2)}</td>
                    <td>{t === "ANT" ? "1" : num(h, 4)}</td>
                    <td>{num(cost?.antShares, 2)}</td>
                    <td><strong>{usd(cost?.perDollarMid, 3)}</strong> · {usd(cost?.perDollarAsk, 3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="sm-note">
              An ATM call on a fund gives Δ × 100 fund shares of delta. Each fund share moves about h dollars per $1 of ANT, so the call carries Δ × 100 × h ANT shares of exposure. The last column is the premium per dollar of that ANT exposure: lower is cheaper. <strong>NAV look-through</strong> is how much the fund&apos;s NAV moves. <strong>Empirical price beta</strong> is how much its price has actually moved with ANT (β from section 02 × fund price ÷ ANT price), and that is what a call on the fund actually delivers. The fund calls also carry SPCX, everything else in the fund, and discount risk that the ANT call does not. Expiries are matched to the nearest listed date, so check the expiry column.
            </p>
          </>
        ) : (
          <p className="sm-muted">{chainErr ? `Option chains unavailable: ${chainErr}` : "Loading chains…"}</p>
        )}
      </section>

      <footer className="sm-foot">
        <p>
          Sources: Yahoo Finance chart bars (30-minute, 60 days; daily, 1 year), Nasdaq option chains (delayed), and the Sept 30, 2026 N-PORT ledgers behind <a href="/dxyz">/dxyz</a> and <a href="/vcx">/vcx</a>. VCX&apos;s SpaceX SPV is dollar-denominated and stays at its Sept 30 mark. z-scores compare the latest value with the window <em>before</em> it. Cells marked with N under {MIN_N} are greyed. Not investment advice.
        </p>
      </footer>
    </main>
  );
}

const CSS = `
.sm-root { font-family: 'Fraunces', Georgia, serif; background: #fefdf8; color: #1c1917; max-width: 1180px; margin: 0 auto; padding: 48px 56px 80px; box-sizing: border-box; overflow-x: hidden; }
.sm-header { border-bottom: 1px solid #1c1917; padding-bottom: 28px; margin-bottom: 36px; }
.sm-eyebrow, .sm-kicker, .sm-badge, .sm-axis, .sm-label, .sm-n, .sm-z, .sm-stat-l, .sm-window, .sm-table, .sm-tip { font-family: 'JetBrains Mono', monospace; }
.sm-eyebrow { font-size: 11px; letter-spacing: 0.18em; color: #78716c; margin-bottom: 16px; font-weight: 500; }
.sm-title { font-size: 64px; line-height: 0.95; font-weight: 800; margin: 0 0 18px; letter-spacing: -0.03em; }
.sm-title em { color: #d97706; font-weight: 600; }
.sm-sub, .sm-lede { font-size: 16px; line-height: 1.55; color: #44403c; max-width: 820px; }
.sm-badges { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
.sm-badge { font-size: 11px; border: 1px solid #d6d3d1; padding: 3px 8px; border-radius: 3px; color: #57534e; }
.sm-section { margin-bottom: 56px; }
.sm-kicker { font-size: 11px; color: #a8a29e; letter-spacing: 0.18em; }
.sm-h2 { font-size: 32px; margin: 4px 0 10px; letter-spacing: -0.02em; }
.sm-h4 { font-family: 'JetBrains Mono', monospace; font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; color: #57534e; margin: 26px 0 8px; }
.sm-window { font-size: 12px; color: #57534e; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 12px 0; }
.sm-window button, .sm-window select { font: inherit; border: 1px solid #d6d3d1; background: #fff; padding: 4px 10px; border-radius: 3px; cursor: pointer; color: #1c1917; }
.sm-window button.on { background: #1c1917; color: #fefdf8; border-color: #1c1917; }
.sm-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 14px 0; }
.sm-card { border: 1px solid #e7e5e4; border-top: 4px solid #44403c; border-radius: 4px; background: #fff; padding: 14px 16px; min-width: 0; }
.sm-card-wide { grid-column: 1 / -1; }
.sm-card-h { font-family: 'JetBrains Mono', monospace; font-size: 13px; font-weight: 700; margin-bottom: 10px; }
.sm-stats { display: flex; gap: 22px; flex-wrap: wrap; }
.sm-stat-l { font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: #78716c; }
.sm-stat-v { font-size: 26px; font-weight: 700; font-variant-numeric: tabular-nums; }
.sm-stat-s { margin-top: 2px; }
.sm-card-f { font-size: 13px; color: #57534e; line-height: 1.5; margin-top: 10px; }
.sm-z { font-size: 12px; color: #44403c; }
.sm-z.flag { color: #b45309; font-weight: 700; }
.sm-z.thin, .sm-thin { color: #a8a29e; }
.sm-n { font-size: 10px; color: #a8a29e; }
.sm-chart { position: relative; }
.sm-chart svg { width: 100%; height: auto; display: block; }
.sm-axis { font-size: 10px; fill: #78716c; }
.sm-label { font-size: 11px; fill: #1c1917; font-weight: 700; }
.sm-tip { position: absolute; top: 4px; transform: translateX(-50%); background: #1c1917; color: #fefdf8; font-size: 11px; padding: 6px 8px; border-radius: 3px; pointer-events: none; white-space: nowrap; z-index: 2; }
.sm-tip-h { color: #d6d3d1; margin-bottom: 2px; }
.sm-swatch { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; vertical-align: middle; }
.sm-table { border-collapse: collapse; font-size: 12px; margin: 6px 0; font-variant-numeric: tabular-nums; display: block; overflow-x: auto; max-width: 100%; }
.sm-table th, .sm-table td { border-bottom: 1px solid #e7e5e4; padding: 5px 10px 5px 0; text-align: left; white-space: nowrap; }
.sm-table thead th { color: #78716c; font-weight: 500; font-size: 11px; }
.sm-wide { display: block; overflow-x: auto; max-width: 100%; }
.sm-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.sm-corr { min-width: 0; overflow-x: auto; }
.sm-note { font-size: 12px; color: #78716c; line-height: 1.5; max-width: 860px; }
.sm-muted { color: #a8a29e; }
.sm-link { font-family: 'JetBrains Mono', monospace; font-size: 12px; background: none; border: 0; color: #1d4ed8; cursor: pointer; padding: 8px 0; text-decoration: underline; }
.sm-root a { color: #1d4ed8; }
.sm-foot { border-top: 1px solid #e7e5e4; padding-top: 16px; font-size: 12px; color: #78716c; }
@media (max-width: 720px) {
  .sm-root { padding: 28px 16px 60px; }
  .sm-title { font-size: 44px; }
  .sm-cards, .sm-grid2 { grid-template-columns: 1fr; }
  .sm-stat-v { font-size: 22px; }
  .sm-chart { overflow-x: auto; }
  .sm-chart svg { min-width: 600px; }
}
`;
