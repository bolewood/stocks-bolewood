"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CAPITALIZATION,
  DEFAULT_ANTH_FD_SHARES,
  DEFAULT_OAI_FD_SHARES,
  DEFAULT_DXYZ_OAI_ENTRY_PRICE,
  DEFAULT_ANTH_VAL,
  DEFAULT_ANTH_PRICE,
  DEFAULT_ANTH_SHARE_BASIS,
  ANTH_PRICE_PRESETS,
  ANTH_PRICE_BOUNDS,
  ANTH_SHARE_BASIS_KEYS,
  DEFAULT_DILUTION,
  DEFAULT_OAI_VAL,
  FALLBACK_PRICES,
  LAST_PRIMARY_ROUNDS,
  LOG_SLIDER_STEPS,
  SLIDER_BOUNDS,
  SLIDER_T_MAX,
  SLIDER_T_MIN,
  WRAPPERS,
  WRAPPER_TICKERS,
  billionsFromLogPos,
  billionsToVal,
  claimPct,
  fmtLastRoundMultiple,
  fmtSliderTrillions,
  lastRoundTickPct,
  logPosFromBillions,
  parseScenarioSearch,
  serializeScenarioSearch,
  stalenessLevel,
  trillionsToBillions,
  valToBillions,
} from "../lib/aiWrappers.mjs";
import {
  DENOM_KIND,
  basisMeta,
  fmtExposurePct,
  fmtUsdPrecise,
  weakestEvidence,
} from "../lib/aiExposure.mjs";
import {
  BASIS_ESTIMATED,
  BASIS_FILED,
  DEPLOY_CASH,
  DEPLOY_PRORATA,
  DEPLOY_RANGE,
  dxyzBridgeFromRows,
  fundRowMetrics,
  resolveFund,
} from "../lib/aiFundBasis.mjs";
import { completedTradingRows } from "../lib/dxyzAtm.mjs";
import {
  disclosureAgeLabel,
  disclosureSentence,
  isHeldTicker,
} from "../lib/disclosure.mjs";
import {
  formatQuoteEt,
  chipQuoteAsOf,
  pagePriceState,
  priceChipLabel,
  priceChipTitle,
} from "../lib/priceState.mjs";
import { startJsonPoll } from "../lib/pollLivePrices.mjs";
import { META, MARKS, RAW_AI_WRAPPERS } from '../lib/loadAiData.mjs';
import { createScenarioExport } from '../reference/engine.mjs';
import { ANTH_SPLIT_FACTOR, resolveAnthScenario, unitPrice } from '../reference/unitExposure.mjs';
import { basisLabel, SHARE_BASES, RANGE, IPO_PRICE } from '../lib/shareBasis.mjs';
import referenceInputs from '../reference/fixtures.json';
import estimatedInputs from '../reference/estimated-fixtures.json';
import s1ReferenceInputs from '../reference/s1-fixtures.json';
import s1EstimatedInputs from '../reference/s1-estimated-fixtures.json';
import disclosure from "../data/disclosure.json";
import historySnapshot from "../app/api/dxyz-history/snapshot.json";

const fmt$ = (n) =>
  n >= 1e12
    ? `$${(n / 1e12).toFixed(2)}T`
    : n >= 1e9
      ? `$${(n / 1e9).toFixed(2)}B`
      : n >= 1e6
        ? `$${(n / 1e6).toFixed(1)}M`
        : n >= 1e3
          ? `$${(n / 1e3).toFixed(1)}K`
          : `$${n.toFixed(0)}`;

const fmtPer100 = (n) =>
  n <= 0
    ? "—"
    : `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtPer100Cell = (lo, hi, ranged) => {
  if (ranged && hi > lo + 0.005) return `${fmtPer100(lo)}–${fmtPer100(hi)}`;
  return fmtPer100(lo);
};

const fmtPrem = (n) => {
  if (n == null || !Number.isFinite(n)) return "—";
  const pct = n * 100;
  const sign = pct > 0.05 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
};

const fmtPct = (n) => {
  if (!(n > 0)) return "—";
  const pct = n * 100;
  if (pct >= 1) return `${pct.toFixed(1)}%`;
  if (pct >= 0.01) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(3)}%`;
};

const fmtShares = (n) =>
  n >= 1e9
    ? `${(n / 1e9).toFixed(2)}B`
    : n >= 1e6
      ? `${(n / 1e6).toFixed(2)}M`
      : n.toLocaleString("en-US");

const CONF_COLOR = {
  high: "#15803d",
  medium: "#b45309",
  low: "#b91c1c",
};

const STALE_COLOR = {
  amber: "#b45309",
  red: "#b91c1c",
};

const COLUMNS = [
  { key: "ticker", label: "Ticker", sort: "ticker" },
  { key: "basis", label: "Basis", sort: "basis" },
  { key: "wrapperValue", label: "Wrapper value", sort: "wrapperValue" },
  { key: "anthPer100", label: "Anth. / $100", sort: "anthPer100" },
  { key: "oaiPer100", label: "OAI / $100", sort: "oaiPer100" },
  { key: "combinedPer100", label: "Combined / $100", sort: "combinedPer100" },
  { key: "evidence", label: "Evidence", sort: "evidence" },
  { key: "asOf", label: "As of", sort: "asOf" },
];

const GRID = "1.5fr 1.35fr 1.05fr 1fr 1fr 1.15fr 0.9fr 1.1fr";

