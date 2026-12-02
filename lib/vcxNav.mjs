// VCX (Fundrise Innovation Fund) holdings ledger shared by /vcx and /spread.
// Source: NPORT-P as of 2026-09-30 (accession 0001867090-26-000135, filed
// 2026-11-27) and the N-CSRS for the six months ended 2026-09-30
// (0001999371-26-026416). Share counts from NPORT lots; values in thousands
// where indicated. Moved verbatim from components/VCXNAVFinder.jsx.

export const VCX_SHARES_OUTSTANDING_M = 36.24738; // N-CSRS p. 9 at 9/30, incl. 450,242 September ATM shares

// June 30 and Sept 30 Anthropic mark per post-split ANT share: Series H-1
// $589.0095 pre-split ÷ 10. Lot values are identical at both dates.
export const ANTHROPIC_MARK_PER_ANT = 58.90095;

// Positions where we have a clean underlying share count.
// share_count is in THOUSANDS (NPORT balance / 1000).
export const SHARE_DENOMINATED = [
  { name: "Databricks", shares_k: 122.4, mark_pps: 30967.2 / 122.4, note: "Common stock only (SPV separate) · marked up 1.33× vs 6/30" },
  { name: "Ramp Business", shares_k: 308.233, mark_pps: 36987.96 / 308.233, note: "Series A-2 + C-1 + Common · $120" },
  { name: "Flock Group", shares_k: 1546.831, mark_pps: 24179.907 / 1546.831, note: "Class B + A + A-1st-SAFE + C" },
  { name: "Epic Games", shares_k: 42.963, mark_pps: 19179.61 / 42.963, note: "Common" },
  { name: "Fivetran", shares_k: 765.95, mark_pps: 15000.018 / 765.95, note: "Preferred · 765,950 shares (441,177 at 6/30), same $15.0M value" },
  { name: "Vanta", shares_k: 554.888, mark_pps: 10115.60802 / 554.888, note: "Series B-1 Preferred" },
  { name: "Canva", shares_k: 5.831, mark_pps: 9598.64234 / 5.831, note: "Common" },
  { name: "Loyal Animal Health", shares_k: 815.447, mark_pps: 9999.98972 / 815.447, note: "Series C Preferred" },
  { name: "Anduril", shares_k: 76.087, mark_pps: 5246.199 / 76.087, note: "Series Seed Preferred only. (CIV separate)" },
  { name: "Erebor Bank", shares_k: 18.679, mark_pps: 8637.88502 / 18.679, note: "Preferred · marked up 1.73× vs 6/30" },
  { name: "Handshake", shares_k: 45.538, mark_pps: 3415.35 / 45.538, note: "Series C + D Preferred" },
  { name: "Anyscale", shares_k: 510.88, mark_pps: 2493.72296 / 510.88, note: "Common" },
  { name: "Hightouch", shares_k: 13.727, mark_pps: 1286.6921 / 13.727, note: "Common + Series C Preferred" },
  { name: "Stripe", shares_k: 9.804, mark_pps: 617.652 / 9.804, note: "Common" },
  { name: "Figure AI", shares_k: 51.3, mark_pps: 9999.98975 / 51.3, note: "Preferred" },
  { name: "Crusoe", shares_k: 48.551, mark_pps: 10000 / 48.551, note: "New in Q3" },
  { name: "Polymarket", shares_k: 60.103, mark_pps: 8760.27384 / 60.103, note: "Common + Preferred (Blockratize) · new in Q3" },
  { name: "Shield AI", shares_k: 32.536, mark_pps: 5100.13513 / 32.536, note: "New in Q3" },
];

// Held at mark — no clean underlying share count disclosed (SPVs, convertible rights, partnership interests).
// Values in thousands.
export const DOLLAR_DENOMINATED = [
  { name: "Anthropic (co-investment vehicles)", value_k: 173628.474, note: "SaxeCap Advisors VIII $128.2M + AI Access 12 $45.5M · unchanged vs 6/30 (Series H-1, $58.90 per ANT share)" },
  { name: "OpenAI (via AI-LLM, LLC)", value_k: 71235.88269, note: "8.8% of net assets per N-CSRS p. 8 (rounded) · AI-LLM $74.5M less the <1% other holding" },
  { name: "Databricks SPV", value_k: 96631.326, note: "AI Growth GRT, LLC · NAV practical expedient · $72.5M at 6/30" },
  { name: "Anduril Industries CIV", value_k: 21578.178, note: "8VC ANSE SPV, LP · unchanged" },
  { name: "SpaceX SPV", value_k: 22330.25, note: "SP Private Investments XIII, LLC · 3,009 units (5,100 at 6/30; part sold)" },
  { name: "AI-LLM, LLC (other holding)", value_k: 3269.11731, note: "Rest of AI-LLM: a company under 1% of net assets" },
  { name: "Fluidstack, Ltd.", value_k: 19312.5, note: "Held via FSTK FR, LP" },
  { name: "Prometheus", value_k: 15000, note: "Held via RWL AI, LLC" },
  { name: "Nscale", value_k: 10000, note: "2% PIK convertible note · new in Q3" },
  { name: "Span", value_k: 10000, note: "SAFE · new in Q3" },
];

