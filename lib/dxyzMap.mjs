// Portfolio map tiles for /dxyz, built from the same ledger as the NAV
// calculator (calculateDxyzNav) plus the ATM bridge's pro forma net assets.
// Tiles sum to net assets; the per-$100 view divides by the same shares and
// DXYZ price as the bottom bar, so the per-$100 total = NAV ÷ price × 100.
import { MONEY_MARKET } from "./dxyzHoldings.mjs";
import { OTHER_CASH_NAME } from "./dxyzNav.mjs";

export const CASH_TILE = "Cash & other net assets";
export const LONG_TAIL_TILE = "Long-tail privates";
const LONG_TAIL_ROW = "Long Tail Private Holdings";

// Ledger row name → tile name (rows not listed keep their own name).
const GROUP = {
  "OpenAI — October 13 Series D": "OpenAI",
  "OpenAI PPUs": "OpenAI",
  "Erebor Bank": "Erebor",
  // N-PORT: Hexagon Master LLC – Series 1 (Ferox Games B.V. Series F
  // preferred). Ferox Games B.V. (fka Get Wrecked B.V.) is General Intuition's
  // earlier Dutch entity (PitchBook); destiny.xyz lists it as General Intuition.
  "Ferox Games": "General Intuition",
};


function tileName(row) {
  if (GROUP[row.name]) return GROUP[row.name];
  if (row.inputName) return row.inputName;
  // Post-9/30 deals are "Company — Vehicle"; show the company.
  return row.subsequent ? row.name.split(" — ")[0] : row.name;
}

export function buildMapTiles({ calc, netAssets = calc.totalNAV, shares, price }) {
  if (!(shares > 0)) throw new Error("shares must be positive");
  const byName = new Map();
  let cash = 0;
  let longTail = 0;
  for (const row of [...calc.shareRows, ...calc.dollarRows, ...calc.otherRows]) {
    if (row.name === MONEY_MARKET.name || row.name === OTHER_CASH_NAME) { cash += row.positionValue; continue; }
    if (row.name === LONG_TAIL_ROW) { longTail += row.positionValue; continue; }
    const name = tileName(row);
    const t = byName.get(name) ?? { name, value: 0, subsequent: false };
    t.value += row.positionValue;
    t.subsequent ||= Boolean(row.subsequent);
    byName.set(name, t);
  }
  // Modeled ATM proceeds, fees and money-market interest since 9/30 are cash.
  const bridgeAdjustment = netAssets - calc.totalNAV;
  cash += bridgeAdjustment;
  const named = [...byName.values()].sort((a, b) => b.value - a.value);
  const extra = [
    { name: CASH_TILE, value: cash, cash: true },
    { name: LONG_TAIL_TILE, value: longTail, cash: true },
  ];
  const perHundredFactor = price > 0 ? 100 / (shares * price) : null;
  const withPerHundred = (t) => ({
    ...t,
    pctOfNav: (t.value / netAssets) * 100,
    perHundred: perHundredFactor == null ? null : t.value * perHundredFactor,
  });
  const nav = netAssets / shares;
  return {
    named: named.map(withPerHundred),
    extra: extra.map(withPerHundred),
    netAssets,
    namedTotal: named.reduce((s, t) => s + t.value, 0),
    bridgeAdjustment,
    nav,
    price,
    perHundredTotal: perHundredFactor == null ? null : netAssets * perHundredFactor,
  };
}
