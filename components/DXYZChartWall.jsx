"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { buildMapTiles } from "../lib/dxyzMap.mjs";
import { CHART_META, CHART_CAPTURED } from "../lib/dxyzChartMeta.mjs";
import { FILED } from "../lib/dxyzAtm.mjs";
import { calculateDxyzNav } from "../lib/dxyzNav.mjs";

// Portfolio map + Notice.co chart wall. Tile values come from the calculator's
// ledger (lib/dxyzMap.mjs), so the PPS/MOIC sliders, live ANT/SPCX and the ATM
// bridge all resize them. Colors and charts are a dated Oct 1, 2026 capture.

const fmtM = (v) => (v >= 10 ? `$${v.toFixed(0)}M` : v >= 1 ? `$${v.toFixed(1)}M` : `$${(v * 1000).toFixed(0)}K`);
const fmtC = (c) => (c == null ? "no chart" : `${c >= 0 ? "+" : "−"}${Math.abs(c).toLocaleString(undefined, { maximumFractionDigits: 0 })}%`);

function band(c) {
  if (c == null) return ["--na", "dark"];
  if (c < -50) return ["--dn-3", "light"];
  if (c < 0) return ["--dn-2", "light"];
  if (c < 50) return ["--up-1", "dark"];
  if (c < 200) return ["--up-2", "dark"];
  if (c < 700) return ["--up-3", "light"];
  return ["--up-4", "light"];
}

function squarify(items, x, y, w, h) {
  const out = [];
  const total = items.reduce((a, i) => a + i.v, 0);
  const scale = (w * h) / total;
  let rest = items.map((i) => ({ ...i, a: i.v * scale }));
  while (rest.length) {
    const short = Math.min(w, h);
    let row = [];
    let best = Infinity;
    for (let i = 0; i < rest.length; i++) {
      const r = rest.slice(0, i + 1);
      const s = r.reduce((a, b) => a + b.a, 0);
      const worst = Math.max(...r.map((b) => Math.max((short * short * b.a) / (s * s), (s * s) / (short * short * b.a))));
      if (worst <= best) {
        best = worst;
        row = r;
      } else break;
    }
    const s = row.reduce((a, b) => a + b.a, 0);
    if (w >= h) {
      const rw = s / h;
      let yy = y;
      row.forEach((b) => {
        const bh = b.a / rw;
        out.push({ ...b, x, y: yy, w: rw, h: bh });
        yy += bh;
      });
      x += rw;
      w -= rw;
    } else {
      const rh = s / w;
      let xx = x;
      row.forEach((b) => {
        const bw = b.a / rh;
        out.push({ ...b, x: xx, y, w: bw, h: rh });
        xx += bw;
      });
      y += rh;
      h -= rh;
    }
    rest = rest.slice(row.length);
  }
  return out;
}

// Sept 30 filed book at filed marks: the basis destiny.xyz's Top 10 uses.
const REPORTED = buildMapTiles({ calc: calculateDxyzNav({ includeSubsequent: false }), shares: FILED.sharesOutstanding, price: 0 });
const baseHeight = () => Math.min(560, Math.max(360, window.innerWidth * 0.52));

const fmtUsd = (v) => (v >= 0.995 ? `$${v.toFixed(2)}` : v >= 0.01 ? `${(v * 100).toFixed(0)}¢` : "<1¢");