export default function AIPerDollarFinder() {
  const [anthB, setAnthB] = useState(valToBillions(DEFAULT_ANTH_VAL));
  const [oaiB, setOaiB] = useState(valToBillions(DEFAULT_OAI_VAL));
  const [dilutionPct, setDilutionPct] = useState(DEFAULT_DILUTION * 100);
  const [anthFdShares, setAnthFdShares] = useState(DEFAULT_ANTH_FD_SHARES);
  // Price-first: ANT $/share. null = a legacy valuation-first link (anth + anthFd).
  const [anthPrice, setAnthPrice] = useState(DEFAULT_ANTH_PRICE);
  const [anthShareBasis, setAnthShareBasis] = useState(DEFAULT_ANTH_SHARE_BASIS);
  const [oaiFdShares, setOaiFdShares] = useState(DEFAULT_OAI_FD_SHARES);
  const [dxyzOaiEntryPrice, setDxyzOaiEntryPrice] = useState(DEFAULT_DXYZ_OAI_ENTRY_PRICE);
  const [frozenInputs, setFrozenInputs] = useState(null);
  const [frozenRefMode, setFrozenRefMode] = useState(null);
  const [exportStatus, setExportStatus] = useState('');
  const [prices, setPrices] = useState(FALLBACK_PRICES);
  const [sortKey, setSortKey] = useState("combinedPer100");
  const [sortDir, setSortDir] = useState("desc");
  const [minCombined, setMinCombined] = useState(0);
  const [hideThin, setHideThin] = useState(false);
  const [copied, setCopied] = useState(false);
  const [basis, setBasis] = useState(BASIS_ESTIMATED);
  const [deploy, setDeploy] = useState(DEPLOY_RANGE);
  const [historyRows, setHistoryRows] = useState(historySnapshot.rows);
  const [expanded, setExpanded] = useState({});
  const [quotes, setQuotes] = useState({});
  const [priceFeed, setPriceFeed] = useState({
    source: "unavailable",
    fetchedAt: null,
    cacheWrittenAt: null,
  });
  const [priceLoaded, setPriceLoaded] = useState(false);
  const skipNextWrite = useRef(true);

  const anthScenario = resolveAnthScenario({ anthVal: billionsToVal(anthB), anthFdShares, anthPrice, anthShareBasis });
  // Resolved valuation: price × selected basis in price-first mode, the
  // legacy slider value otherwise. Display only; legs value units × price.
  const anthVal = anthScenario.anthVal;
  const anthAntPrice = anthScenario.priceMode ? anthPrice : anthVal / anthFdShares / ANTH_SPLIT_FACTOR;
  const oaiVal = billionsToVal(oaiB);
  const dilution = dilutionPct / 100;
  const anthMultiple = fmtLastRoundMultiple(
    anthVal,
    LAST_PRIMARY_ROUNDS.anthropic.postMoney
  );
  const oaiMultiple = fmtLastRoundMultiple(
    oaiVal,
    LAST_PRIMARY_ROUNDS.openai.postMoney
  );
  const anthTickPct = lastRoundTickPct(LAST_PRIMARY_ROUNDS.anthropic.postMoney);
  const oaiTickPct = lastRoundTickPct(LAST_PRIMARY_ROUNDS.openai.postMoney);

  useEffect(() => {
    if (!window.location.search) return;
    const params = new URLSearchParams(window.location.search);
    const refMode = params.get('reference');
    if (refMode === 'filed' || refMode === 'estimated' || refMode === 's1') {
      const useEst = refMode === 'estimated' || (refMode === 's1' && params.get('holdings') === 'estimated');
      const frozen = refMode === 's1' ? (useEst ? s1EstimatedInputs : s1ReferenceInputs) : (useEst ? estimatedInputs : referenceInputs);
      // One-time hydration from the external URL after the server render.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFrozenInputs(frozen);
      setFrozenRefMode(refMode);
      setPrices(frozen.prices);
      if (frozen.anthPrice > 0) { setAnthPrice(frozen.anthPrice); setAnthShareBasis(frozen.anthShareBasis || DEFAULT_ANTH_SHARE_BASIS); }
      else { setAnthPrice(null); setAnthB(frozen.anthVal / 1e9); }
      setOaiB(frozen.oaiVal / 1e9);
      setDilutionPct(frozen.dilution * 100); setBasis(frozen.holdingsBasis); setDeploy(frozen.deploy);
      if (frozen.anthFdShares) setAnthFdShares(frozen.anthFdShares);
      setOaiFdShares(frozen.oaiFdShares); setDxyzOaiEntryPrice(frozen.dxyzOaiEntryPrice);
      setPriceLoaded(true);
      return;
    }
    const parsed = parseScenarioSearch(window.location.search);
    setAnthFdShares(parsed.anthFdShares);
    setOaiFdShares(parsed.oaiFdShares);
    setDxyzOaiEntryPrice(parsed.dxyzOaiEntryPrice);
    setAnthB(parsed.anthB);
    setAnthPrice(parsed.anthPrice);
    setAnthShareBasis(parsed.anthShareBasis);
    setOaiB(parsed.oaiB);
    setDilutionPct(parsed.dilutionPct);
    setSortKey(parsed.sortKey);
    setBasis(parsed.basis === "filed" ? BASIS_FILED : BASIS_ESTIMATED);
    setDeploy(
      parsed.deploy === "cash"
        ? DEPLOY_CASH
        : parsed.deploy === "prorata"
          ? DEPLOY_PRORATA
          : DEPLOY_RANGE
    );
  }, []);

  useEffect(() => {
    if (skipNextWrite.current) {
      skipNextWrite.current = false;
      return;
    }
    if (frozenInputs) return;
    const timer = setTimeout(() => {
      const qs = serializeScenarioSearch({
        anthB,
        oaiB,
        dilutionPct,
        sortKey, anthFdShares, oaiFdShares, dxyzOaiEntryPrice,
        anthPrice, anthShareBasis,
        basis,
        deploy,
      });
      const next = `${window.location.pathname}?${qs}`;
      const cur = `${window.location.pathname}${window.location.search}`;
      if (cur !== next) history.replaceState(null, "", next);
    }, 300);
    return () => clearTimeout(timer);
  }, [anthB, oaiB, dilutionPct, sortKey, basis, deploy, anthFdShares, oaiFdShares, dxyzOaiEntryPrice, anthPrice, anthShareBasis, frozenInputs]);

  useEffect(() => {
    const refMode = new URLSearchParams(window.location.search).get("reference");
    if (refMode === 'filed' || refMode === 'estimated' || refMode === 's1') return;
    return startJsonPoll("/api/ai-prices", {
      onData: (data) => {
        if (data.prices) setPrices({ ...FALLBACK_PRICES, ...data.prices });
        if (data.quotes) setQuotes(data.quotes);
        setPriceFeed({
          source: data.source || "unavailable",
          fetchedAt: data.fetchedAt || null,
          cacheWrittenAt: data.cacheWrittenAt || null,
        });
        setPriceLoaded(true);
      },
      onError: () => {
        setPriceLoaded(true);
        setPriceFeed((prev) =>
          prev.fetchedAt
            ? prev
            : {
                source: "unavailable",
                fetchedAt: null,
                cacheWrittenAt: null,
              }
        );
      },
    });
  }, []);

  useEffect(() => {
    const refMode = new URLSearchParams(window.location.search).get("reference");
    if (refMode === 'filed' || refMode === 'estimated' || refMode === 's1') return;
    const nyParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/New_York",
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).formatToParts(new Date());
    const nyGet = (type) => nyParts.find((p) => p.type === type)?.value;
    // Filter the server snapshot using the client's trading-session clock.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHistoryRows(
      completedTradingRows(
        historySnapshot.rows,
        `${nyGet("year")}-${nyGet("month")}-${nyGet("day")}`,
        parseInt(nyGet("hour"), 10) * 60 + parseInt(nyGet("minute"), 10)
      )
    );
    fetch("/api/dxyz-history", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.rows) && data.rows.length > 0) {
          setHistoryRows(data.rows);
        }
      })
      .catch(() => {});
  }, []);

  const copyScenarioLink = async () => {
    const qs = serializeScenarioSearch({
      anthB,
      oaiB,
      dilutionPct,
      sortKey, anthFdShares, oaiFdShares, dxyzOaiEntryPrice,
      anthPrice, anthShareBasis,
      basis,
      deploy,
    });
    const url = `${window.location.origin}${window.location.pathname}?${qs}`;
    history.replaceState(null, "", `${window.location.pathname}?${qs}`);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const dxyzBridge = useMemo(
    () => frozenInputs?.dxyzBridge || dxyzBridgeFromRows(frozenInputs ? [] : historyRows, { mode: basis }),
    [historyRows, basis, frozenInputs]
  );

  const rows = useMemo(() => {
    return WRAPPERS.map((w) => {
      const price = prices[w.yahooSymbol] ?? FALLBACK_PRICES[w.yahooSymbol];
      const resolved = resolveFund(w, {
        basis,
        deploy,
        dxyzBridge,
      });
      const metrics = fundRowMetrics(w, price, {
        anthVal: billionsToVal(anthB),
        oaiVal,
        dilution, anthFdShares, oaiFdShares, dxyzOaiEntryPrice,
        anthPrice, anthShareBasis,
        resolved,
      });
      return { wrapper: w, ...metrics };
    });
  }, [prices, anthB, oaiVal, dilution, basis, deploy, dxyzBridge, anthFdShares, oaiFdShares, dxyzOaiEntryPrice, anthPrice, anthShareBasis]);

  const exportScenario = async (copy = false) => {
    try {
      const inputs = { asOf: new Date().toISOString().slice(0,10), priceAsOf: frozenInputs?.priceAsOf || priceFeed.fetchedAt, prices, ...(anthScenario.priceMode ? { anthPrice, anthShareBasis } : { anthVal, anthFdShares }), oaiVal, dilution, oaiFdShares, dxyzOaiEntryPrice, holdingsBasis: basis, deploy, dxyzBridge, historyRows: frozenInputs?.historyRows || historyRows };
      const snapshot = createScenarioExport({ meta: META, marks: MARKS, wrappers: RAW_AI_WRAPPERS, capitalization: CAPITALIZATION }, inputs, { exportedAt: new Date().toISOString(), priceFeed, quotes, frozen: !!frozenInputs });
      const json = JSON.stringify(snapshot, null, 2) + '\n';
      if (copy) {
        await navigator.clipboard.writeText(json);
        setExportStatus('Frozen scenario JSON copied.');
        return;
      }
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = 'ai-scenario.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportStatus('Scenario exported with frozen prices, holdings, assumptions and ATM bridge.');
    } catch (error) { setExportStatus(`Export failed: ${error.message}`); }
  };

  const sorted = useMemo(() => {
    const filtered = hideThin
      ? rows.filter((r) => r.combinedPer100 >= minCombined)
      : rows;
    const dir = sortDir === "asc" ? 1 : -1;
    const confRank = { high: 3, medium: 2, low: 1 };
    return [...filtered].sort((a, b) => {
      let av;
      let bv;
      if (sortKey === "ticker" || sortKey === "basis" || sortKey === "evidence") {
        av = a.wrapper.ticker;
        bv = b.wrapper.ticker;
        if (sortKey === "evidence") {
          av = weakestEvidence(a.wrapper) || "";
          bv = weakestEvidence(b.wrapper) || "";
        }
        return String(av).localeCompare(String(bv)) * dir;
      }
      if (sortKey === "security") {
        av = a.wrapper.security?.label || "";
        bv = b.wrapper.security?.label || "";
        return av.localeCompare(bv) * dir;
      }
      if (sortKey === "confidence") {
        av = confRank[a.confidence] || 0;
        bv = confRank[b.confidence] || 0;
        return (av - bv) * dir;
      }
      if (sortKey === "wrapperValue") {
        av = a.wrapperValue ?? a.marketCap ?? 0;
        bv = b.wrapperValue ?? b.marketCap ?? 0;
        return (av - bv) * dir;
      }
      if (sortKey === "asOf") {
        av = a.sharesAsOf || "";
        bv = b.sharesAsOf || "";
        return av.localeCompare(bv) * dir;
      }
      av = a[sortKey] ?? 0;
      bv = b[sortKey] ?? 0;
      return (av - bv) * dir;
    });
  }, [rows, sortKey, sortDir, hideThin, minCombined]);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir(key === "ticker" || key === "type" || key === "security" ? "asc" : "desc");
    }
  };

  const quoteState = pagePriceState(quotes, WRAPPER_TICKERS);
  const quoteAsOf = chipQuoteAsOf(quoteState, quotes, WRAPPER_TICKERS);
  const chipLabel = priceChipLabel(quoteState, quoteAsOf);
  const chipTitle = [
    priceChipTitle(quoteState, quoteAsOf),
    priceFeed.fetchedAt
      ? `fetched ${formatQuoteEt(priceFeed.fetchedAt)}`
      : null,
    priceFeed.cacheWrittenAt
      ? `cached ${formatQuoteEt(priceFeed.cacheWrittenAt)}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <main style={styles.main} className="vcx-container">
      <div style={styles.eyebrow} className="vcx-eyebrow">
        BOLEWOOD GROUP · LOOK-THROUGH
      </div>
      <h1 style={styles.title} className="vcx-title">
        Pre-IPO Anthropic and OpenAI per $100
      </h1>
      <p style={styles.subtitle} className="vcx-subtitle">
        Estimated Anthropic and OpenAI exposure per $100 of wrapper value.
        Market value for listed securities; total net assets for unlisted
        funds. Live prices; curated denominator inputs. Not per share.
      </p>
      <p style={styles.disclosure}>
        {disclosureSentence(disclosure)}
        {disclosureAgeLabel(disclosure.asOf) ? (
          <span style={styles.disclosureAge}>
            {" "}
            ({disclosureAgeLabel(disclosure.asOf)})
          </span>
        ) : null}
      </p>

      <div style={styles.badgeRow}>
        {frozenInputs ? <span style={styles.badgeMuted}>FROZEN PRICES</span> : priceLoaded ? (
          <span
            style={{
              ...styles.badge,
              ...(quoteState === "live"
                ? styles.badgeLive
                : quoteState === "close"
                  ? styles.badgeClose
                  : quoteState === "stale"
                    ? styles.badgeStale
                    : quoteState === "unavailable"
                      ? styles.badgeUnavailable
                      : null),
            }}
            title={chipTitle}
          >
            {chipLabel}
          </span>
        ) : (
          <span style={styles.badgeMuted}>PRICES…</span>
        )}
        <span style={styles.badgeMuted}>SEE AS-OF · EXPAND A ROW</span>
      </div>

      {frozenInputs ? (
        <p style={styles.estBanner}>
          Frozen reference view (?reference={frozenRefMode || "filed"}): {frozenRefMode === 's1'
            ? 'dataset s1 — Form S-1 (Oct 26, 2026), June 30, 2026 FD 1,778,366,016 pre-split (S-1 p. 13), legacy $965B valuation input'
            : `dataset 424b4 — final prospectus (Nov 19, 2026), ANT $${frozenInputs.anthPrice?.toFixed(2)} ${basisLabel(frozenInputs.anthShareBasis || 'fullyDiluted', frozenInputs.anthPrice || 74)}`}; frozen prices ({frozenInputs.priceAsOf}). ?reference=filed and ?reference=s1 pin Filed Holdings (?reference=s1&amp;holdings=estimated for Estimated); ?reference=estimated pins Estimated Holdings. Sliders remain interactive. Reload to reset.
        </p>
      ) : null}
      <div style={styles.sliderToolbar}>
        <p style={styles.anchorNote}>
          Anthropic IPO priced at ${IPO_PRICE.toFixed(2)} per ANT share on Nov 18 (424B4), above the $70.00–$78.00 range (S-1/A No. 2 cover). Last primary: Anthropic Series H $965B ($589.01 per pre-split unit / $58.90 per ANT share, S-1 p. F-47; 2026-05-28) / OpenAI $852B
          (2026-03-31), verified {LAST_PRIMARY_ROUNDS.asOf}. The OpenAI slider is log-scaled $0.5T–$5.0T.
        </p>
        <button
          type="button"
          onClick={copyScenarioLink}
          style={styles.copyBtn}
        >
          {copied ? "Copied" : "Copy assumptions link"}
        </button>
      </div>

      <button type="button" onClick={() => exportScenario()} style={styles.copyBtn}>Export frozen scenario JSON</button>
      <button type="button" onClick={() => exportScenario(true)} style={styles.copyBtn}>Copy scenario JSON</button>
      <p style={styles.caption} role="status">{exportStatus || 'Links share assumptions; exported JSON also freezes prices and the ATM bridge for offline reproduction.'}</p>
      <div style={styles.controls} className="vcx-controls ai-controls">
        {anthScenario.priceMode ? (
          <AnthPriceControl
            price={anthPrice}
            onPrice={setAnthPrice}
            shareBasis={anthShareBasis}
            onShareBasis={setAnthShareBasis}
            valuation={anthVal}
          />
        ) : (
          <div>
            <Slider
              label="Anthropic IPO valuation (legacy link)"
              unit="T"
              scale="log"
              min={SLIDER_BOUNDS.anth.min}
              max={SLIDER_BOUNDS.anth.max}
              value={anthB}
              onChange={setAnthB}
              hint={`${anthMultiple} last round · $${anthAntPrice.toFixed(2)} per ANT share on the s1 FD`}
              tickPct={anthTickPct}
              tickLabel={`Series H $965B (${fmtSliderTrillions(valToBillions(LAST_PRIMARY_ROUNDS.anthropic.postMoney))}T)`}
              onTick={() =>
                setAnthB(valToBillions(LAST_PRIMARY_ROUNDS.anthropic.postMoney))
              }
            />
            <p style={styles.caption}>
              Legacy link: valuation ${(anthVal / 1e9).toFixed(0)}B on {(anthFdShares / 1e6).toFixed(1)}M pre-split FD (dataset s1) = ${anthAntPrice.toFixed(2)} per ANT share. Numbers match the link as shared.{" "}
              <button type="button" style={styles.copyBtn} onClick={() => setAnthPrice(Math.round(anthAntPrice * 100) / 100)}>Switch to price-first</button>
            </p>
          </div>
        )}
        <Slider
          label="OpenAI IPO valuation"
          unit="T"
          scale="log"
          min={SLIDER_BOUNDS.oai.min}
          max={SLIDER_BOUNDS.oai.max}
          value={oaiB}
          onChange={setOaiB}
          hint={`${oaiMultiple} last round`}
          tickPct={oaiTickPct}
          tickLabel={`Mar 2026 primary $852B (${fmtSliderTrillions(valToBillions(LAST_PRIMARY_ROUNDS.openai.postMoney))}T)`}
          onTick={() =>
            setOaiB(valToBillions(LAST_PRIMARY_ROUNDS.openai.postMoney))
          }
        />
        <Slider
          label="IPO dilution (%)"
          min={SLIDER_BOUNDS.dil.min}
          max={SLIDER_BOUNDS.dil.max}
          step={SLIDER_BOUNDS.dil.step}
          value={dilutionPct}
          onChange={setDilutionPct}
        />
      </div>
      <p style={styles.caption}>
        Defaults use the $83 IPO price (424B4) for Anthropic and 1.0× the last primary round for OpenAI ($0.852T). Anthropic legs are valued per share: filed units × 10 × ANT price (DXYZ, SKM) or fair value ÷ round price × ANT price (AGIX, AMZN, ARKVX, VCX, ZM), so no fully diluted count enters them. The share basis only converts the price to $T, and values the GOOG ownership-percentage leg. Outstanding 13,219,642,276 after the upsized offering and placement (424B4 p. 20); fully diluted 18,137,587,875 at $83, treasury method (424B4 p. 26). Series H ($58.90) stays a preset. Assumes pro rata dilution of existing holders. Does
        not model participation rights, anti-dilution provisions, ownership
        caps, or security-specific conversion terms. Default 0% is gross
        look-through. Both valuations revalue every quantified holding in both holdings modes,
        including DXYZ and SKM. Unknown stakes and commitments remain unquantified.
      </p>

      <details style={styles.assumptions} open>
        <summary>Company share counts & acquisition assumptions</summary>
        <p style={styles.caption}>Anthropic is price-first: the scenario input is the ANT price per post-split share; wrapper filings are pre-split (10-for-1 split effective 2026-09-17, S-1 p. 22), so a pre-split unit is worth 10 × the ANT price. Fair-value and carrying-value Anthropic legs convert to share-equivalents at their measurement round’s price per pre-split share (S-1 p. F-47). The Anthropic FD control below applies only to legacy links (dataset s1, Form S-1 p. 13). OpenAI remains a pre-IPO FD calibration proxy, not a published cap table. IPO dilution is additional to these share counts.</p>
        <div style={styles.controls} className="vcx-controls ai-controls">
          {anthScenario.priceMode ? null : <AssumptionControl label="Anthropic FD shares (millions, pre-split; legacy s1)" value={anthFdShares / 1e6} onChange={n => setAnthFdShares(n * 1e6)} config={CAPITALIZATION.anthropic} unitScale={1e6} suffix="Shares" postSplitFactor={ANTH_SPLIT_FACTOR} />}
          <AssumptionControl label="OpenAI FD shares (millions)" value={oaiFdShares / 1e6} onChange={n => setOaiFdShares(n * 1e6)} config={CAPITALIZATION.openai} unitScale={1e6} suffix="Shares" />
          <AssumptionControl label="DXYZ Oct 13 OpenAI Series D entry price ($)" value={dxyzOaiEntryPrice} onChange={setDxyzOaiEntryPrice} config={CAPITALIZATION.dxyzOpenaiEntry} unitScale={1} suffix="Price" />
        </div>
        <p style={styles.caption}>
          Implied scenario prices: Anthropic ${unitPrice({ valuation: anthVal, fdShares: anthScenario.anthFdShares, dilution }).toFixed(2)} per pre-split unit · ${(unitPrice({ valuation: anthVal, fdShares: anthScenario.anthFdShares, dilution }) / ANTH_SPLIT_FACTOR).toFixed(2)} per ANT share after dilution (10-for-1 split, S-1 p. 22){anthScenario.priceMode ? ` · implied $${(anthVal / 1e12).toFixed(3)}T ${basisLabel(anthShareBasis, anthPrice)}` : ` · legacy $${(anthVal / 1e12).toFixed(3)}T on the s1 FD`}; OpenAI ${unitPrice({ valuation: oaiVal, fdShares: oaiFdShares, dilution }).toFixed(2)} / share. DXYZ’s October 13 Series D lot is included only in Estimated Holdings (the August lot is inside the September 30 filed units).
        </p>
        <button type="button" style={styles.copyBtn} onClick={() => { setAnthFdShares(DEFAULT_ANTH_FD_SHARES); setOaiFdShares(DEFAULT_OAI_FD_SHARES); setDxyzOaiEntryPrice(DEFAULT_DXYZ_OAI_ENTRY_PRICE); setAnthPrice(DEFAULT_ANTH_PRICE); setAnthShareBasis(DEFAULT_ANTH_SHARE_BASIS); }}>Reset assumptions to recommended</button>
      </details>

      <div style={styles.basisBlock}>
        <div style={styles.basisKicker}>Share counts, net assets & marks</div>
        <div style={styles.basisRow}>
          {[
            { key: BASIS_FILED, label: "Filed Holdings" },
            { key: BASIS_ESTIMATED, label: "Estimated Holdings" },
          ].map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className="preset-btn vcx-preset-btn"
              onClick={() => setBasis(key)}
              style={{
                ...styles.chip,
                ...(basis === key ? styles.chipActive : {}),
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {basis === BASIS_ESTIMATED ? (
        <div style={styles.estBanner}>
          Estimated Holdings adds DXYZ’s October 13 $25M cash-funded OpenAI Series D purchase (the August $150M lot is now inside the September 30 filing) and estimated ATM issuance, fees and money-market interest since September 30; ARKVX uses an inflow proxy and VCX rolls measurement marks. Both valuation sliders revalue these holdings. Strategic records retain their individual historical, pro forma or estimated basis.
        </div>
      ) : (
        <p style={styles.caption}>
          Filed Holdings uses filed fund quantities and denominators, revalued under your scenario. No post-9/30 DXYZ acquisition or post-filing ATM issuance (DXYZ is on its September 30, 2026 NPORT-P). Anthropic’s share bases are from S-1/A No. 2; OpenAI’s FD count remains an estimate; strategic rows retain the basis shown on each leg.
        </p>
      )}
      {basis === BASIS_ESTIMATED ? (
        <div style={styles.basisRow}>
          <span style={styles.deployLabel}>ATM / inflows</span>
          {[
            { key: DEPLOY_RANGE, label: "Unknown (range)" },
            { key: DEPLOY_CASH, label: "Held in cash" },
            { key: DEPLOY_PRORATA, label: "Into existing book" },
          ].map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className="preset-btn vcx-preset-btn"
              onClick={() => setDeploy(key)}
              style={{
                ...styles.chip,
                ...(deploy === key ? styles.chipActive : {}),
              }}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}
      <p style={styles.caption}>
        DXYZ and ARKVX raised new capital after the filing. If that cash
        bought more of the same names, look-through is roughly unchanged; if
        it sits in cash, per-$100 falls. Default is the range until the next
        N-PORT pins it.
      </p>

      <label style={styles.filter}>
        <input
          type="checkbox"
          checked={hideThin}
          onChange={(e) => setHideThin(e.target.checked)}
        />
        Hide combined under
        <input
          type="number"
          min={0}
          step={1}
          value={minCombined}
          onChange={(e) => setMinCombined(Number(e.target.value) || 0)}
          style={styles.filterInput}
          className="vcx-input"
        />
        / $100
      </label>

      <div style={styles.tableWrap} className="echo-table-scroll">
        <div style={styles.headerRow} className="vcx-table-header">
          {COLUMNS.map((col) => (
            <button
              key={col.key}
              type="button"
              onClick={() => toggleSort(col.sort)}
              style={{
                ...styles.th,
                ...(sortKey === col.sort ? styles.thActive : {}),
              }}
            >
              {col.label}
              {sortKey === col.sort ? (sortDir === "desc" ? " ↓" : " ↑") : ""}
            </button>
          ))}
        </div>
        {sorted.map((row) => {
          const isOpen = !!expanded[row.ticker];
          const anthBasis = basisMeta(row.wrapper.anthropic);
          const oaiBasis = basisMeta(row.wrapper.openai);
          const evidence = row.wrapper.anthropic?.hasAssumptions || row.wrapper.openai?.hasAssumptions ? "mixed / est." : weakestEvidence(row.wrapper);
          const denom = DENOM_KIND[row.denomKind] || DENOM_KIND.marketCap;
          const holdingsAsOf = [
            row.wrapper.anthropic?.asOf,
            row.wrapper.openai?.asOf,
          ]
            .filter(Boolean)
            .sort()
            .slice(-1)[0];
          const markAsOf = [
            row.wrapper.anthropic?.markAsOf,
            row.wrapper.openai?.markAsOf,
          ]
            .filter(Boolean)
            .sort()
            .slice(-1)[0];
          // Flag only wrapper share-count denominators >180d old (red, e.g. missed
          // quarterly cycle). Q2 June 30 wrapper share counts (DXYZ, SKM, etc.) show
          // the amber dot in As-of; Anthropic's FD denominator is from the Oct 26 S-1 (p. 13).
          const staleDenom =
            row.denomKind !== "netAssets" &&
            stalenessLevel(row.sharesAsOf) === "red";
          return (
            <div key={row.ticker}>
              <div
                style={{ ...styles.tr, cursor: "pointer" }}
                className="vcx-row"
                data-ticker={row.ticker}
                role="button" tabIndex={0} aria-expanded={isOpen} aria-label={`${row.ticker} calculation details`}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded(prev => ({ ...prev, [row.ticker]: !prev[row.ticker] })); } }}
                onClick={() =>
                  setExpanded((prev) => ({
                    ...prev,
                    [row.ticker]: !prev[row.ticker],
                  }))
                }
              >
                <div style={styles.tdTicker} data-label="Ticker">
                  <div style={styles.ticker}>
                    <span style={styles.chevron}>{isOpen ? "▾" : "▸"}</span>
                    {row.ticker}
                    {isHeldTicker(row.ticker, disclosure) ? (
                      <>
                        <span style={styles.heldSep}>·</span>
                        <span
                          style={styles.heldPill}
                          title={disclosureSentence(disclosure)}
                        >
                          HELD
                        </span>
                      </>
                    ) : null}
                    {row.affected && basis === BASIS_ESTIMATED ? (
                      <span style={styles.estPill}>EST</span>
                    ) : null}
                    {row.snapshot ? (
                      <span style={styles.snapPill}>APR 30 SNAPSHOT</span>
                    ) : null}
                  </div>
                  <div style={styles.name}>{row.wrapper.name}</div>
                </div>
                <div style={styles.td} data-label="Basis">
                  <BasisPills
                    anth={anthBasis}
                    oai={oaiBasis}
                    anthLeg={row.wrapper.anthropic}
                    oaiLeg={row.wrapper.openai}
                  />
                </div>
                <div
                  style={styles.td}
                  data-label="Wrapper value"
                  title={denom.label}
                >
                  {fmt$(row.wrapperValue || row.marketCap)}
                  <div style={styles.asOf}>{denom.short}</div>
                  {staleDenom ? (
                    <div
                      style={styles.staleDenom}
                      title="Wrapper share count is over 180 days old; Anthropic FD denominator is from the Oct 26, 2026 S-1 (p. 13)."
                    >
                      Stale denominator
                    </div>
                  ) : null}
                </div>
                <div
                  style={{ ...styles.td, ...styles.tdAccent }}
                  data-label="Anth. / $100"
                >
                  {row.wrapper.anthropic?.kind === "commitment"
                    ? "—"
                    : `${row.wrapper.anthropic?.displayAsMax ? "≤" : ""}${fmtPer100Cell(
                        row.anthPer100,
                        row.anthPer100High,
                        row.deployRange
                      )}`}
                </div>
                <div
                  style={{ ...styles.td, ...styles.tdOai }}
                  data-label="OAI / $100"
                >
                  {row.wrapper.openai?.kind === "commitment"
                    ? "—"
                    : fmtPer100Cell(
                        row.oaiPer100,
                        row.oaiPer100High,
                        row.deployRange
                      )}
                </div>
                <div
                  style={{ ...styles.td, ...styles.tdCombined }}
                  data-label="Combined / $100"
                >
                  {fmtPer100Cell(
                    row.combinedPer100,
                    row.combinedPer100High,
                    row.deployRange
                  )}
                </div>
                <div style={styles.td} data-label="Evidence">
                  <span style={styles.evidence}>{evidence || "—"}</span>
                </div>
                <div style={styles.td} data-label="As of">
                  <div style={styles.asOf}>
                    <StaleDot asOf={row.sharesAsOf} />
                    {row.sharesAsOf}
                  </div>
                </div>
              </div>
              {isOpen ? (
                <RowDetail
                  row={row}
                  anthVal={anthVal}
                  anthScenario={anthScenario}
                  oaiVal={oaiVal}
                  dilution={dilution}
                  quoteAsOf={quotes[row.wrapper.yahooSymbol]?.quoteAsOf}
                  quoteState={quotes[row.wrapper.yahooSymbol]?.state}
                  holdingsAsOf={holdingsAsOf}
                  markAsOf={markAsOf}
                  denom={denom}
                />
              ) : null}
            </div>
          );
        })}
      </div>

      <p style={styles.legend}>
        Click a row for the source arithmetic. As-of staleness:{" "}
        <span style={{ color: STALE_COLOR.amber }}>●</span> amber &gt;90 days
        {" · "}
        <span style={{ color: STALE_COLOR.red }}>●</span> red &gt;180 days.
        {" "}Stale denominator flags wrapper share counts &gt;180 days old; the Anthropic FD denominator is from the Oct 26, 2026 S-1 (p. 13).
        Evidence is per-leg in the expanded panel.
      </p>
      <p style={styles.disclaimer}>
        Gross scenario estimates assembled from public filings and issuer
        disclosures. Figures may combine different source dates, security
        classes and valuation methodologies. They are not NAV, liquidation
        value, expected proceeds or price targets, and they exclude taxes,
        fees, carry, liabilities, preferences, transfer restrictions, lockups
        and future financing. Review each row&apos;s source and calculation
        before relying on it.
      </p>
      <p style={styles.caption}>
        <sup style={styles.sup}>†</sup> Convertibles, preferred, capped
        stakes and commitments do not scale linearly with IPO valuation.
      </p>

      <OpenDataCallout />

      <section style={styles.notes}>
        <h2 style={styles.notesTitle}>Sources & footnotes</h2>
        <p style={styles.caption}>
          Implied exposure is not always ownership. Disclosed means an issuer
          or investor stated a percentage. For Anthropic, filed FV-equiv and carrying-value-equiv legs convert to pre-split share-equivalents at the measurement round&apos;s price per share (S-1 p. F-47; VCX&apos;s per-share mark is inferred from its lot multiple on Series G-1, which equals the Series H-1 price, as an explicit estimation assumption) and are valued at the scenario ANT price × 10 per pre-split share (10-for-1 split, S-1 p. 22). Filed units × scenario price needs no Anthropic fully diluted count; the selected share basis (13.09B outstanding, S-1/A No. 2 p. 20, or 18.01B fully diluted at $74, p. 24) only converts the price to $T and values the GOOG ownership-percentage leg. Legacy links use the frozen S-1 count (1,778,366,016 pre-split, S-1 p. 13). OpenAI uses an adjustable estimated FD denominator. Round-implied is dollars invested ÷ post-money. Commitments have no percentage. DXYZ PPUs are excluded from equity scaling. Source dates and assumptions can differ within a row.
        </p>
        {WRAPPERS.map((w) => (
          <div key={w.ticker} style={styles.noteBlock}>
            <div style={styles.noteHead}>
              {w.ticker} · {w.name}
            </div>
            <div style={styles.noteBody}>
              {w.security ? ` Security: ${w.security.label}. ${w.security.footnote}` : ""}
              {w.note ? ` ${w.note}` : ""}
              {w.sharesNote ? ` ${w.sharesNote}` : ""}
              {w.navNote ? ` ${w.navNote.body}` : ""}
              {w.anthropic ? ` Anthropic: ${w.anthropic.source}` : ""}
              {w.openai ? ` OpenAI: ${w.openai.source}` : ""}
              {w.anthropic?.kind === "fund"
                ? ` Anth. FV ${fmt$(w.anthropic.fairValue)} at ${fmt$(w.anthropic.roundVal)} (${w.anthropic.asOf})${w.anthropic.roundPricePerShare ? `, $${w.anthropic.roundPricePerShare.toFixed(2)} per pre-split unit ($${(w.anthropic.roundPricePerShare / ANTH_SPLIT_FACTOR).toFixed(2)} per ANT share, S-1 p. F-47${w.anthropic.roundPriceIsScaled ? "; inferred from VCX's lot multiple on Series G-1 (estimation assumption)" : ""}) ⇒ ${Math.round(w.anthropic.shareEquivalents).toLocaleString("en-US")} pre-split share-equivalents` : ""}.`
                : ""}
              {w.anthropic?.kind === "filed-units"
                ? ` Anth. ${w.anthropic.filedUnits.toLocaleString("en-US")} filed pre-split units (${w.anthropic.asOf}); valued at 10 × the scenario ANT price per unit (10-for-1 split S-1 p. 22); no fully diluted count enters.`
                : ""}
              {w.openai?.kind === "fund"
                ? ` OAI FV ${fmt$(w.openai.fairValue)} at ${fmt$(w.openai.roundVal)} (${w.openai.asOf}).`
                : ""}
              {w.openai?.kind === "filed-units"
                ? ` OAI ${w.openai.filedUnits.toLocaleString("en-US")} units at $${Number(w.openai.markPerUnit).toFixed(2)}/unit (${fmt$(w.openai.fairValue)}, ${w.openai.asOf}).`
                : ""}
              {w.anthropic?.kind === "filed-units" || w.openai?.kind === "filed-units"
                ? " Scenario-equivalent stake = units / selected FD shares; not a filed ownership percentage."
                : ` Implied exposure ${fmtExposurePct(claimPct(w.anthropic), { max: !!w.anthropic?.displayAsMax })} Anthropic / ${fmtExposurePct(claimPct(w.openai))} OpenAI.`}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}

function BasisPills({ anth, oai, anthLeg, oaiLeg }) {
  return (
    <div>
      {anth ? (
        <div style={styles.basisLine}>
          <span style={styles.basisTag}>Anth</span> {anth.label}
          {anthLeg?.roundPriceIsScaled ? (
            <span
              style={styles.secondaryPill}
              title="VCX files no Anthropic per-share price or share count. Per-share mark inferred as Series G-1 $259.14 (S-1 p. F-47) × 2.2729709, VCX's common March 31 → June 30 lot multiple ≈ $589.02 per pre-split unit, the Series H-1 price ($589.0095) within rounding. The lots are unchanged at September 30."
            >
              EST. ROUND PPS
            </span>
          ) : null}
          {anthLeg?.secondaryOnly ? (
            <span style={styles.secondaryPill} title="Derived from secondary sources only">
              SECONDARY
            </span>
          ) : null}
        </div>
      ) : null}
      {oai ? (
        <div style={styles.basisLine}>
          <span style={styles.basisTag}>OAI</span> {oai.label}
          {oaiLeg?.secondaryOnly ? (
            <span style={styles.secondaryPill} title="Derived from secondary sources only">
              SECONDARY
            </span>
          ) : null}
        </div>
      ) : null}
      {!anth && !oai ? "—" : null}
    </div>
  );
}

function LegDetail({ name, leg, pct, per100, ipoVal, wrapperValue, dilution, detail, per100High, anthScenario = null }) {
  const priceMode = !!anthScenario?.priceMode;
  if (!leg) {
    return (
      <div style={styles.legBlock}>
        <div style={styles.legTitle}>{name}</div>
        <div>None disclosed.</div>
      </div>
    );
  }
  const meta = basisMeta(leg);
  const fv = leg.fairValue || leg.investmentUsd;
  const round = leg.roundVal;
  const isUnits = leg.kind === "filed-units";
  const isAnth = leg.side === "anthropic";
  const showPct = !isUnits && leg.kind !== "commitment" && pct > 0;
  const result =
    showPct && wrapperValue > 0
      ? (pct * (1 - dilution) * ipoVal * 100) / wrapperValue
      : 0;
  return (
    <div style={styles.legBlock}>
      <div style={styles.legTitle}>{name}</div>
      <div>Basis: {meta?.label || "—"}</div>
      {leg.kind === "commitment" ? (
        <div>
          Commitment only — no ownership percentage, no per-$100.
          {leg.investmentUsd
            ? ` Amount referenced: ${fmtUsdPrecise(leg.investmentUsd)}.`
            : ""}
        </div>
      ) : null}
      {isUnits && detail ? (
        <div>
          <div>
            Filed quantity: {leg.filedUnits.toLocaleString('en-US')}{isAnth ? ' pre-split units' : ''} ({leg.asOf}).{' '}
            {fv > 0
              ? isAnth
                ? `Historical USD fair value ${fmtUsdPrecise(fv)}; filed mark $${leg.markPerUnit.toFixed(2)} per pre-split unit ($${(leg.markPerUnit / ANTH_SPLIT_FACTOR).toFixed(2)} per ANT share, 10-for-1 split S-1 p. 22; exact $${leg.markPerUnit.toFixed(6)}).`
                : `Historical USD fair value ${fmtUsdPrecise(fv)}; filed mark $${leg.markPerUnit.toFixed(6)} / unit.`
              : 'Local-currency book value is preserved in the source record; no USD conversion is assumed.'}
          </div>
          {detail.lots.map(lot => <div key={lot.id}>{lot.label}: {lot.units.toLocaleString('en-US', {maximumFractionDigits: 6})} units ({lot.evidence}, {lot.asOf || 'ATM bridge'}), {lot.carryingValue != null ? `carrying amount $${lot.carryingValue.toLocaleString('en-US', {maximumFractionDigits: 2})}; ` : ''}scenario value ${lot.scenarioValue.toLocaleString('en-US', {maximumFractionDigits: 2})}.</div>)}
          <div>
            Scenario-equivalent stake: {fmtExposurePct(detail.pct)} = {detail.units.toLocaleString('en-US', {maximumFractionDigits: 6})} {isAnth ? 'pre-split units' : 'units'} / {detail.fdShares.toLocaleString('en-US', {maximumFractionDigits: 3})} {isAnth ? (priceMode ? `pre-split (${(detail.fdShares * ANTH_SPLIT_FACTOR).toLocaleString('en-US', {maximumFractionDigits: 0})} ANT shares, ${SHARE_BASES[anthScenario.anthShareBasis].short}; S-1/A No. 2). Display only: the value below is units × price.` : 'pre-split FD shares (S-1 p. 13; ' + (detail.fdShares * ANTH_SPLIT_FACTOR).toLocaleString('en-US', {maximumFractionDigits: 0}) + ' post-split ANT shares; legacy dataset s1)') : 'estimated FD shares'}.
          </div>
          <div>
            Scenario price ${detail.pps.toFixed(2)} {isAnth ? `per pre-split unit ($${(detail.pps / ANTH_SPLIT_FACTOR).toFixed(2)} per ANT share, S-1 p. 22; exact $${detail.pps.toFixed(6)})` : `($${detail.pps.toFixed(6)})`} = ${ipoVal.toLocaleString('en-US')} × (1 − {dilution}) / {detail.fdShares.toLocaleString('en-US', {maximumFractionDigits: 3})}. Selected result: ${detail.scenarioValue.toLocaleString('en-US', {maximumFractionDigits: 2})} / ${wrapperValue.toLocaleString('en-US', {maximumFractionDigits: 2})} × 100 = {fmtPer100(detail.per100)}.
          </div>
          <div>Table result: {fmtPer100Cell(per100, per100High, true)}. {detail.high.units !== detail.units ? `Pro rata endpoint: ${detail.high.units.toLocaleString('en-US', {maximumFractionDigits: 6})} units × $${detail.high.pps.toFixed(6)} / $${wrapperValue.toLocaleString('en-US', {maximumFractionDigits: 2})} × 100 = ${fmtPer100(detail.high.per100)}.` : ''}</div>
          {detail.sensitivity ? <div>FD / entry-price preset sensitivity: {fmtPer100(detail.sensitivity.low)}–{fmtPer100(detail.sensitivity.high)} per $100, holding deployment at the selected setting. This separate range is not a confidence interval.</div> : <div>Price-first: no FD sensitivity, because a fully diluted count does not enter units × price. Move the ANT price instead.</div>}
          {leg.raw.reportedOwnership ? <div>Issuer cross-check: reported {(leg.raw.reportedOwnership.pct * 100).toFixed(1)}% rounded. {leg.raw.reportedOwnership.note}</div> : null}
        </div>
      ) : null}
      {fv > 0 && round > 0 ? (
        <div>
          {leg.kind === "round-implied" ? "Investment" : "Filed / carrying value"}:{" "}
          {fmtUsdPrecise(fv)} as of {leg.asOf || "—"}. Source mark:{" "}
          {fmtUsdPrecise(round)}
          {leg.markAsOf ? ` (${leg.markAsOf})` : ""}.
          {detail?.shareEquivalents > 0 && detail?.roundPricePerShare > 0 ? (
            <>
              {" "}Round price: ${detail.roundPricePerShare.toFixed(2)} per pre-split unit (${(detail.roundPricePerShare / ANTH_SPLIT_FACTOR).toFixed(2)} per ANT share, exact ${detail.roundPricePerShare.toFixed(4)}, S-1 p. F-47)
              {detail.roundPriceIsScaled ? " [Estimation assumption: Series G-1 $259.14 × VCX's 2.2729709 lot multiple = the Series H-1 price, $589.0095 per pre-split unit]" : ""}.
              {" "}Share-equivalents: {detail.shareEquivalents.toLocaleString("en-US", { maximumFractionDigits: 2 })} pre-split units ÷ {detail.fdShares.toLocaleString("en-US", { maximumFractionDigits: 0 })} pre-split FD shares (S-1 p. 13).
            </>
          ) : null}{" "}
          Implied exposure:{" "}
          {fmtExposurePct(pct, { max: !!leg.displayAsMax })}.
        </div>
      ) : showPct ? (
        <div>
          Implied exposure: {fmtExposurePct(pct, { max: !!leg.displayAsMax })}
          {leg.capPct ? ` (hard cap ${fmtExposurePct(leg.capPct)}, S-1 p. 169)` : ""}.
        </div>
      ) : null}
      {showPct ? (
        <div>
          Scenario value: {fmtUsdPrecise(ipoVal)}. Denominator:{" "}
          {fmtUsdPrecise(wrapperValue)}. Calculation:{" "}
          {fmtExposurePct(pct, { max: !!leg.displayAsMax })} × {fmtUsdPrecise(ipoVal)}{" "}
          ÷ {fmtUsdPrecise(wrapperValue)} × $100
          {dilution > 0 ? ` × (1 − ${Math.round(dilution * 100)}%)` : ""}. Result:{" "}
          {fmtPer100(result)}.
          {per100High > per100 + 0.005 ? ` Table deployment range: ${fmtPer100(per100)}–${fmtPer100(per100High)}. Alternate endpoint uses denominator $${detail.high.wrapperValue.toLocaleString('en-US', {maximumFractionDigits: 2})}: ${fmtPer100(detail.high.per100)}.` : ''}
        </div>
      ) : null}
      {leg.source ? <div>Source: {leg.source}</div> : null}
      {leg.raw.dateNote ? <div>{leg.raw.dateNote}</div> : null}
      {leg.evidenceNote ? <div>{leg.evidenceNote}</div> : null}
      {leg.sources?.map((source, i) => <div key={i}><a href={source.url || `https://www.sec.gov/edgar/search/#/q=${source.accession}`} target="_blank" rel="noopener noreferrer">{source.issuer || source.sourceClass} · {source.section || source.filingType || 'Evidence'}</a> — measured {source.measurementDate}; published {source.publicationDate || 'date not pinned'}; {source.sourceClass}{source.verificationStatus === 'unverified' ? ' · UNVERIFIED source mapping' : ''}.</div>)}
      {leg.secondaryOnly ? (
        <div>Source class: secondary. Not an issuer or filing disclosure.</div>
      ) : null}
      {Array.isArray(leg.exclusions) && leg.exclusions.length
        ? leg.exclusions.map((ex) => (
            <div key={ex.holding}>
              Excluded: {ex.holding}. {ex.reason}
            </div>
          ))
        : null}
    </div>
  );
}

