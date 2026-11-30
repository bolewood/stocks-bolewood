# Data changelog

Typed entries: **Data update** · **Correction** · **Methodology change** · **Schema change**.

## [1.4.0] - 2026-11-30 (data update: PWRL September 30)

### Data update
- `books/PWRL/2026-09-30__0002052053-26-000008.json`:
  - net assets $718,487,556 (N-PORT-P);
  - NAV $16.65 and company lines from 424B3 `0001213900-26-124625` (Current Portfolio, Sept 30);
  - other net assets $51,996,896 (7.24%);
  - shares 43,152,406 = net assets ÷ NAV.
- `companies.json`: `atoms`, `stoke-space`.

## [1.4.0] - 2026-11-30 (data update: RVI September 30; PIIVX removed)

### Data update
- `books/RVI/2026-09-30__0001193125-26-475951.json`: NPORT-P and N-CSRS `0002085091-26-000018`. Net assets $795,730,942.48; 27,247,215 shares (N-CSRS statement of assets and liabilities; the June 30 book's 27,248,956 was derived from a rounded NAV); NAV $29.20. Lines tie to net assets; liabilities less other assets −$3,896,426.84. The June 30 book's `pendingFiling` is removed.
- `books/PIIVX/` deleted; PIIVX dropped from `BOOK_FUND_ORDER` and `BOOK_PRICE_TICKERS`.
- `companies.json`: `whatnot`, `cognition`.

## [1.4.0] - 2026-11-30 (data update: VCX September 30)

### Data update
- `books/VCX/2026-09-30__0001867090-26-000135.json`: NPORT-P `0001867090-26-000135` and N-CSRS `0001999371-26-026416` (both filed 2026-11-27). Net assets $809,498,666.89; 36,247,380 shares; NAV $22.33. Lines sum to net assets; other assets less liabilities $5,708,147.29 is from NPORT total assets/liabilities and matches the N-CSRS balance sheet. `unknownDilution` true (ATM sales after Sept 30 are not reported). The June 30 book's `pendingFiling` is removed.
- `wrappers/VCX.json`: `shareCount` 36,247,380 (was 35,797,138), `filedNetAssets` $809,498,666.89, `filedNavPerShare` 22.3326. Anthropic `reportedFairValue` unchanged at $173,628,474, now as of Sept 30 (same mark). OpenAI `reportedFairValue` $71,235,882.69 = 8.8% × net assets (was $84,162,466); confidence low.
- `companies.json`: `us-treasury-bill`, `wild-canyons`, `nscale`, `span`, `polymarket`.
- Reference expected results: only VCX rows change, in all four files.

## [1.4.0] - 2026-11-19 (data update: Anthropic IPO priced)

### Data update
- Anthropic priced its IPO at $83.00 on Nov 18, 2026, above the $70–$78 range. Sources: pricing FWP `0001628280-26-074937` and 424B4 `0001628280-26-074944`; press: AP/PBS, TechCrunch, CNN.
- `capitalization.anthropic.ipo` rolls to dataset `424b4`:
  - `ipoPrice` $83.
  - Upsized offering of 980M shares, plus a 147M option.
  - Placement of 313,253,007 Class N at $83.
  - 13,219,642,276 shares outstanding.
  - 18,137,587,875 fully diluted at $83.
  - Net proceeds ~$104.8B.
  - Default `/ai` preset is now the $83 IPO price.
- Reference expected results (current and estimated): the `anthFdShares` and `anthVal` headers, GOOG's per-$100 (its ownership-% leg uses the share count) and the displayed `anthPct` change. Per-$100 for unit and fair-value legs is unchanged. The frozen `s1` files are unchanged.
- `anthropic-investor-day.json`: the IPO pricing fact, share counts, proceeds, a pricing event, pricing confirmed, lock-up schedule confirmed, and the new filings.

## [1.4.0] - 2026-11-18 (correction: VCX Anthropic mark)

### Correction
- `marks.json` `anthropic-vcx-nport-2026-06-30`: VCX's June 30 Anthropic lots are at the Series H-1 price per share ($259.14 Series G-1 × VCX's 2.2729709 lot multiple = $589.02 ≈ $589.0095), not ≈ $527.17.
  - `pricePerShare` 589.0095, `postMoney` $965B, `pricePerShareInferred` true.
  - Replaces the ~$863.7B post-money scaling, which ignored the shares issued between Series G and H and overstated VCX's Anthropic share-equivalents by 11.7% (329,342.96 → 294,781.9 pre-split units).
  - `/ai` VCX Anthropic per $100 falls 10.5% at any price.
  - ESTIMATED VCX NAV no longer marks the leg up to Series H.
  - Reference expected results: only VCX rows change, in all four files.

