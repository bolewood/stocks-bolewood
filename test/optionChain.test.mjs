import test from "node:test";
import assert from "node:assert/strict";
import {
  bsPrice,
  bsDelta,
  impliedVol,
  normCdf,
  parseLastTrade,
  parseOsi,
  parseNasdaqChain,
  buildChainSummary,
  enrichContract,
  antExposureCost,
  yearsToExpiry,
  nasdaqChainUrl,
  remainingOffsets,
  mergeNasdaqPages,
} from "../lib/optionChain.mjs";
import { constantMaturityIv, mergeHistory, ivHistoryStats, snapshotFromChains, cmIvSeries } from "../lib/optionSnapshots.mjs";

test("normCdf and put-call parity", () => {
  assert.ok(Math.abs(normCdf(0) - 0.5) < 1e-7);
  assert.ok(Math.abs(normCdf(1.96) - 0.975) < 1e-4);
  const [S, K, T, r, s] = [100, 95, 0.5, 0.04, 0.6];
  const c = bsPrice("C", S, K, T, r, s);
  const p = bsPrice("P", S, K, T, r, s);
  assert.ok(Math.abs(c - p - (S - K * Math.exp(-r * T))) < 1e-6);
  assert.ok(Math.abs(bsDelta("C", S, K, T, r, s) - bsDelta("P", S, K, T, r, s) - 1) < 1e-12);
});

test("impliedVol round-trips σ and returns null below the no-arbitrage floor", () => {
  for (const [type, S, K, T, s] of [["C", 25.95, 26, 16 / 365, 0.45], ["P", 16.27, 17.5, 2.1, 0.7], ["C", 110, 82.5, 37 / 365, 1.1], ["P", 137.5, 137, 2 / 365, 0.4]]) {
    const px = bsPrice(type, S, K, T, 0.0378, s);
    assert.ok(Math.abs(impliedVol(type, px, S, K, T, 0.0378) - s) < 1e-5, `${type} ${K}`);
  }
  // Deep ITM call priced under intrinsic: no IV.
  assert.equal(impliedVol("C", 10, 100, 85, 0.1), null);
  assert.equal(impliedVol("C", null, 100, 100, 0.1), null);
  assert.equal(impliedVol("C", 5, 100, 100, 0), null);
  assert.equal(impliedVol("C", 99.9, 100, 100, 0.1), null); // needs σ > IV_MAX
});

const PAYLOAD = {
  data: {
    totalRecord: 3,
    lastTrade: "LAST TRADE: $25.95 (AS OF DEC 2, 2026)",
    table: {
      rows: [
        { expirygroup: "December 18, 2026", strike: null },
        { expirygroup: "", expiryDate: "Dec 18", strike: "26.00", c_Bid: "0.90", c_Ask: "1.25", c_Last: "1.00", c_Volume: "--", c_Openinterest: "8,253", p_Bid: "--", p_Ask: "--", p_Last: "1.10", p_Volume: "3", p_Openinterest: "118", drillDownURL: "/market-activity/stocks/dxyz/option-chain/call-put-options/dxyz--261218c00026000" },
        { expirygroup: "", expiryDate: "Mar 19", strike: "25.00", c_Bid: "3.40", c_Ask: "4.00", c_Last: "3.70", c_Volume: "12", c_Openinterest: "380", p_Bid: "2.20", p_Ask: "2.95", p_Last: "2.50", p_Volume: "--", p_Openinterest: "1,219", drillDownURL: "/market-activity/stocks/dxyz/option-chain/call-put-options/dxyz--270319c00025000" },
      ],
    },
  },
};

test("parse Nasdaq chain: year from the OSI symbol, '--' as null, commas in OI", () => {
  assert.deepEqual(parseLastTrade(PAYLOAD.data.lastTrade), { price: 25.95, asOfDate: "2026-12-02", label: "LAST TRADE: $25.95 (AS OF DEC 2, 2026)" });
  assert.deepEqual(parseOsi("x/dxyz--270319c00025000"), { expiry: "2027-03-19", strike: 25 });
  const parsed = parseNasdaqChain(PAYLOAD, "DXYZ");
  assert.equal(parsed.contracts.length, 4);
  const put = parsed.contracts.find((c) => c.type === "P" && c.expiry === "2026-12-18");
  assert.equal(put.bid, null);
  assert.equal(put.openInterest, 118);
  assert.equal(parsed.contracts.find((c) => c.type === "C" && c.expiry === "2026-12-18").openInterest, 8253);
});