function RowDetail({
  row,
  anthVal,
  anthScenario,
  oaiVal,
  dilution,
  quoteAsOf,
  quoteState,
  holdingsAsOf,
  markAsOf,
  denom,
}) {
  const priceStruck = formatQuoteEt(quoteAsOf);
  return (
    <div style={styles.detail} onClick={(e) => e.stopPropagation()}>
      <div style={styles.asOfGrid}>
        <div>
          <StaleDot asOf={null} />
          Price: {priceStruck || "unavailable"}
          {quoteState ? ` · ${String(quoteState).toUpperCase()}` : ""} · $
          {row.price.toFixed(2)}
        </div>
        <div>
          <StaleDot asOf={row.sharesAsOf} />
          Share count: {row.denomKind === "netAssets" ? "n/a (TNA)" : fmtShares(row.shares)}{" "}
          ({row.sharesAsOf || "—"})
        </div>
        <div>
          <StaleDot asOf={holdingsAsOf} />
          Holdings: {holdingsAsOf || "—"}
        </div>
        <div>
          <StaleDot asOf={markAsOf} />
          Source mark: {markAsOf || "—"}
        </div>
      </div>
      <div style={styles.asOf}>
        Denominator: {denom.label} {fmtUsdPrecise(row.wrapperValue || row.marketCap)}
        {row.premium != null ? ` · Prem/NAV ${fmtPrem(row.premium)}` : ""}
        {row.wrapper.snapshotNote ? ` · ${row.wrapper.snapshotNote}` : ""}
      </div>
      <LegDetail
        name="Anthropic"
        leg={row.wrapper.anthropic}
        pct={row.anthPct}
        per100={row.anthPer100}
        per100High={row.anthPer100High}
        detail={row.anthDetail}
        ipoVal={anthVal}
        anthScenario={anthScenario}
        wrapperValue={row.wrapperValue || row.marketCap}
        dilution={dilution}
      />
      <LegDetail
        name="OpenAI"
        leg={row.wrapper.openai}
        pct={row.oaiPct}
        per100={row.oaiPer100}
        per100High={row.oaiPer100High}
        detail={row.oaiDetail}
        ipoVal={oaiVal}
        wrapperValue={row.wrapperValue || row.marketCap}
        dilution={dilution}
      />
      {row.scenarioNetAssets != null ? <div>DXYZ modeled assets after equity revaluation: {fmtUsdPrecise(row.scenarioNetAssets)}. Cash-funded purchase cost is already inside baseline assets; only the valuation change is added. This is a partial scenario, not reported NAV.</div> : null}
      {row.wrapper.security ? (
        <div style={styles.asOf}>
          Security: {row.wrapper.security.label}. {row.wrapper.security.footnote}
        </div>
      ) : null}
      {row.wrapper.navNote ? (
        <div style={styles.asOf}>{row.wrapper.navNote.body}</div>
      ) : null}
    </div>
  );
}