## [1.4.0] - 2026-11-18 (data update; /book only)

### Data update
- 2026-11-18: DXYZ 9/30 N-PORT; NSLR and RVII 9/30 10-Qs; RVII added; VCX/RVI marked pending.
- DXYZ: no new data. The filed 9/30 N-PORT book (`0000894189-26-030445`) is now the default `/book` column. The 8/13 and 11/04 post-deal books are flagged `estimated` (deals at cost on an older NAV) and stay selectable. Each book also gains a short `shortSource` for the column header.
- NSLR: `data/books/NSLR/2026-09-30__0001493152-26-049893.json` from the 9/30 10-Q (filed 2026-11-04).
  - NAV $12.64 (6/30: $13.44), net assets $334,698,480, 26,473,222 shares.
  - 43 position lines totalling $377,196,404 (112.7% of net assets).
  - Cash $40,853,490, and liabilities less other assets −$83,351,414.
  - Learneo (sold 9/21) and Aventine (sold 7/8) are gone; Hearth adds a common line; Lime is one public common line.
  - No U.S. Treasury bills were held at 9/30. The $24,995,139 in the cash-flow statement is a nine-month purchase that matured in the same period.
- RVII: new fund, `data/books/RVII/2026-09-30__0002131040-26-000013.json` from the 9/30 10-Q (filed 2026-11-12).
  - NAV $23.21, net assets $210,433,394, 9,066,384 shares after the 0.97658 reverse split on 8/14.
  - The 125 SAFE lines (122 companies, $35,610,699) are grouped as `rvii-safes`, plus Limrun preferred $335,004.
  - First American Government Obligations X $180,213,058, and liabilities in excess of other assets −$5,725,367.
