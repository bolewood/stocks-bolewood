import test from "node:test";
import assert from "node:assert/strict";
import {
  parseYahooBars,
  rthBars,
  alignBars,
  makeDxyzNavModel,
  vcxNavModel,
  discountSeries,
  latestZ,
  intradayReturns,
  residualTape,
  correlationMatrix,
  dailyCorrelationMatrix,
  priceBetaToDollars,
  ANT_FIRST_TRADE,
  BAR_MS,
  VCX_NAV_PER_ANT,
} from "../lib/spreadMonitor.mjs";
import { vcxFiledNetAssets, vcxNavPerShareAt, ANTHROPIC_MARK_PER_ANT, VCX_ANT_SHARE_EQUIVALENTS } from "../lib/vcxNav.mjs";
import { calculateDxyzNav, SHARE_DENOMINATED } from "../lib/dxyzNav.mjs";
import { computeAtmBridge, FILED } from "../lib/dxyzAtm.mjs";
import snapshot from "../app/api/dxyz-history/snapshot.json" with { type: "json" };

test("vcxNav: Sept 30 ledger ties to N-PORT net assets and $22.33 NAV", () => {
  assert.ok(Math.abs(vcxFiledNetAssets() - 809_498_666.89) < 0.01);
  assert.equal(vcxNavPerShareAt({}).toFixed(2), "22.33");
  assert.equal(vcxNavPerShareAt({ ant: ANTHROPIC_MARK_PER_ANT }).toFixed(4), vcxNavPerShareAt({}).toFixed(4));
  // /vcx "Anthropic at live ANT": vehicles × ANT ÷ $58.90 (Reddit post: ~$26.20 at $106.45).
  assert.equal(vcxNavPerShareAt({ ant: 106.45 }).toFixed(2), "26.20");
  assert.ok(Math.abs(VCX_ANT_SHARE_EQUIVALENTS - 173_628_474 / 58.90095) < 1e-6);
  assert.ok(Math.abs(VCX_NAV_PER_ANT - (vcxNavPerShareAt({ ant: 101 }) - vcxNavPerShareAt({ ant: 100 }))) < 1e-9);
});

test("DXYZ NAV model = /dxyz ledger + ATM bridge at the same prices", () => {
  const rows = snapshot.rows;
  const date = "2026-11-17";
  const navAt = makeDxyzNavModel(rows);
  const pps = Object.fromEntries(SHARE_DENOMINATED.map((p) => [p.name, p.mark_pps_1231]));
  pps.Anthropic = 106.8;
  pps.SpaceX = 137.5;
  const holdings = calculateDxyzNav({ ppsOverrides: pps });
  const bridge = computeAtmBridge({ rows: rows.filter((r) => r.date < date), markedNetAssets: holdings.totalNAV, baselineShares: FILED.sharesOutstanding, asOfDate: date });
  const got = navAt({ ant: 106.8, spcx: 137.5, date });
  assert.equal(got.nav, bridge.proFormaNav);
  assert.equal(got.holdingsNav, holdings.navPerShare);
  // Fees net of interest pull the bridged NAV a few cents below holdings-only.
  assert.ok(got.nav < got.holdingsNav && got.holdingsNav - got.nav < 0.2);
});

function yahoo(symbol, startSec, closes, volumes, stepSec = 1800) {
  return {
    chart: {
      result: [{
        meta: { symbol },
        timestamp: closes.map((_, i) => startSec + i * stepSec),
        indicators: { quote: [{ close: closes, volume: volumes ?? closes.map(() => 1000) }] },
      }],
    },
  };
}

// 2026-11-20 14:30 UTC = 09:30 ET (a Friday session).
const OPEN_SEC = Date.UTC(2026, 10, 20, 14, 30) / 1000;

test("parseYahooBars: start-stamped bars, symbol guard, zero-volume placeholders dropped", () => {
  assert.equal(parseYahooBars(yahoo("XYZ", OPEN_SEC, [1]), "ANT", BAR_MS), null);
  const bars = parseYahooBars(yahoo("ANT", OPEN_SEC, [83, null, 100, 101], [0, null, 5, 5]), "ANT", BAR_MS);
  assert.deepEqual(bars.map((b) => b.close), [100, 101]);
  assert.equal(bars[0].endMs, (OPEN_SEC + 2 * 1800) * 1000 + BAR_MS);
  assert.equal(bars[0].date, "2026-11-20");
  // Pre-market bar (starting 09:00 ET) is outside RTH.
  const pre = parseYahooBars(yahoo("ANT", OPEN_SEC - 1800, [99, 100]), "ANT", BAR_MS);
  assert.deepEqual(rthBars(pre).map((b) => b.close), [100]);
});

test("alignBars drops rows with a missing ticker instead of carrying prices forward", () => {
  const mk = (closes) => closes.map((c, i) => (c == null ? null : { endMs: 1000 + i, date: "2026-11-20", close: c })).filter(Boolean);
  const aligned = alignBars({ A: mk([1, 2, 3]), B: mk([10, null, 30]) }, ["A", "B"]);
  assert.deepEqual(aligned.map((r) => [r.A, r.B]), [[1, 10], [3, 30]]);
});