const DATA_REPO_URL = "https://github.com/bolewood/stocks-bolewood";

export const OPEN_DATA_AUDIT_PROMPT = `Check https://github.com/bolewood/stocks-bolewood: read data/METHODOLOGY.md and data/wrappers/, then run npm run reference.
Confirm scenario outputs are derived from sourced observations and labeled assumptions; stated issuer percentages may be stored as observations. Check each basis, source and measurement/publication date, both holdings modes, every quantified slider response, and parity with reference/expected-results.json or an exported frozen scenario. Report unverified sources, mixed dates, unpublished stakes and unreproducible figures.`;

function OpenDataCallout() {
  const [copied, setCopied] = useState(false);
  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(OPEN_DATA_AUDIT_PROMPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <section style={styles.openData} aria-labelledby="open-data-heading">
      <h2 id="open-data-heading" style={styles.openDataTitle}>
        Underlying Open Source Data
      </h2>
      <p style={styles.openDataBody}>
        Scenario outputs are calculated from public observations and explicit assumptions.
        Stated issuer percentages are stored as observations; implied stakes and per-$100 results are derived.
        Filed units use estimated FD share counts. Some historical source mappings remain unverified and are flagged.
        Export a frozen scenario to reproduce its exact inputs offline, including mixed source dates.
      </p>
      <p style={styles.openDataBody}>
        Schema, methodology and a standalone calculator live in{" "}
        <a
          href={DATA_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={styles.openDataLink}
        >
          github.com/bolewood/stocks-bolewood
        </a>
        . Cite a dated tag rather than{" "}
        <span style={styles.openDataMono}>main</span>, so the numbers behind a
        reference do not move.
      </p>
      <p style={styles.openDataKicker}>
        Two-line prompt — paste into an LLM to audit the dataset:
      </p>
      <div style={styles.promptRow}>
        <pre style={styles.prompt}>{OPEN_DATA_AUDIT_PROMPT}</pre>
        <button type="button" onClick={copyPrompt} style={styles.copyBtn}>
          {copied ? "Copied" : "Copy prompt"}
        </button>
      </div>
    </section>
  );
}

function StaleDot({ asOf }) {
  const level = stalenessLevel(asOf);
  if (level !== "amber" && level !== "red") return null;
  return (
    <span
      aria-label={level === "red" ? "as-of older than 180 days" : "as-of older than 90 days"}
      style={{
        color: STALE_COLOR[level],
        marginRight: "4px",
        fontSize: "9px",
      }}
    >
      ●
    </span>
  );
}

function AnthPriceControl({ price, onPrice, shareBasis, onShareBasis, valuation }) {
  const preSplit = price * ANTH_SPLIT_FACTOR;
  return (
    <div style={styles.priceControl}>
      <label style={styles.priceLabel} htmlFor="ant-price">
        Anthropic price per ANT share
      </label>
      <div style={styles.priceRow}>
        <span style={styles.priceValue}>${price.toFixed(2)}</span>
        <span style={styles.priceSub}>${preSplit.toFixed(2)} per pre-split unit · ${price.toFixed(2)} per ANT share</span>
      </div>
      <input
        id="ant-price"
        type="range"
        min={ANTH_PRICE_BOUNDS.min}
        max={ANTH_PRICE_BOUNDS.max}
        step={ANTH_PRICE_BOUNDS.step}
        value={price}
        onChange={(e) => onPrice(Number(e.target.value))}
        style={{ width: "100%" }}
        aria-describedby="ant-price-hint"
      />
      <div style={styles.presetRow} role="group" aria-label="ANT price presets">
        {ANTH_PRICE_PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            title={preset.citation}
            onClick={() => onPrice(preset.price)}
            style={Math.abs(preset.price - price) < 1e-9 ? styles.presetOn : styles.presetOff}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <div style={styles.presetRow} role="group" aria-label="Share basis for the implied valuation">
        {ANTH_SHARE_BASIS_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onShareBasis(key)}
            style={key === shareBasis ? styles.presetOn : styles.presetOff}
            title={SHARE_BASES[key].citation}
          >
            {SHARE_BASES[key].short}
          </button>
        ))}
      </div>
      <p id="ant-price-hint" style={styles.priceSub}>
        Implied ${(valuation / 1e12).toFixed(3)}T {basisLabel(shareBasis, price)}. IPO price ${IPO_PRICE.toFixed(2)} (424B4); {Math.abs(price - IPO_PRICE) < 0.005 ? "at the IPO price" : `${((price / IPO_PRICE - 1) * 100).toFixed(1)}% vs the IPO price`}. Range was ${RANGE.low.toFixed(2)}–${RANGE.high.toFixed(2)} (S-1/A No. 2 cover).
      </p>
    </div>
  );
}