// Long tail / non-private-equity holdings + net-other assets.
export const OTHER_HOLDINGS = [
  { name: "U.S. Treasury bill (due 10/13/26)", value_k: 149809.9095, note: "$150M par, bought with same-day-maturing TD repo", locked: true },
  { name: "Reverse repurchase agreements", value_k: -178506.21016, note: "TD $148.3M (vs the T-bill) + Barclays $30.2M (vs CMBS)", locked: true },
  { name: "CMBS / Data Center Fixed Income", value_k: 64990.18445, note: "Eight data-center CMBS lots" },
  { name: "Promissory Note — Wild Canyons Holdings", value_k: 47405, note: "$49.9M par, no coupon listed, due 9/8/31 · new in Q3" },
  { name: "JPM Treasury MMF", value_k: 2545.16783, note: "Cash equivalent" },
  { name: "Cash (statement of assets and liabilities)", value_k: 45905.16325, note: "N-CSRS p. 9", locked: true },
  { name: "Inspectify (PE + SAFE)", value_k: 5999.96501, note: "Preferred + SAFE" },
  { name: "Promissory Note — Theory Ventures", value_k: 5481.11601, note: "10.0% coupon, matures 4/28/33" },
  { name: "Rhino Labs", value_k: 1414.78316, note: "Series P + D-1A + D-1" },
  { name: "Immuta", value_k: 1021.6, note: "Common" },
  { name: "DittoLive", value_k: 999.99278, note: "Series B" },
  { name: "Omni Analytics", value_k: 1219.917, note: "Series B-1" },
  { name: "Risotto", value_k: 500.43143, note: "Seed 2 + Seed 1" },
  { name: "Luminos", value_k: 363.71146, note: "Seed 2 + Seed 1" },
  { name: "Gumloop", value_k: 67.225, note: "Series A-2" },
  { name: "Other assets less other liabilities", value_k: 5708.14729, note: "Prepaids, deferred offering costs and receivables ($10.86M) less other liabilities ($5.15M); ties to NPORT net assets $809,498,666.89", locked: true },
];

export const VCX_ANTHROPIC_ROW = "Anthropic (co-investment vehicles)";

// Sept 30 net assets at the filed marks (sum of every line).
export function vcxFiledNetAssets() {
  const share = SHARE_DENOMINATED.reduce((s, p) => s + p.shares_k * 1000 * p.mark_pps, 0);
  const dollar = DOLLAR_DENOMINATED.reduce((s, p) => s + p.value_k * 1000, 0);
  const other = OTHER_HOLDINGS.reduce((s, p) => s + p.value_k * 1000, 0);
  return share + dollar + other;
}

// ANT share-equivalents behind the Anthropic vehicles: Sept 30 value ÷ the
// Series H-1 mark per post-split share. Gross of vehicle carry and fees.
export const VCX_ANT_SHARE_EQUIVALENTS =
  (DOLLAR_DENOMINATED.find((p) => p.name === VCX_ANTHROPIC_ROW).value_k * 1000) / ANTHROPIC_MARK_PER_ANT;

// NAV per VCX share with only the Anthropic vehicles following ANT — the same
// rule as /vcx's "Anthropic at live ANT" preset. Everything else (including
// the dollar-denominated SpaceX SPV) stays at the Sept 30 marks.
export function vcxNavPerShareAt({ ant } = {}) {
  const base = vcxFiledNetAssets();
  const anthValue = DOLLAR_DENOMINATED.find((p) => p.name === VCX_ANTHROPIC_ROW).value_k * 1000;
  const scaled = ant > 0 ? anthValue * (ant / ANTHROPIC_MARK_PER_ANT) : anthValue;
  return (base - anthValue + scaled) / (VCX_SHARES_OUTSTANDING_M * 1e6);
}