test("discountSeries starts at the ANT first trade and uses price ÷ NAV − 1", () => {
  const navAt = () => ({ nav: 40 });
  const vcx = () => ({ nav: 25 });
  const rows = [
    { endMs: 1, date: "2026-11-18", ANT: 83, SPCX: 140, DXYZ: 30, VCX: 20 },
    { endMs: 2, date: ANT_FIRST_TRADE, ANT: 100, SPCX: 140, DXYZ: 26, VCX: 15 },
  ];
  const s = discountSeries(rows, { dxyzNavAt: navAt, vcxNavAt: vcx });
  assert.equal(s.length, 1);
  assert.ok(Math.abs(s[0].dxyzDisc - (26 / 40 - 1)) < 1e-12);
  assert.ok(Math.abs(s[0].vcxDisc - (15 / 25 - 1)) < 1e-12);
  assert.ok(Math.abs(s[0].spread - (s[0].dxyzDisc - s[0].vcxDisc)) < 1e-12);
  const real = discountSeries([{ ...rows[1] }], { dxyzNavAt: makeDxyzNavModel(snapshot.rows), vcxNavAt: vcxNavModel });
  assert.ok(real[0].vcxNav > 20 && real[0].dxyzNav > 30);
});

test("latestZ scores the last point against the window before it", () => {
  const s = [0, 1, 2, 3, 4, 10].map((v) => ({ v }));
  const z = latestZ(s, "v");
  assert.equal(z.n, 5);
  assert.equal(z.mean, 2);
  assert.ok(Math.abs(z.sd - Math.sqrt(2.5)) < 1e-12);
  assert.ok(Math.abs(z.z - 8 / Math.sqrt(2.5)) < 1e-12);
  assert.equal(latestZ(s, "v", { windowBars: 2 }).n, 2);
  assert.equal(latestZ([{ v: 1 }], "v").z, null);
});

test("intradayReturns skips overnight and gapped bars", () => {
  const rows = [
    { endMs: 0, date: "d1", A: 100 },
    { endMs: BAR_MS, date: "d1", A: 110 },
    { endMs: 4 * BAR_MS, date: "d1", A: 120 }, // 90-minute gap: skipped
    { endMs: 5 * BAR_MS, date: "d2", A: 100 }, // new session: skipped
    { endMs: 6 * BAR_MS, date: "d2", A: 105 },
  ];
  const r = intradayReturns(rows, ["A"]);
  assert.deepEqual(r.map((x) => Number(x.A.toFixed(6))), [0.1, 0.05]);
});

test("residualTape recovers known betas and flags a planted residual", () => {
  const samples = [];
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.02;
  for (let d = 0; d < 6; d++) for (let i = 0; i < 12; i++) {
    const ANT = rand();
    const SPCX = rand();
    samples.push({ endMs: d * 1e6 + i, date: `2026-11-${20 + d}`, ANT, SPCX, DXYZ: 0.3 * ANT + 0.2 * SPCX + rand() * 0.1 });
  }
  const base = residualTape(samples, "DXYZ");
  assert.ok(base.enough && Math.abs(base.betas.ANT - 0.3) < 0.05 && Math.abs(base.betas.SPCX - 0.2) < 0.05);
  // Push the last session down 0.5% per bar with no factor move: big negative z.
  const shocked = samples.map((s) => (s.date === "2026-11-25" ? { ...s, DXYZ: s.DXYZ - 0.005 } : s));
  const r = residualTape(shocked, "DXYZ");
  assert.ok(r.session.z < -3, `session z ${r.session.z}`);
  assert.equal(r.session.k, 12);
  assert.equal(residualTape(samples.slice(0, 10), "DXYZ").enough, false);
});

test("correlation matrices report N per cell; daily pairs use their own overlap", () => {
  const samples = [1, 2, 3, 4].map((x) => ({ A: x, B: 2 * x, C: -x }));
  const m = correlationMatrix(samples, ["A", "B", "C"]);
  assert.equal(m.cells["A|B"].n, 4);
  assert.ok(Math.abs(m.cells["A|B"].r - 1) < 1e-12);
  assert.ok(Math.abs(m.cells["A|C"].r + 1) < 1e-12);
  const daily = dailyCorrelationMatrix({
    A: [1, 2, 3, 4, 5, 6].map((c, i) => ({ date: `d${i}`, close: c })),
    B: [2, 3, 4, 5].map((c, i) => ({ date: `d${i + 2}`, close: c })),
  }, ["A", "B"]);
  assert.equal(daily.cells["A|B"].n, 3);
  assert.equal(daily.cells["A|B"].since, "d3");
});

test("priceBetaToDollars converts a return beta into $ per $1 of ANT", () => {
  assert.ok(Math.abs(priceBetaToDollars(0.2, 25, 100) - 0.05) < 1e-12);
  assert.equal(priceBetaToDollars(null, 25, 100), null);
});