function Slider({
  label,
  min,
  max,
  step,
  value,
  onChange,
  hint,
  scale = "linear",
  unit,
  tickPct,
  tickLabel,
  onTick,
}) {
  const [draft, setDraft] = useState(null);
  const isT = unit === "T";
  const isLog = scale === "log";
  const numberMin = isT ? SLIDER_T_MIN : min;
  const numberMax = isT ? SLIDER_T_MAX : max;
  const numberStep = isT ? 0.001 : step;
  const numberValue = isT ? Number(fmtSliderTrillions(value)) : value;
  const rangeMin = isLog ? 0 : min;
  const rangeMax = isLog ? LOG_SLIDER_STEPS : max;
  const commitNumber = () => {
    const n = Number(draft);
    if (draft !== null && draft !== '' && Number.isFinite(n)) {
      const bounded = Math.min(numberMax, Math.max(numberMin, n));
      onChange(isT ? trillionsToBillions(bounded) : bounded);
    }
    setDraft(null);
  };
  const rangeStep = isLog ? 1 : step;
  const rangeValue = isLog ? logPosFromBillions(value) : value;

  return (
    <div style={styles.controlGroup}>
      <label style={styles.label}>{label}</label>
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <input
          type="number"
          aria-label={`${label} number`}
          min={numberMin}
          max={numberMax}
          step={numberStep}
          value={draft ?? numberValue}
          onChange={e => setDraft(e.target.value)}
          onBlur={commitNumber}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commitNumber(); } }}
          style={styles.smallInput}
          className="vcx-input vcx-small-input"
        />
        {isT ? <span style={styles.unit}>T</span> : null}
      </div>
      {hint ? <div style={styles.hint}>{hint}</div> : null}
      <div style={styles.sliderTrack} className="ai-slider-track">
        <input
          type="range"
          aria-label={label}
          min={rangeMin}
          max={rangeMax}
          step={rangeStep}
          value={rangeValue}
          onKeyDown={e => {
            if (isLog && ['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(e.key)) {
              e.preventDefault(); setDraft(null);
              const delta = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -50 : 50;
              onChange(Math.min(max, Math.max(min, value + delta)));
            }
          }}
          onChange={(e) => {
            setDraft(null);
            const n = Number(e.target.value);
            onChange(isLog ? billionsFromLogPos(n) : n);
          }}
          style={styles.rangeInput}
        />
        {tickPct != null && onTick ? (
          <button
            type="button"
            className="ai-slider-tick"
            style={{ ...styles.sliderTick, left: `${tickPct}%` }}
            title={tickLabel}
            aria-label={tickLabel}
            onClick={onTick}
          />
        ) : null}
      </div>
    </div>
  );
}