export default function DXYZChartWall({ calc, netAssets, shares, price, priceOk = true, priceChip = "" }) {
  const [open, setOpen] = useState(false);
  const [includeCash, setIncludeCash] = useState(true);
  const [mode, setMode] = useState("reported");
  const treeRef = useRef(null);

  const map = useMemo(() => buildMapTiles({ calc, netAssets, shares, price }), [calc, netAssets, shares, price]);
  const perOk = map.perHundredTotal != null;
  const per100 = mode === "per100" && perOk;
  const anthNow = map.named.find((t) => t.name === "Anthropic");
  const anthFiled = REPORTED.named.find((t) => t.name === "Anthropic");

  const namedM = map.namedTotal / 1e6;
  const charted = map.named.filter((t) => CHART_META[t.name]?.c != null);
  const up = charted.filter((t) => CHART_META[t.name].c > 0);
  const chartedVal = charted.reduce((a, t) => a + t.value, 0);
  const upVal = chartedVal > 0 ? up.reduce((a, t) => a + t.value, 0) / chartedVal : 0;
  const top3 = map.named.slice(0, 3).reduce((a, t) => a + t.value, 0);
  const estimated = Math.abs(map.nav - FILED.navPerShare) > 0.005;
  const discount = map.price > 0 ? map.price / map.nav - 1 : null;

  useEffect(() => {
    const tree = treeRef.current;
    if (!open || !tree) return undefined;
    const draw = () => {
      const src = per100 ? map : REPORTED;
      const items = [...src.named, ...(includeCash ? src.extra : [])]
        .filter((t) => t.value > 0)
        .map((t) => ({ ...t, v: t.value, meta: CHART_META[t.name] }))
        .sort((a, b) => b.v - a.v);
      const width = tree.clientWidth;
      const base = baseHeight();
      // Per $100: map area is drawn to scale against $100 (the dashed line).
      const shownPer = per100 ? items.reduce((a, i) => a + i.perHundred, 0) : 100;
      const scale = per100 ? Math.min(Math.max(shownPer / 100, 0.2), 3) : 1;
      const height = base * scale;
      tree.style.height = `${Math.max(height, per100 ? base : 0) + (per100 ? 34 : 0)}px`;
      if (width < 10 || height < 10 || !items.length) return;
      tree.replaceChildren();
      squarify(items, 0, 0, width, height).forEach((tile) => {
        const link = document.createElement(tile.meta ? "a" : "div");
        link.className = "dxyz-wall-tile";
        if (tile.meta) link.href = `#c-${tile.meta.k}`;
        const c = tile.meta ? tile.meta.c : null;
        const [token, ink] = band(c);
        link.style.left = `${tile.x}px`;
        link.style.top = `${tile.y}px`;
        link.style.width = `${tile.w}px`;
        link.style.height = `${tile.h}px`;
        link.style.background = tile.cash ? "var(--line)" : `var(${token})`;
        link.style.color = tile.cash ? "var(--muted)" : `var(${ink === "light" ? "--tile-ink-light" : "--tile-ink-dark"})`;
        const area = tile.w * tile.h;
        if (area < 9000) link.classList.add("small");
        if (area < 1800 || tile.w < 38 || tile.h < 22) link.classList.add("tiny");
        const name = document.createElement("span");
        name.className = "n";
        name.style.fontSize = `${Math.max(11, Math.min(30, Math.sqrt(area) / 8))}px`;
        name.textContent = tile.name;
        const pct = `${(per100 ? tile.perHundred : tile.pctOfNav).toFixed(1)}%`;
        const value = document.createElement("span");
        value.className = "v";
        value.textContent = `${pct} · ${fmtM(tile.v / 1e6)}`;
        link.append(name, value);
        const move = tile.cash ? "" : !tile.meta ? "added after Oct 1" : c == null ? "no chart" : `2Y ${fmtC(c)}`;
        if (move) {
          const change = document.createElement("span");
          change.className = "c";
          change.textContent = move;
          link.append(change);
        }
        link.title = per100
          ? `${tile.name} — ${fmtUsd(tile.perHundred)} per $100 of DXYZ (${fmtM(tile.v / 1e6)} today)${move ? ` · ${move}` : ""}`
          : `${tile.name} — ${pct} of Sept 30 net assets (${fmtM(tile.v / 1e6)})${move ? ` · ${move}` : ""}`;
        tree.append(link);
      });
      if (per100) {
        const par = document.createElement("div");
        par.className = "dxyz-wall-par";
        par.style.top = `${base}px`;
        const extra = shownPer - 100;
        const label = document.createElement("span");
        par.append(label);
        label.textContent = extra >= 0
          ? `▲ $100 you paid · past this line: +${fmtUsd(extra)} of NAV from the discount`
          : `▲ $100 you paid · the tiles stop ${fmtUsd(-extra)} short: the premium`;
        tree.append(par);
      }
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(tree);
    return () => observer.disconnect();
  }, [open, includeCash, per100, map]);

  return (
    <details
      className="dxyz-chart-acc"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        <span className="dxyz-chart-acc-kicker">Map</span>
        <span className="dxyz-chart-acc-title">Portfolio map &amp; chart wall</span>
        <span className="dxyz-chart-acc-meta">Follows the calculator · charts captured {CHART_CAPTURED}</span>
      </summary>
      {open && (
        <div className="dxyz-wall">
          <header>
            <div className="eyebrow">Destiny Tech100 · NYSE: DXYZ · charts captured {CHART_CAPTURED}</div>
            <h2>Holdings, two years of price action</h2>
            <p className="lede">
              Every named position, sized by its value on the calculator above. The PPS and MOIC inputs, live ANT and SPCX, and the ATM bridge all resize the tiles. Colors and charts are Notice.co&apos;s two-year view, captured {CHART_CAPTURED}; they do not update.
            </p>
            <div className="stats">
              <span><b>{fmtM(namedM)}</b> in named positions</span>
              <span><b>{up.length} of {charted.length}</b> charted names up over 2Y</span>
              <span><b>{Math.round(upVal * 100)}%</b> of charted value sits in names that rose</span>
              <span><b>3</b> names = {map.namedTotal > 0 ? Math.round((top3 / map.namedTotal) * 100) : 0}% of positions</span>
            </div>
          </header>

          <section className="panel" aria-labelledby="dxyz-tree-h">
            <div className="panel-head">
              <h3 id="dxyz-tree-h">Portfolio map</h3>
              <div className="controls">
                <div className="seg" role="radiogroup" aria-label="Tile values">
                  <button type="button" role="radio" aria-checked={!per100} className={per100 ? "" : "on"} onClick={() => setMode("reported")}>As reported · 9/30</button>
                  <button type="button" role="radio" aria-checked={per100} className={per100 ? "on" : ""} disabled={!perOk} onClick={() => setMode("per100")}>Per $100 · today</button>
                </div>
                <label className="toggle" htmlFor="dxyz-wall-cash">
                  <input
                    id="dxyz-wall-cash"
                    type="checkbox"
                    checked={includeCash}
                    onChange={(event) => setIncludeCash(event.target.checked)}
                  />
                  Include cash &amp; long tail
                </label>
              </div>
            </div>
            {!per100 && (
              <p className="per100" data-testid="dxyz-map-reported">
                <b>% of net assets at the September 30, 2026 filing</b> (${(FILED.netAssets / 1e9).toFixed(2)}B, NAV ${FILED.navPerShare.toFixed(2)}). Same basis as the Top 10 on destiny.xyz; adds up to 100%. Ignores today&apos;s DXYZ, ANT and SPCX prices.
              </p>
            )}
            {per100 && (
              <p className="per100" data-testid="dxyz-map-per100">
                <b>$100 of DXYZ at ${map.price.toFixed(2)}{priceOk ? "" : "*"} buys {fmtUsd(map.perHundredTotal)} of NAV.</b>{" "}
                {estimated ? "Estimated" : "Filed"} NAV ${map.nav.toFixed(2)}/share · {discount < 0 ? `${Math.abs(discount * 100).toFixed(0)}% discount` : `${(discount * 100).toFixed(0)}% premium`}.
                {anthNow && anthFiled && ` Anthropic is ${anthNow.perHundred.toFixed(1)}% of what you paid, vs ${anthFiled.pctOfNav.toFixed(1)}% of reported NAV.`}
                {!includeCash && ` Tiles show the ${fmtUsd(map.namedTotal * (map.perHundredTotal / map.netAssets))} in named positions; tick “Include cash & long tail” for the rest.`}
                {!priceOk && ` *${priceChip}`}
              </p>
            )}
            <div
              id="dxyz-wall-tree"
              ref={treeRef}
              role="img"
              aria-label={`Treemap of DXYZ positions sized by value${per100 ? ", labelled in dollars per $100 of DXYZ" : ""} and colored by two-year price change`}
            />
            <div className="legend">
              <span>{per100 ? "Tile area = $ of NAV per $100 of DXYZ, to scale against the $100 line" : "Tile size = % of Sept 30 net assets"} · color = 2Y move on Notice ({CHART_CAPTURED})</span>
              <span><i className="sw dn3" />down &gt;50%</span>
              <span><i className="sw dn2" />down</span>
              <span><i className="sw up1" />0–50%</span>
              <span><i className="sw up2" />50–200%</span>
              <span><i className="sw up3" />200–700%</span>
              <span><i className="sw up4" />&gt;700%</span>
              <span><i className="sw na" />no chart</span>
            </div>
          </section>

          <section aria-labelledby="dxyz-grid-h">
            <h3 id="dxyz-grid-h">Two-year charts, largest position first</h3>
            <div className="grid">
              {map.named.filter((t) => CHART_META[t.name]).map((t) => {
                const meta = CHART_META[t.name];
                const cls = meta.c == null ? "na" : meta.c >= 0 ? "up" : "dn";
                return (
                  <article className="card" id={`c-${meta.k}`} key={meta.k}>
                    <div className="card-top">
                      <h4>{t.name}</h4>
                      <span className={`chip ${cls}`}>{fmtC(meta.c)}</span>
                    </div>
                    <div className="meta">
                      {fmtM(t.value / 1e6)} today{perOk ? ` · ${fmtUsd(t.perHundred)} per $100 of DXYZ` : ""} · {(REPORTED.named.find((r) => r.name === t.name)?.pctOfNav ?? 0).toFixed(1)}% reported · {meta.s}
                    </div>
                    {meta.c == null ? (
                      <div className="chart empty">No Notice.co page.</div>
                    ) : (
                      <div className="chart">
                        <img
                          src={`/dxyz-charts/${meta.k}.jpg`}
                          alt={`${t.name} two-year price chart from Notice.co, captured ${CHART_CAPTURED}`}
                          loading="lazy"
                        />
                      </div>
                    )}
                    {meta.note ? <p className="note">{meta.note}</p> : null}
                  </article>
                );
              })}
            </div>
          </section>

          <footer>
            <p>Tile values are the calculator&apos;s current ledger: the September 30 NPORT holdings at your PPS/MOIC inputs, live SPCX and ANT, post-9/30 deals at cost, and the ATM bridge. Tiles sum to net assets. &quot;Cash &amp; other net assets&quot; is the money market (less post-9/30 deal cost), other assets less liabilities, and the bridge&apos;s modeled ATM proceeds, fees and interest. OpenAI combines the equity SPV (including the Aug 13 lot), the Oct 13 Series D lot and PPUs.</p>
            <p>As reported uses the September 30 N-PORT at filed marks: each position&apos;s % of net assets, which is how destiny.xyz shows its Top 10. One-decimal weights match the site except Anthropic (20.96%, shown there as 20.9%) and SpaceX (8.37% across four lines, shown as 8.3%). The 1.4% Hexagon Master LLC – Series 1 position is filed as Ferox Games B.V. Series F preferred. Ferox Games B.V. (formerly Get Wrecked B.V.) is General Intuition&apos;s earlier Dutch corporate name, per PitchBook&apos;s company profile. General Intuition was spun out of Medal, the game-clip platform, in October 2025 with a $133.7M seed led by Khosla Ventures and General Catalyst (TechCrunch, Oct 16, 2025); Pim de Witte is CEO of both. destiny.xyz lists the position as General Intuition.</p>
            <p>Per $100 of DXYZ = position value ÷ shares outstanding ÷ DXYZ price × 100, using the same shares and price as the bottom bar, so the total equals NAV ÷ price × 100. At a discount it is more than $100; at a premium, less.</p>
            <p>Charts are Notice.co&apos;s 2Y view, screenshotted {CHART_CAPTURED}. Notice prices are algorithmic estimates from secondary and reference data. The percent on each card is the change Notice shows over the visible window. Fluidstack and CHAOS histories start partway through the two years. Beast Industries and General Intuition (Ferox) have no Notice page. Positions bought after the capture (Erebor, EnduroSat, Synchron, and the post-9/30 deals) are grey with no chart.</p>
            <p>Boom&apos;s cliff in early 2026 is probably a share-basis change (recap or new share class) in Notice&apos;s series rather than a 97% loss. Treat that chart with caution.</p>
          </footer>
        </div>
      )}
      <style>{WALL_CSS}</style>
    </details>
  );
}

const WALL_CSS = `
.dxyz-chart-acc {
  border: 1px solid #1c1917;
  background: #fff;
  margin: 28px 0 8px;
}
.dxyz-chart-acc summary {
  cursor: pointer;
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 10px 16px;
  padding: 16px 18px;
}
.dxyz-chart-acc summary::-webkit-details-marker { display: none; }
.dxyz-chart-acc summary::before {
  content: "+";
  font-family: var(--font-mono), "JetBrains Mono", monospace;
  color: #d97706;
  font-weight: 700;
  width: 1ch;
}
.dxyz-chart-acc[open] summary::before { content: "–"; }
.dxyz-chart-acc-kicker {
  font-family: var(--font-mono), "JetBrains Mono", monospace;
  font-size: 12px;
  color: #d97706;
  font-weight: 700;
  letter-spacing: 0.05em;
}
.dxyz-chart-acc-title {
  font-size: 22px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.dxyz-chart-acc-meta {
  margin-left: auto;
  font-family: var(--font-mono), "JetBrains Mono", monospace;
  font-size: 11px;
  color: #78716c;
}
.dxyz-wall {
  --bg: #f6f5f1;
  --surface: #ffffff;
  --ink: #1c1917;
  --muted: #57534e;
  --line: #e7e5e4;
  --accent: #d97706;
  --up-1: #d6efdf;
  --up-2: #8fd1a8;
  --up-3: #3fa56b;
  --up-4: #1c7546;
  --dn-1: #f7dcd8;
  --dn-2: #e58f84;
  --dn-3: #c0453a;
  --na: #d8dce3;
  --tile-ink-dark: #10241a;
  --tile-ink-light: #ffffff;
  background: var(--bg);
  color: var(--ink);
  padding: 8px 18px 22px;
  display: grid;
  gap: 22px;
  font-size: 15px;
  line-height: 1.5;
}
.dxyz-wall .eyebrow {
  font-family: var(--font-mono), "JetBrains Mono", monospace;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--muted);
}
.dxyz-wall h2, .dxyz-wall h3, .dxyz-wall h4 { margin: 0; font-weight: 600; letter-spacing: -0.01em; }
.dxyz-wall h2 { font-size: 28px; }
.dxyz-wall h3 { font-size: 20px; }
.dxyz-wall h4 { font-size: 17px; }
.dxyz-wall .lede { color: var(--muted); max-width: 72ch; margin: 6px 0 0; }
.dxyz-wall .stats {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 28px;
  margin-top: 12px;
  font-family: var(--font-mono), "JetBrains Mono", monospace;
  font-size: 13px;
  color: var(--muted);
}
.dxyz-wall .stats b { color: var(--ink); font-weight: 600; font-size: 15px; }
.dxyz-wall .panel {
  background: var(--surface);
  border: 1px solid var(--line);
  padding: 16px;
  display: grid;
  gap: 12px;
}
.dxyz-wall .panel-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; }
.dxyz-wall .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; }
.dxyz-wall .seg { display: inline-flex; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
.dxyz-wall .seg button { white-space: nowrap; font: inherit; font-size: 13px; padding: 5px 10px; border: 0; background: var(--surface); color: var(--muted); cursor: pointer; }
.dxyz-wall .seg button + button { border-left: 1px solid var(--line); }
.dxyz-wall .seg button.on { background: var(--ink); color: #fff; }
.dxyz-wall .seg button:disabled { opacity: 0.5; cursor: not-allowed; }
.dxyz-wall .per100 { margin: 0; font-size: 14px; color: var(--muted); }
.dxyz-wall .per100 b { color: var(--ink); }
.dxyz-wall .toggle { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: var(--muted); cursor: pointer; }
.dxyz-wall .toggle input { accent-color: var(--accent); width: 16px; height: 16px; }
.dxyz-wall .legend {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  font-family: var(--font-mono), "JetBrains Mono", monospace;
  font-size: 12px;
  color: var(--muted);
  align-items: center;
}
.dxyz-wall .sw { display: inline-block; width: 14px; height: 14px; border-radius: 3px; vertical-align: -2px; margin-right: 5px; }
.dxyz-wall .sw.dn3 { background: var(--dn-3); }
.dxyz-wall .sw.dn2 { background: var(--dn-2); }
.dxyz-wall .sw.up1 { background: var(--up-1); }
.dxyz-wall .sw.up2 { background: var(--up-2); }
.dxyz-wall .sw.up3 { background: var(--up-3); }
.dxyz-wall .sw.up4 { background: var(--up-4); }
.dxyz-wall .sw.na { background: var(--na); }
#dxyz-wall-tree { position: relative; width: 100%; height: clamp(360px, 52vw, 560px); overflow: hidden; }
.dxyz-wall-tile {
  position: absolute;
  box-sizing: border-box;
  border: 2px solid var(--surface);
  border-radius: 6px;
  padding: 8px 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-decoration: none;
}
.dxyz-wall-par {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 2px dashed var(--ink);
  display: flex;
  justify-content: flex-end;
  font-family: var(--font-mono), "JetBrains Mono", monospace;
  font-size: 12px;
  color: var(--ink);
  pointer-events: none;
}
.dxyz-wall-par span { background: var(--surface); padding: 2px 8px; border: 1px solid var(--ink); border-top: 0; border-radius: 0 0 4px 4px; }
.dxyz-wall-tile:hover { filter: brightness(1.06); }
.dxyz-wall-tile .n { font-weight: 650; line-height: 1.1; }
.dxyz-wall-tile .v, .dxyz-wall-tile .c {
  font-family: var(--font-mono), "JetBrains Mono", monospace;
  font-size: 12px;
}
.dxyz-wall-tile .v { opacity: 0.85; }
.dxyz-wall-tile .c { font-weight: 500; }
.dxyz-wall-tile.small .v, .dxyz-wall-tile.small .c { display: none; }
.dxyz-wall-tile.tiny .n { display: none; }
.dxyz-wall-tile.tiny { padding: 0; border-width: 1px; }
.dxyz-wall .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; margin-top: 12px; }
.dxyz-wall .card {
  background: var(--surface);
  border: 1px solid var(--line);
  padding: 12px;
  display: grid;
  gap: 8px;
  min-width: 0;
}
.dxyz-wall .card-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.dxyz-wall .meta {
  font-family: var(--font-mono), "JetBrains Mono", monospace;
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.dxyz-wall .chip {
  font-family: var(--font-mono), "JetBrains Mono", monospace;
  font-size: 12px;
  font-weight: 500;
  padding: 2px 7px;
  border-radius: 999px;
  white-space: nowrap;
}
.dxyz-wall .chip.up { background: var(--up-1); color: var(--up-4); }
.dxyz-wall .chip.dn { background: var(--dn-1); color: var(--dn-3); }
.dxyz-wall .chip.na { background: var(--na); color: var(--muted); }
.dxyz-wall .chart { overflow: hidden; background: #fff; aspect-ratio: 763 / 308; max-width: 100%; }
.dxyz-wall .chart img { display: block; width: 100%; height: 100%; object-fit: cover; }
.dxyz-wall .chart.empty {
  display: grid;
  place-items: center;
  background: var(--bg);
  border: 1px dashed var(--line);
  color: var(--muted);
  font-size: 13px;
  text-align: center;
  padding: 12px;
}
.dxyz-wall .note, .dxyz-wall footer { font-size: 12px; color: var(--muted); margin: 0; }
.dxyz-wall footer { display: grid; gap: 6px; max-width: 90ch; }
@media (max-width: 720px) {
  .dxyz-chart-acc-meta { margin-left: 0; }
  .dxyz-chart-acc-title { font-size: 18px; }
}
`;