- ARKVX: `data/books/ARKVX/2026-07-31__0001213900-26-107607.json` from the audited July 31, 2026 N-CSR (filed 2026-10-07).
  - Net assets $1,184,921,592: 122 investment lines totalling $1,170,865,658, plus other assets in excess of liabilities of $14,055,934.
  - Cross-checked against the July 31 N-PORT (`0000940400-26-036464`, net assets $1,184,177,831). A few public marks differ; the audited N-CSR is used.
  - Anthropic $49,614,780 (4.19%), OpenAI $71,028,518 across four lines (5.99%), SpaceX $100,094,867 (8.45%).
  - `companies.json` adds Alphabet, NVIDIA, Canton Strategic Holdings, K2 Space, SonoThera, Cellares, Wonder, Wayve Technologies and "Life Sciences Inc." (the N-CSR's name for a Series B-1 line the N-PORT leaves unnamed).
  - Next expected: the Oct 31 N-PORT, due Dec 30.
- VCX and RVI keep their 6/30 books, with `pendingFiling` (Q3 NPORT-P due 2026-11-29; CIKs 1867090 and 2085091).
- Every book gains a display `sourceLabel`. `companies.json` adds `rvii-safes`.

## [1.4.0] - 2026-11-16 (data update; schema and methodology version unchanged)

### Data update
- DXYZ rolled to the September 30, 2026 NPORT-P / NPORT-EX (accession `0000894189-26-030445`, EDGAR accepted 2026-11-16 16:36:53) and the 424B3 Supplement No. 2 (`0001575872-26-000797`, accepted 16:45:57). `filedSnapshot`: NAV $38.32, net assets $1,826,366,694 (total assets $1,839,121,226.07 − liabilities $12,754,532.07), investments $1,636,202,778 (cost $1,147,126,181), money market $529,644,689, other assets less liabilities $190,163,916, 47,657,338 shares (no Q3 ATM sales).
- `DXYZ.anthropic`: 386,088 units at $382,879,608.72 ($99.17 per post-split ANT share; 20.96% of net assets). `DXYZ.openai`: 269,016 Goanna 26E units at $226,651,360.32 ($842.52; includes the August 13 lot); PPUs $9,466,554.72. `openai.acquisition` is now the Oct 13 $25.0M Series D; `otherSubsequentPurchases` are the four other post-9/30 deals (Blue Origin via Paladin $25.0M, Varda $24.8M, Together AI $20.0M, Blykalla $17.2M). The August, Fluidstack and Boom SAFE entries are inside the 9/30 schedule and were removed from the subsequent lists so their cost is not deducted twice.
- `capitalization.dxyzOpenaiEntry`: default $842.52 (9/30 Goanna mark), ±25% stresses; the $688.49 June proxy is retired. `anthropic.ipo.scenarioPresets`: added `dxyzSept` ($99.17); `dxyzJune` ($61.04) archived (hidden, kept for history; its citation's FV typo $235,672,115 corrected to $235,671,976.08).
- `data/books/DXYZ`: added `2026-09-30` (NPORT-P) and `2026-11-04` (post-deal, at cost) books. `data/companies.json`: EnduroSat, Synchron, Blue Origin, Varda Space Industries, Together AI, Blykalla.
- `data/private-tape.json`: as of 2026-09-30; Anthropic $382.88M and SpaceX $152.87M (three SPVs + 109,525 direct Class A shares) of $1,636.2M; sleeve weights 71.5% / 28.5% (June 57.7% / 42.3%).
- `data/disclosure.json`: `asOf` 2026-11-16, positions unchanged.
- `app/api/dxyz-history/snapshot.json` refreshed through the 2026-11-16 close. Reference fixtures: current fixtures use the $842.52 entry default; estimated fixtures (including `s1-estimated`) carry a bridge re-based on 9/30 from history captured 2026-11-16. Only DXYZ rows changed in all four expected-results files.

### Methodology change
- DXYZ estimated NAV = 9/30 filed NAV + SPCX moves + ANT re-mark once listed − 2.50%/yr fee on **gross** assets (was net) − other expenses (default 0) + money-market interest (3.78%, balance reduced by post-9/30 deals from their dates). The ATM bridge re-bases on 9/30 and simulates from October 1.
- `/dxyz` Anthropic input is per post-split ANT share; after listing it follows the listed ANT quote, with a Class N / lock-up discount parameter (default 0).
- MWAM VC SpaceX-II's filed $134.17/unit is 2.3% below the bare 10%-carry formula at 9/30; the leg stays anchored to its filed value.

### Correction
- `/dxyz` market price: an August 19 hardcoded fallback ($32.97) could be shown without notice (seen 10/29 while DXYZ traded near $27). `/api/prices` now returns per-ticker `quotes` with `quoteAsOf` and `isFallback`; `/dxyz` shows the quote time and falls back visibly to the last completed close.

## [1.4.0] - 2026-11-10

### Data update
- 2026-11-10: Anthropic, PBC S-1/A No. 2 (accession `0001628280-26-072484`, EDGAR accepted 06:29:24 ET). New `s1a2` dataset in `data/capitalization.json` → `anthropic.ipo`: estimated range `$70.00–$78.00` (midpoint `$74`, Nasdaq `ANT`; cover); 801,351,354 primary + 23,648,646 secondary Class A, 123,750,000 option (p. 19); `$26.0B` concurrent Class N placement (351,351,348 shares at $74, not locked up; p. 19); ~`$84.6B` net proceeds (~`$93.7B` with option; p. 20); 13,086,672,593 outstanding after the offering (p. 20); the full fully diluted table, 18,012,993,381 at $74 (p. 24; treasury method; Amazon rollover notes 1,563,617,444 Class N, p. 172); reserves (p. 23). Run-Rate Revenue ~`$81B` as of Oct 31, 2026, up `$10B` from Sep 30 (p. 202; ~`$71B` at 9/30 is derived).
- 2026-11-02: Anthropic, PBC S-1/A No. 1 (accession `0001628280-26-068676`, EDGAR accepted 09:24:24 ET). Q3'26 revenue `$16,956M`, compute & infrastructure `$9,863M`, GAAP operating loss `$(567)M`, net loss `$(23,291)M` (p. 160); adjusted operating income `$2,463M` (15%) vs Q2 `$2,235M` (19%) (p. 163); 9M'26 revenue `$33,242M`, operating loss `$(1,260)M`, net loss `$(104,039)M` (p. 23); 9M operating cash flow +`$6.6B` (p. 172); cash and equivalents `$95.6B` + short-term investments `$36.3B` = `$131.9B` (p. 10).
- Commitments: S-1/A No. 2 restates S-1/A No. 1. Encoded No. 2: `$900.9B` aggregate, `$451.6B` through 2030, `$70.7B` next 12 months, `$186.2B` terminable or contingent, post-9/30 `$105.7B`, Microsoft ≥ `$47.2B` up to `$49.2B` (pp. 7, 177–179). Superseded No. 1: `$895.4B`, `$447.5B`, `$69.8B`, `$213.8B`, `$100.2B`, Microsoft ≥ `$44.9B` (pp. 6, 173–174); No. 1's ~`$150–175B` variable-payment estimate (p. 174) was removed in No. 2.
- `data/anthropic-investor-day.json`: `filings` with EDGAR acceptance times; S-1/A facts with page citations; `quarterly` table with the Q3'26 column; `s1a1` / `s1a2` chart events; upcoming milestones (S-1/A No. 1 and No. 2 filed; roadshow launched Nov 10, confirmed; pricing Nov 18 / first trade Nov 19, reported (CNBC sources), not confirmed); `lockupSchedule.pricingDate = 2026-11-18` (reported); `thirdPartyValuations` (Damodaran `$1,475,879M`, site conversion on fully diluted; Morningstar `$1.7T`, basis unconfirmed); `openInterestObservations`; `perpBasis` (Entropy docs).
- `data/disclosure.json`: `asOf` 2026-11-10, positions unchanged.

### Methodology change
- Price-first Anthropic scenarios: the input is the ANT price per share (presets $70 / $74 default / $78, Series H $58.90, DXYZ June mark $61.04). Filed-units legs are units × 10 × price; fair-value legs are value ÷ round price × 10 × price; no fully diluted count enters either. Only the GOOG ownership-percentage leg uses the selected share basis.
- Every $T ↔ $/share conversion names its share basis (`outstanding` 13.087B, `fullyDiluted` 18.013B at $74 with the treasury method recomputed at each price, `fullyDilutedWithOption`). Two converted marks never share an axis row unless they share a basis; unstated bases are `unconfirmed`. Enforced in `lib/shareBasis.mjs` and `test/shareBasis.test.mjs`.
- io:ANTH is converted on fully diluted by default (Entropy: "$1 represents $1B of the company's fully diluted valuation"); Polymarket converts on outstanding (its resolution basis), with a Class-A-only caveat ($1.25T → $95.52 vs $168.28).

### Correction
- The Oct 26 per-leg changes were too large. The S-1 default (17,783,660,160 post-split) added the 846,840,960 public-benefit-fund shares on top of a count that already included them; S-1/A No. 2's filed fully diluted count less the new shares is 16,860,290,679. At a fixed $965B, the corrected changes are: DXYZ/SKM × 0.9376 (−6.24%, shipped −11.10%); AGIX/AMZN/ZM/VCX × 0.9717 (−2.83%, shipped −7.87%); ARKVX × 0.8697 (−13.03%, shipped −17.54%). Price-first scenarios make the valuation-to-price step moot. The s1 views stay frozen and reproducible (`reference/s1-*.json`, `?reference=s1`, legacy `anth`/`anthFd` links).

### Schema change
- `schemaVersion` / `methodologyVersion` `1.4.0`. Added `capitalization.anthropic.datasets` (`s1`, `s1a2`), `anthropic.ipo`, `frozenDataset`; scenario inputs `anthPrice` and `anthShareBasis`; investor-day `filings`, `quarterly`, `thirdPartyValuations` (with `basis`), `openInterestObservations`, `perpBasis`; upcoming statuses `"reported (CNBC sources), not confirmed"` and `"confirmed"`; `pageCitation` may cite `S-1/A No. N`. The reference engine still accepts 1.3.0 exports.

## [1.3.0] - 2026-10-26

### Schema change
- Bumped `schemaVersion` and `methodologyVersion` to `1.3.0`.
- Added `shareBasis: "pre-split"`, `splitFactor: 10`, `splitEffectiveDate: "2026-09-17"`, `roundPrices` (`E-1` `$56.09`, `F-1` `$140.97`, `G-1` `$259.14`, `H-1` `$589.0095`, S-1 p. F-47), `presets`, and `superseded` history to `data/capitalization.json`.
- Added `pricePerShare` and `pricePerShareFromMark` to `data/marks.json`.
- Added `s1Facts`, `lockupSchedule`, and `UPCOMING_STATUSES` (`"filed"`, `"expected, not confirmed"`, `"filed terms, pricing date TBD"`) validation in `data/schema/validate.mjs`.

### Methodology change
- Replaced the DXYZ-calibrated Anthropic FD proxy (`1,580,904,637.87`) with the issuer-derived June 30, 2026 fully diluted count from Anthropic, PBC Form S-1 (Reg. No. 333-299633, accession `0001628280-26-067168`, S-1 pp. 13, 144, 236): `1,778,366,016` pre-split (`17,783,660,160` post-split), including `846,840,960` post-split Class N shares contributed to Anthropic Public Benefit Fund, LLC (5% of pre-fund FD `16,936,819,200` post-split / `1,693,681,920` pre-split).
- Normalized all Anthropic `filed-fv-equiv` and `carrying-value-equiv` legs (`AGIX`, `AMZN`, `ARKVX`, `VCX`, `ZM`) onto the same FD share denominator by converting reported fair/carrying value into pre-split share-equivalents at the measurement round's preferred price (`reportedFairValue ÷ roundPricePerPreSplitShare`, S-1 p. F-47) and dividing by the selected FD share count (`= old % × FD_round / FD_now`). At defaults, `DXYZ`/`SKM` change by `× 0.8890 (−11.10%)`, Series H-measured legs (`AGIX`, `AMZN`, `ZM`, and `VCX` scaled from H-1) change by `× 0.9213 (−7.87%)`, and Series G-measured `ARKVX` changes by `× 0.8246 (−17.54%)`.

### Data update
- 2026-10-26: Anthropic, PBC Form S-1 went public on EDGAR at 09:00:11 ET (`0001628280-26-067168`, Reg. No. 333-299633, Nasdaq Global Select ticker `"ANT"`, S-1 p. 20). Encoded S-1 FD share count (`1,778,366,016` pre-split), 10-for-1 split effective 2026-09-17 (S-1 p. 22), preferred round prices (S-1 p. F-47), Class A / Class N / Class F (50.1% vote) / Class T (board majority) conversions (S-1 pp. 20, 309), Google 2026 NPA `14.99%` ownership cap (S-1 p. 169), Amazon convertible note Class N conversion terms (S-1 pp. 20, 165), FY23–H1'26 financials (S-1 pp. 11, 23, 25, 158), Q3/Oct-31 run-rate blanks (S-1 pp. 4, 133, 195), and the three staged lock-up schedules (S-1 pp. 118, 307–309, 318–323).
- 2026-10-26: Updated `data/disclosure.json` (`asOf: "2026-10-26"`, positions unchanged).

## [1.1.0] - 2026-08-30

### Schema change
- Added `filed-units` basis: `filedUnits`, `reportedFairValue`, `fairValueAsOf`, `carriedInterestPct`. No `measurementCompanyMark`. Mark per unit is computed.

### Methodology change
- DXYZ Anthropic/OpenAI look-through is units × price, not FV ÷ a primary-round post-money. The $T IPO slider does not apply to those rows. Per-SPV carry on `/dxyz` SpaceX. ATM accretion-only path calibrated to $30.71 vs filed $34.30.

### Data update
- 2026-08-31: VCX affiliate overhang reconciled via Fundrise Real Estate Interval Fund, LLC Form N-CSRS (accession 0001777677-26-000057) and NPORT-P (0001777677-26-000056): Note 6 confirms $50M initial cost, $192.885M public sales proceeds ($164.114M realized gain), and 1,163,216 shares ($100.537M Level 1 FV at $86.43/share) held at June 30, 2026. Added secondary source to data/wrappers/VCX.json.
- 2026-08-30: DXYZ June 30, 2026 N-CSRS (accession 0001213900-26-095201) and NPORT-P (0000894189-26-024246): shares 47,657,338, net assets $1,634,830,252, investments FV $1,640,039,144 / cost $1,347,802,540. Anthropic Magnitude ANC III 386,088 units / $235,671,976.08. OpenAI Goanna 50,895 / $35,040,868.20. SpaceX three SPVs $173,061,169.35. Private Tape sleeve rolled to those FVs.

## [1.0.0] - 2026-08-19

### Schema change
- Initial public schema (`schemaVersion` 1.0.0): discriminated union on `basis`; `holdingSecurity`, `wrapperType`, and `denominatorType` as separate fields; `sources[]` per field; `sourceClass` primary | secondary.

### Methodology change
- Initial methodology (`methodologyVersion` 1.0.0): FV-equivalent identity vs modeling convention; ARKVX denominator is NPORT-EX TNA; DXYZ OAI I PPUs excluded from IPO scaling; deploy `range` default.
- 2026-08-20: Pre-v0.3 planning documents (`docs/ai-per-dollar-plan.md`) contain superseded figures. They were removed from the published tree in application v0.7.1.0 and are retained in git history for provenance. Cite the dated tag `data-2026-08-19`, not those documents.
- 2026-08-27: Added Private Tape methodology v0.1.0 for DXYZ lead/lag testing against Hyperliquid Anthropic and SpaceX markets. The method uses simple returns, overlapping NYSE-hours windows, no-leakage overnight windows, minimum sample gates, and labels residuals as factor/sentiment residuals rather than NAV premium.
- 2026-08-27: Bumped Private Tape methodology to v0.1.1 and expanded market-structure caveats to describe Entropy as a third-party HIP-3 builder on Hyperliquid. Entropy/Hyperliquid are used only as observable price-discovery inputs, not as recommendations.
- 2026-08-27: Bumped Private Tape methodology to v0.1.2 and schema-tagged Anthropic as private/pre-IPO tape and SpaceX as public-equity/perp tape after the 2026-06-12 SPCX Nasdaq listing. Removed the placeholder fully diluted SpaceX valuation from the app surface.

### Data update
- 2026-08-28: VCX June 30, 2026 NPORT-P (accession 0001867090-26-000109): net assets $776,968,361.92, NAV $21.70/share, 35,797,138 shares (Q2 flows $0). Anthropic remaining lots SaxeCap + AI Access 12 = $173,628,474 at an implied ~$863.7B mark (2.273× vs March 31 remaining lots; HOF AG Follow On exited). OpenAI Quiet OA + HOF AP = $84,162,466, unchanged vs March 31.
- 2026-08-28: DXYZ June 30, 2026 snapshot from the Aug 28 424B3 (accession 0001575872-26-000624): NAV $34.30, approximate $1.64B portfolio, Anthropic 14.4% ($236.16M, Series H mark), OpenAI equity 2.1% ($34.44M), PPUs 0.5% excluded. Filed Q2 ATM 17,191,674 shares already in the baseline. Subsequent $150M OpenAI purchase (2026-08-13) on ESTIMATED only.
- 2026-08-28: Private Tape sleeve rolled to the same June 30 weights: Anthropic 14.4% and SpaceX 10.5%, normalized to approximately 58% / 42%.
- 2026-08-27: Added `data/private-tape.json` with the initial two-asset modeled DXYZ sleeve: Anthropic 18.1% filed weight and SpaceX 14.4% filed weight, normalized to approximately 56% / 44% inside the Private Tape index. Added a machine-readable manifest and CSV/JSON export paths for aligned derived samples.
- 2026-08-26: ZM Anthropic preferred carrying value $3,134.5M as of 2026-07-31 (10-Q accession 0001585521-26-000121), marked to Series H. Cover-page share count 291,783,711 as of 2026-08-14. Prior snapshot used $1,266.9M / Series G as of 2026-04-30.
- Snapshot of 11 wrappers and Anthropic/OpenAI marks as used on stocks.bolewood.com v0.7.0.0 (2026-08-19).