function AssumptionControl({ label, value, onChange, config, unitScale, suffix, postSplitFactor = null }) {
  const [draft, setDraft] = useState(null);
  const min = config['min' + suffix] / unitScale;
  const max = config['max' + suffix] / unitScale;
  const commit = () => {
    const n = Number(draft);
    if (draft !== null && draft !== '' && Number.isFinite(n) && n > 0) onChange(Math.min(max, Math.max(min, n)));
    setDraft(null);
  };
  return <div style={styles.controlGroup}>
    <label style={styles.label}>{label}<input className="vcx-input" type="number" aria-label={label + ' number'} min={min} max={max} step="any" value={draft ?? Number(value.toFixed(6))} onChange={e => setDraft(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }} style={styles.assumptionInput} /></label>
    {postSplitFactor ? (
      <div style={styles.hint}>
        = {((value * postSplitFactor) / 1000).toFixed(2)}B post-split ANT shares ({(value * postSplitFactor).toFixed(1)}M post-split, 10-for-1 split S-1 p. 22)
      </div>
    ) : null}
    <input type="range" aria-label={label} min={min} max={max} step="any" value={value} onChange={e => { setDraft(null); onChange(Number(e.target.value)); }} style={styles.rangeInput} />
    <div style={styles.basisRow}>
      {['low','default','high'].map(key => {
        const preset = config.presets?.[key];
        const num = config[key + suffix] / unitScale;
        const btnLabel = preset?.label || `${key === 'default' ? 'Base' : key === 'low' ? 'Low' : 'High'} ${num.toFixed(2)}`;
        return (
          <button type="button" key={key} style={styles.copyBtn} onClick={() => { setDraft(null); onChange(num); }}>
            {btnLabel}
          </button>
        );
      })}
    </div>
    {config.presets ? (
      <div style={styles.hint}>
        {['low', 'default', 'high'].map((key) => {
          const preset = config.presets[key];
          if (!preset) return null;
          return (
            <div key={key}>
              <strong>{preset.label}:</strong> {preset.explanation}
            </div>
          );
        })}
      </div>
    ) : (
      <div style={styles.hint}>Base is the recommended starting assumption.</div>
    )}
    <p style={styles.hint}>{config.method}</p>
    {config.sources.map((source, i) => <div key={i} style={styles.hint}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.sourceClass}: {source.measurementDate}</a> · {source.note}</div>)}
  </div>;
}

