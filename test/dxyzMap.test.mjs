import test from "node:test";
import assert from "node:assert/strict";
import { buildMapTiles, CASH_TILE, LONG_TAIL_TILE } from "../lib/dxyzMap.mjs";
import { calculateDxyzNav, SHARE_DENOMINATED, ANTHROPIC_FILED_MARK_PPS } from "../lib/dxyzNav.mjs";
import { FILED } from "../lib/dxyzAtm.mjs";
import { OPENAI_PPU_SPV } from "../lib/dxyzHoldings.mjs";
import { CHART_META } from "../lib/dxyzChartMeta.mjs";

const SHARES = FILED.sharesOutstanding;
const sum = (tiles) => tiles.reduce((s, t) => s + t.value, 0);

test("Sept 30 restore: tiles tie to filed net assets", () => {
  const calc = calculateDxyzNav({ includeSubsequent: false });
  const map = buildMapTiles({ calc, shares: SHARES, price: 25.27 });
  assert.ok(Math.abs(sum([...map.named, ...map.extra]) - FILED.netAssets) < 1);
  assert.equal(map.named.some((t) => t.subsequent), false);
  assert.ok(map.extra.every((t) => t.value > 0));
});

test("per-$100 total = NAV ÷ price × 100, at a discount and a premium", () => {
  const calc = calculateDxyzNav();
  for (const price of [12, 25.27, 38.32, 50]) {
    const map = buildMapTiles({ calc, shares: SHARES, price });
    const tiles = [...map.named, ...map.extra];
    const per = tiles.reduce((s, t) => s + t.perHundred, 0);
    assert.ok(Math.abs(per - (map.nav / price) * 100) < 1e-6);
    assert.ok(Math.abs(map.perHundredTotal - per) < 1e-6);
  }
  assert.ok(buildMapTiles({ calc, shares: SHARES, price: 50 }).perHundredTotal < 100);
  assert.equal(buildMapTiles({ calc, shares: SHARES, price: 0 }).perHundredTotal, null);
});

test("ATM bridge gap lands in cash; tiles tie to pro forma net assets", () => {
  const calc = calculateDxyzNav();
  const netAssets = calc.totalNAV + 12_345_678;
  const map = buildMapTiles({ calc, netAssets, shares: SHARES + 300_000, price: 25 });
  assert.equal(map.bridgeAdjustment, 12_345_678);
  assert.ok(Math.abs(sum([...map.named, ...map.extra]) - netAssets) < 1);
  assert.ok(Math.abs(map.perHundredTotal - (netAssets / (SHARES + 300_000) / 25) * 100) < 1e-9);
});

test("OpenAI tile = equity SPV + Oct 13 Series D + PPUs; post-9/30 deals by company", () => {
  const calc = calculateDxyzNav();
  const map = buildMapTiles({ calc, shares: SHARES, price: 25 });
  const oai = map.named.find((t) => t.name === "OpenAI");
  const equity = calc.shareRows.find((r) => r.name === "OpenAI").positionValue;
  assert.ok(Math.abs(oai.value - (equity + calc.subsequentValue + OPENAI_PPU_SPV.valUSD)) < 1);
  for (const n of ["Blue Origin", "Varda", "Together AI", "Blykalla AB"]) {
    assert.ok(map.named.find((t) => t.name === n)?.subsequent, n);
  }
  // Cash is net of post-9/30 deal cost.
  const cash0 = buildMapTiles({ calc: calculateDxyzNav({ includeSubsequent: false }), shares: SHARES, price: 25 }).extra.find((t) => t.name === CASH_TILE).value;
  assert.ok(Math.abs(cash0 - map.extra.find((t) => t.name === CASH_TILE).value - calc.cashSpent) < 1);
  assert.ok(map.extra.find((t) => t.name === LONG_TAIL_TILE));
});

test("Anthropic tile follows the ANT input", () => {
  const pps = Object.fromEntries(SHARE_DENOMINATED.map((p) => [p.name, p.mark_pps_1231]));
  const base = buildMapTiles({ calc: calculateDxyzNav({ ppsOverrides: pps }), shares: SHARES, price: 25 });
  const up = buildMapTiles({ calc: calculateDxyzNav({ ppsOverrides: { ...pps, Anthropic: ANTHROPIC_FILED_MARK_PPS + 10 } }), shares: SHARES, price: 25 });
  const a = (m) => m.named.find((t) => t.name === "Anthropic").value;
  assert.ok(Math.abs(a(up) - a(base) - 10 * 3_860_880) < 1);
});

test("every Oct 1 chart capture resolves to a live tile", () => {
  const map = buildMapTiles({ calc: calculateDxyzNav(), shares: SHARES, price: 25 });
  const names = new Set(map.named.map((t) => t.name));
  for (const name of Object.keys(CHART_META)) assert.ok(names.has(name), name);
});

// destiny.xyz "Top 10 holdings" as of Sept 30, 2026. Same names and order; the
// one-decimal weights match except Anthropic (20.964% → site shows 20.9) and
// SpaceX (8.37% across four lines → site shows 8.3).
test("as-reported view matches destiny.xyz Sept 30 top 10", () => {
  const map = buildMapTiles({ calc: calculateDxyzNav({ includeSubsequent: false }), shares: SHARES, price: 0 });
  const destiny = [
    ["Anthropic", 21.0], ["OpenAI", 12.9], ["SpaceX", 8.4], ["OpenEvidence", 1.9], ["Shield AI", 1.7],
    ["General Intuition", 1.4], ["Databricks", 1.3], ["Erebor", 1.1], ["Tenstorrent", 1.0], ["Revolut", 0.9],
  ];
  assert.deepEqual(map.named.slice(0, 10).map((t) => [t.name, Math.round(t.pctOfNav * 10) / 10]), destiny);
  const all = [...map.named, ...map.extra].reduce((s, t) => s + t.pctOfNav, 0);
  assert.ok(Math.abs(all - 100) < 1e-9);
});