test("chain summary: mid IV inside the bid/ask IV band; last-trade fallback is labelled", () => {
  const now = Date.parse("2026-12-02T17:00:00Z");
  const s = buildChainSummary(parseNasdaqChain(PAYLOAD, "DXYZ"), now);
  const dec = s.expiries.find((e) => e.expiry === "2026-12-18");
  assert.equal(dec.atmStrike, 26);
  assert.equal(dec.call.ivBasis, "mid");
  assert.ok(dec.call.ivBid < dec.call.ivMid && dec.call.ivMid < dec.call.ivAsk);
  assert.equal(dec.put.ivBasis, "last");
  assert.equal(dec.atmIvBasis, "mixed");
  assert.equal(dec.dte, Math.round(yearsToExpiry("2026-12-18", now) * 365));
  const mar = s.expiries.find((e) => e.expiry === "2027-03-19");
  assert.equal(mar.atmIvBasis, "mid");
  assert.equal(mar.callOi, 380);
});

test("antExposureCost: premium per $1 of ANT delta-notional", () => {
  const opt = enrichContract({ type: "C", expiry: "2027-03-19", strike: 25, bid: 3.4, ask: 4.0, last: 3.7, volume: 0, openInterest: 0 }, 25.95, Date.parse("2026-12-02T17:00:00Z"));
  const cost = antExposureCost({ option: opt, h: 0.0807, antPrice: 110 });
  const antShares = opt.delta * 100 * 0.0807;
  assert.ok(Math.abs(cost.antShares - antShares) < 1e-12);
  assert.ok(Math.abs(cost.perDollarMid - (3.7 * 100) / (antShares * 110)) < 1e-12);
  assert.ok(cost.perDollarAsk > cost.perDollarMid);
  assert.equal(antExposureCost({ option: opt, h: 0, antPrice: 110 }), null);
});

test("constant-maturity IV interpolates total variance and never extrapolates", () => {
  const ex = [{ dte: 16, atmIv: 0.5 }, { dte: 44, atmIv: 0.6 }];
  const v = constantMaturityIv(ex, 30);
  const expect = Math.sqrt((0.25 * 16 + ((0.36 * 44 - 0.25 * 16) * 14) / 28) / 30);
  assert.ok(Math.abs(v - expect) < 1e-12);
  assert.equal(constantMaturityIv([{ dte: 44, atmIv: 0.6 }], 30), null);
  assert.equal(constantMaturityIv([{ dte: 30, atmIv: 0.7 }], 30), 0.7);
});

test("snapshot history: derived fields only, one entry per date, stats exclude today", () => {
  const chains = { DXYZ: { underlying: { price: 26, asOfDate: "2026-12-02" }, expiries: [{ expiry: "2026-12-18", dte: 16, atmIv: 0.5, atmIvBid: 0.4, atmIvAsk: 0.6, atmIvBasis: "mid", skew25: 0.02, callOi: 1, putOi: 2, volume: 3, call: { bid: 1 } }], nearMoney: [{ bid: 1 }] } };
  const snap = snapshotFromChains(chains, { date: "2026-12-02", takenAt: "t" });
  assert.equal(JSON.stringify(snap).includes('"bid"'), false);
  let h = mergeHistory([], snap);
  h = mergeHistory(h, { ...snap, takenAt: "t2" });
  assert.equal(h.length, 1);
  assert.equal(h[0].takenAt, "t2");
  // A same-day re-run that missed DXYZ keeps the earlier DXYZ data.
  h = mergeHistory(h, { date: "2026-12-02", takenAt: "t3", tickers: { ANT: { spot: 1, expiries: [] } } });
  assert.deepEqual(Object.keys(h[0].tickers).sort(), ["ANT", "DXYZ"]);
  assert.equal(h[0].takenAt, "t3");
  // A later last-trade-based capture does not overwrite an earlier mid-based one…
  const lastOnly = { spot: 27, expiries: [{ expiry: "2026-12-18", dte: 16, atmIv: 0.9, atmIvBasis: "last" }] };
  h = mergeHistory(h, { date: "2026-12-02", takenAt: "t4", tickers: { DXYZ: lastOnly } });
  assert.equal(h[0].tickers.DXYZ.spot, 26);
  // …but an equally good later capture does.
  const midToo = { spot: 28, expiries: [{ expiry: "2026-12-18", dte: 16, atmIv: 0.5, atmIvBasis: "mid" }] };
  h = mergeHistory(h, { date: "2026-12-02", takenAt: "t5", tickers: { DXYZ: midToo } });
  assert.equal(h[0].tickers.DXYZ.spot, 28);
  const mk = (date, iv) => ({ date, tickers: { DXYZ: { expiries: [{ dte: 30, atmIv: iv }] } } });
  const hist = [mk("2026-12-01", 0.4), mk("2026-12-02", 0.5), mk("2026-12-03", 0.6), mk("2026-12-04", 0.9)];
  const series = cmIvSeries(hist);
  assert.deepEqual(series[0], { date: "2026-12-01", iv: { DXYZ: 0.4 } });
  const st = ivHistoryStats(series, "DXYZ", 0.9, { today: "2026-12-04" });
  assert.equal(st.n, 3);
  assert.equal(st.percentile, 1);
  assert.ok(st.z > 0);
});