const styles = {
  priceControl: { display: "flex", flexDirection: "column", gap: 6, minWidth: 0 },
  priceLabel: { fontSize: 13, fontWeight: 600 },
  priceRow: { display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" },
  priceValue: { fontFamily: "var(--font-mono), monospace", fontSize: 22, fontWeight: 700 },
  priceSub: { fontSize: 12, color: "#57534e", margin: 0 },
  presetRow: { display: "flex", flexWrap: "wrap", gap: 6 },
  presetOn: { fontSize: 12, padding: "4px 8px", borderRadius: 4, border: "1px solid #1c1917", background: "#1c1917", color: "#fff", cursor: "pointer" },
  presetOff: { fontSize: 12, padding: "4px 8px", borderRadius: 4, border: "1px solid #d6d3d1", background: "#fff", color: "#1c1917", cursor: "pointer" },
  assumptions: { border: '1px solid #d6d3d1', padding: '16px', margin: '16px 0' },
  assumptionInput: { display: 'block', width: '100%', maxWidth: '220px', padding: '8px', margin: '8px 0' },
  main: {
    maxWidth: "1180px",
    margin: "0 auto",
    padding: "48px 56px 80px",
  },
  eyebrow: {
    fontFamily: "var(--font-mono), 'JetBrains Mono', monospace",
    fontSize: "11px",
    letterSpacing: "0.18em",
    color: "#44403c",
    marginBottom: "16px",
    fontWeight: 500,
  },
  title: {
    fontSize: "48px",
    lineHeight: 1.05,
    fontWeight: 500,
    color: "#1c1917",
    marginBottom: "12px",
  },
  subtitle: {
    fontSize: "16px",
    lineHeight: 1.5,
    color: "#44403c",
    maxWidth: "640px",
    marginBottom: "12px",
  },
  disclosure: {
    fontFamily: "var(--font-mono), 'JetBrains Mono', monospace",
    fontSize: "12px",
    lineHeight: 1.55,
    color: "#44403c",
    maxWidth: "720px",
    margin: "0 0 16px",
  },
  disclosureAge: {
    color: "#78716c",
  },
  badgeRow: {
    display: "flex",
    gap: "8px",
    marginBottom: "24px",
    flexWrap: "wrap",
  },
  badge: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "10px",
    letterSpacing: "0.12em",
    background: "#fef3c7",
    color: "#78350f",
    padding: "4px 8px",
    fontWeight: 600,
  },
  badgeLive: {
    background: "#dcfce7",
    color: "#166534",
  },
  badgeClose: {
    background: "#e7e5e4",
    color: "#1c1917",
  },
  badgeStale: {
    background: "#ffedd5",
    color: "#9a3412",
  },
  badgeUnavailable: {
    background: "#e7e5e4",
    color: "#44403c",
  },
  badgeMuted: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "10px",
    letterSpacing: "0.12em",
    background: "#e7e5e4",
    color: "#44403c",
    padding: "4px 8px",
    fontWeight: 600,
  },
  sliderToolbar: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: "12px",
    marginBottom: "16px",
  },
  anchorNote: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    color: "#44403c",
    lineHeight: 1.6,
    margin: 0,
    flex: "1 1 280px",
    maxWidth: "640px",
  },
  basisBlock: {
    marginBottom: "10px",
  },
  basisKicker: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    color: "#44403c",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    marginBottom: "8px",
  },
  basisRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    alignItems: "center",
    marginBottom: "10px",
  },
  deployLabel: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    color: "#44403c",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
  estBanner: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: "#78350f",
    background: "#fef3c7",
    border: "1px solid #d97706",
    padding: "10px 14px",
    marginBottom: "12px",
  },
  estPill: {
    marginLeft: "6px",
    fontSize: "9px",
    letterSpacing: "0.08em",
    color: "#78350f",
    background: "#fef3c7",
    border: "1px solid #d97706",
    padding: "1px 4px",
    fontWeight: 700,
    verticalAlign: "middle",
  },
  heldSep: {
    marginLeft: "6px",
    color: "#78716c",
    fontWeight: 500,
  },
  heldPill: {
    marginLeft: "4px",
    fontSize: "9px",
    letterSpacing: "0.08em",
    color: "#1c1917",
    background: "#e7e5e4",
    border: "1px solid #a8a29e",
    padding: "1px 4px",
    fontWeight: 700,
    verticalAlign: "middle",
  },
  secondaryPill: {
    marginLeft: "6px",
    fontSize: "8px",
    letterSpacing: "0.06em",
    color: "#9a3412",
    background: "#ffedd5",
    padding: "1px 4px",
    fontWeight: 700,
    verticalAlign: "middle",
  },
  snapPill: {
    marginLeft: "6px",
    fontSize: "8px",
    letterSpacing: "0.06em",
    color: "#44403c",
    background: "#e7e5e4",
    padding: "1px 4px",
    fontWeight: 700,
    verticalAlign: "middle",
  },
  chevron: {
    display: "inline-block",
    width: "12px",
    color: "#78716c",
    fontSize: "11px",
  },
  basisLine: {
    fontSize: "10px",
    lineHeight: 1.45,
  },
  basisTag: {
    fontSize: "8px",
    letterSpacing: "0.08em",
    color: "#78716c",
    marginRight: "4px",
  },
  evidence: {
    textTransform: "uppercase",
    fontSize: "10px",
    letterSpacing: "0.06em",
    fontWeight: 600,
    whiteSpace: "nowrap",
  },
  staleDenom: {
    fontSize: "9px",
    color: "#b45309",
    letterSpacing: "0.04em",
    marginTop: "2px",
  },
  disclaimer: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    color: "#44403c",
    lineHeight: 1.65,
    margin: "12px 0 16px",
    maxWidth: "820px",
  },
  detail: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    color: "#44403c",
    lineHeight: 1.6,
    padding: "12px 8px 16px 20px",
    borderBottom: "1px solid #e7e5e4",
    background: "#fafaf9",
  },
  asOfGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "6px 16px",
    marginBottom: "10px",
  },
  legBlock: {
    margin: "10px 0",
  },
  legTitle: {
    fontWeight: 700,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    fontSize: "10px",
    color: "#1c1917",
    marginBottom: "4px",
  },
  chip: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "12px",
    padding: "10px 12px",
    border: "1px solid #e7e5e4",
    background: "#fff",
    cursor: "pointer",
    textAlign: "left",
    color: "#1c1917",
  },
  chipActive: {
    background: "#1c1917",
    color: "#fef3c7",
    borderColor: "#1c1917",
  },
  copyBtn: {
    alignSelf: "flex-start",
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    letterSpacing: "0.04em",
    padding: "8px 12px",
    border: "1px solid #e7e5e4",
    background: "#fff",
    color: "#44403c",
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  caption: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    color: "#44403c",
    lineHeight: 1.6,
    marginBottom: "20px",
  },
  legend: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    color: "#44403c",
    lineHeight: 1.6,
    margin: "12px 0 8px",
  },
  controls: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "20px",
    marginBottom: "8px",
  },
  controlGroup: {
    minWidth: 0,
  },
  label: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#44403c",
    display: "block",
    marginBottom: "8px",
  },
  hint: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    color: "#44403c",
    marginTop: "6px",
  },
  unit: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "12px",
    color: "#44403c",
    letterSpacing: "0.04em",
  },
  sliderTrack: {
    position: "relative",
    marginTop: "10px",
  },
  rangeInput: {
    width: "100%",
    margin: 0,
    accentColor: "#d97706",
  },
  sliderTick: {
    position: "absolute",
    top: "50%",
    width: "10px",
    height: "16px",
    marginTop: "-8px",
    padding: 0,
    border: "none",
    borderLeft: "2px solid #1c1917",
    background: "transparent",
    transform: "translateX(-50%)",
    cursor: "pointer",
    zIndex: 2,
  },
  smallInput: {
    width: "100%",
    maxWidth: "140px",
    fontFamily: "var(--font-mono), monospace",
    fontSize: "14px",
    padding: "6px 8px",
    border: "1px solid #e7e5e4",
    background: "#fff",
    color: "#1c1917",
  },
  filter: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "12px",
    color: "#44403c",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    margin: "12px 0 20px",
  },
  filterInput: {
    width: "64px",
    fontFamily: "var(--font-mono), monospace",
    fontSize: "12px",
    padding: "4px 6px",
    border: "1px solid #e7e5e4",
  },
  tableWrap: {
    overflowX: "auto",
    borderTop: "1px solid #e7e5e4",
  },
  headerRow: {
    display: "grid",
    gridTemplateColumns: GRID,
    gap: "4px",
    padding: "10px 0",
    borderBottom: "1px solid #e7e5e4",
    minWidth: "1020px",
  },
  th: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "10px",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "#44403c",
    background: "none",
    border: "none",
    padding: 0,
    textAlign: "left",
    cursor: "pointer",
  },
  thActive: {
    color: "#b45309",
  },
  tr: {
    display: "grid",
    gridTemplateColumns: GRID,
    gap: "4px",
    padding: "12px 0",
    borderBottom: "1px solid #f5f5f4",
    alignItems: "baseline",
    minWidth: "1020px",
  },
  td: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "12px",
    color: "#1c1917",
    fontVariantNumeric: "tabular-nums",
  },
  tdTicker: {
    minWidth: 0,
  },
  ticker: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "13px",
    fontWeight: 600,
  },
  name: {
    fontSize: "11px",
    color: "#44403c",
    fontFamily: "var(--font-fraunces), Georgia, serif",
  },
  asOf: {
    fontSize: "10px",
    color: "#57534e",
    letterSpacing: "0.04em",
    display: "flex",
    alignItems: "center",
    marginTop: "2px",
  },
  tdAccent: {
    color: "#1d4ed8",
    fontWeight: 600,
  },
  tdOai: {
    color: "#047857",
    fontWeight: 600,
  },
  tdCombined: {
    fontWeight: 700,
  },
  conf: {
    textTransform: "uppercase",
    fontSize: "10px",
    letterSpacing: "0.08em",
    fontWeight: 600,
    whiteSpace: "nowrap",
  },
  sup: {
    fontSize: "10px",
    color: "#b45309",
    marginLeft: "2px",
    fontWeight: 600,
  },
  navDetails: {
    marginTop: "6px",
  },
  navSummary: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "10px",
    color: "#44403c",
    cursor: "pointer",
    letterSpacing: "0.04em",
  },
  navBody: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "10px",
    color: "#44403c",
    lineHeight: 1.55,
    marginTop: "6px",
    maxWidth: "280px",
  },
  openData: {
    marginTop: "36px",
    padding: "22px 24px 24px",
    background: "#fde68a",
    border: "2px solid #f59e0b",
    maxWidth: "820px",
  },
  openDataTitle: {
    fontSize: "22px",
    lineHeight: 1.2,
    fontWeight: 600,
    color: "#1c1917",
    marginBottom: "10px",
  },
  openDataBody: {
    fontSize: "15px",
    lineHeight: 1.55,
    color: "#1c1917",
    marginBottom: "10px",
  },
  openDataKicker: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    letterSpacing: "0.04em",
    color: "#78350f",
    margin: "14px 0 8px",
    fontWeight: 600,
  },
  openDataLink: {
    color: "#9a3412",
    textDecoration: "underline",
    textUnderlineOffset: "2px",
    fontWeight: 600,
  },
  openDataMono: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "13px",
  },
  promptRow: {
    display: "flex",
    gap: "10px",
    alignItems: "flex-start",
    flexWrap: "wrap",
  },
  prompt: {
    flex: "1 1 280px",
    margin: 0,
    padding: "12px 14px",
    background: "#fffbeb",
    border: "1px solid #d97706",
    fontFamily: "var(--font-mono), monospace",
    fontSize: "12px",
    lineHeight: 1.5,
    color: "#1c1917",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
  },
  notes: {
    marginTop: "48px",
    paddingTop: "24px",
    borderTop: "1px solid #e7e5e4",
  },
  notesTitle: {
    fontSize: "20px",
    marginBottom: "12px",
  },
  noteBlock: {
    marginBottom: "14px",
  },
  noteHead: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    fontWeight: 600,
    letterSpacing: "0.04em",
    marginBottom: "4px",
  },
  noteBody: {
    fontFamily: "var(--font-mono), monospace",
    fontSize: "11px",
    color: "#44403c",
    lineHeight: 1.6,
  },
};