test("Nasdaq paging: 500-row pages by offset, merged and de-duplicated", () => {
  assert.match(nasdaqChainUrl("ANT"), /limit=3000&fromdate/);
  assert.match(nasdaqChainUrl("ANT", { offset: 1000, limit: 500 }), /limit=500&offset=1000&/);
  assert.deepEqual(remainingOffsets(1225, 1225), []); // full chain in one response
  assert.deepEqual(remainingOffsets(1225, 500), [500, 1000]); // capped first page
  assert.deepEqual(remainingOffsets(1225, 0), []);
  assert.equal(remainingOffsets(100_000, 500).length, 11); // capped at 12 pages
  const row = PAYLOAD.data.table.rows[2];
  const page2 = { data: { totalRecord: 4, table: { rows: [row, { ...row, drillDownURL: row.drillDownURL.replace("270319c00025000", "270319c00030000"), strike: "30.00" }] } } };
  const merged = mergeNasdaqPages([PAYLOAD, page2]);
  assert.equal(merged.data.lastTrade, PAYLOAD.data.lastTrade);
  const parsed = parseNasdaqChain(merged, "DXYZ");
  // 2 rows on page 1 + 1 new on page 2 (the repeated Mar 25 row is dropped) = 3 rows × call/put
  assert.equal(parsed.contracts.length, 6);
});

test("fetchChainSummary retries Nasdaq's transient empty answer, then pages a capped response", async () => {
  const { fetchChainSummary } = await import("../lib/optionChainFetch.mjs");
  const empty = { data: { totalRecord: 0, lastTrade: null, table: { rows: null } }, message: "Options are not available for this symbol" };
  const rows = PAYLOAD.data.table.rows;
  // First good answer holds 2 of 3 rows (as if capped); the offset page holds the rest.
  const page1 = { data: { ...PAYLOAD.data, totalRecord: 3, table: { rows: rows.slice(0, 2) } } };
  const page2 = { data: { ...PAYLOAD.data, totalRecord: 3, table: { rows: rows.slice(2) } } };
  const urls = [];
  const replies = [empty, page1, page2];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return { ok: true, json: async () => replies.shift() };
  };
  try {
    const s = await fetchChainSummary("DXYZ", Date.parse("2026-12-02T17:00:00Z"), { attempts: 2, backoffMs: [1] });
    assert.equal(urls.length, 3);
    assert.match(urls[2], /offset=2&/);
    assert.deepEqual(s.expiries.map((e) => e.expiry), ["2026-12-18", "2027-03-19"]);
    replies.push(empty, empty);
    await assert.rejects(fetchChainSummary("DXYZ", Date.now(), { attempts: 2, backoffMs: [1] }), /not available.*after 2 tries/);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("parity-implied spot removes the stock/option timestamp skew", async () => {
  const { parityImpliedSpot } = await import("../lib/optionChain.mjs");
  const [Strue, T, r, s] = [119.22, 43 / 365, 0.0378, 0.785];
  const mk = (type, K, w = 0.2) => {
    const px = bsPrice(type, Strue, K, T, r, s);
    return { type, strike: K, bid: px - w / 2, ask: px + w / 2 };
  };
  const chain = [115, 120, 125].flatMap((K) => [mk("C", K), mk("P", K)]);
  const implied = parityImpliedSpot(chain, 118.39, T, r);
  assert.ok(Math.abs(implied - Strue) < 1e-6);
  // With the implied spot, call and put at a strike back out the same σ.
  const c = chain.find((x) => x.type === "C" && x.strike === 120);
  const p = chain.find((x) => x.type === "P" && x.strike === 120);
  const ivc = impliedVol("C", (c.bid + c.ask) / 2, implied, 120, T, r);
  const ivp = impliedVol("P", (p.bid + p.ask) / 2, implied, 120, T, r);
  assert.ok(Math.abs(ivc - s) < 1e-5 && Math.abs(ivp - s) < 1e-5);
  // Wide markets (DXYZ/VCX-style) don't drive the forward.
  const wide = [25].flatMap((K) => [mk("C", K, 2), mk("P", K, 2)]).map((x) => ({ ...x, strike: 25 }));
  assert.equal(parityImpliedSpot(wide, 26, 0.3, r), null);
  // A bad print more than 5% away is ignored.
  assert.equal(parityImpliedSpot(chain, 100, T, r), null);
});
