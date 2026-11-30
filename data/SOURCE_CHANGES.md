# Source changes — November 30, 2026 (VCX 9/30), November 19, 2026 (Anthropic IPO priced at $83, 424B4), November 18, 2026 (VCX Anthropic mark correction), November 16, 2026 (DXYZ 9/30 roll), November 10, 2026 (methodology 1.4.0), October 26, 2026 (1.3.0) & September 5, 2026 (1.2.0)

## VCX September 30, 2026 — NPORT-P and semi-annual N-CSRS — November 30, 2026

NPORT-P [`0001867090-26-000135`](https://www.sec.gov/Archives/edgar/data/1867090/000186709026000135/xslFormNPORT-P_X01/primary_doc.xml) and N-CSRS [`0001999371-26-026416`](https://www.sec.gov/Archives/edgar/data/1867090/000199937126026416/vcx-ncsrs_093026.htm), both filed Nov 27, 2026. The N-CSRS is the semi-annual report for April 1 – Sept 30; the fiscal year still ends March 31.

| Record | Evidence | Change & superseded figure |
| --- | --- | --- |
| `wrappers/VCX.shareCount` | N-CSRS p. 9; Note 4; NPORT B.6 | 36,247,380 (450,242 ATM shares in September at $30.70). **Supersedes** 35,797,138. |
| `wrappers/VCX.filedNetAssets` / `filedNavPerShare` | NPORT Part B; N-CSRS p. 9 | $809,498,666.89 / $22.33. **Supersedes** $776,968,361.92 / $21.70. |
| `wrappers/VCX.anthropic` | NPORT schedule; N-CSRS p. 8, Note 11 | $173,628,474 unchanged (SaxeCap VIII + AI Access 12; cost unchanged). As-of moves to Sept 30; mark unchanged (Series H-1). |
| `wrappers/VCX.openai` | N-CSRS p. 8; NPORT schedule | $71,235,882.69 = 8.8% × net assets, via AI-LLM, LLC ($74,505,000). **Supersedes** $84,162,466 (Quiet OA Access + HOF Capital AP Growth, both gone). |
| `books/VCX` (new 9/30 column) | NPORT Parts B–C; N-CSRS p. 9 | 73 lines → 44 rows; ties to net assets. |


## Anthropic IPO priced at $83 — 424B4 and pricing FWP — November 19, 2026

Pricing FWP ([`0001628280-26-074937`](https://www.sec.gov/Archives/edgar/data/2130357/000162828026074937/anthropicpbc-fwppricing.htm), accepted Nov 18, 9:33:07 PM ET) and 424B4 ([`0001628280-26-074944`](https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm), accepted Nov 19, 6:05:50 AM ET). Press: [AP via PBS](https://www.pbs.org/newshour/economy/anthropic-prices-its-ipo-at-83-per-share-valuing-the-ai-giant-at-1-5-trillion), [TechCrunch](https://techcrunch.com/2026/11/18/anthropic-reportedly-prices-ipo-at-83-a-share-above-projected-range/), [CNN](https://www.cnn.com/2026/11/18/investing/anthropic-ipo-price-stock).

| Record | Evidence | Change & superseded figure |
| --- | --- | --- |
| `capitalization.anthropic.ipo.ipoPrice` | FWP; 424B4 cover | New: $83.00, priced Nov 18, trade Nov 19, settle Nov 20; $82.43878 to underwriters. `priceRange` $70–$78 kept as history. |
| `ipo.offering` | 424B4 p. 20 | 956,351,354 primary + 23,648,646 secondary = 980,000,000; option 147,000,000; $81.34B. **Supersedes** 825,000,000 / 123,750,000 (S-1/A No. 2 p. 19). |
| `ipo.concurrentPlacement` | 424B4 p. 20; FWP | 313,253,007 Class N at $83 (Google and NVIDIA 120,481,927 each; AMD 30,120,481; Broadcom, Micron, Microsoft 12,048,192 each; TSMC Partners 6,024,096). `sharesAtMidpoint` (351,351,348 at $74) kept for history. |
| `ipo.outstandingAfterOffering` | 424B4 pp. 20–21 | 13,219,642,276 (13,366,642,276 with option). **Supersedes** 13,086,672,593. |
| `ipo.fullyDilutedTable` | 424B4 p. 26 | 18,137,587,875 at $83 (Class A 7,585,256,149 · Class N 7,766,496,616 · options 1,712,133,811 · RSUs 1,073,701,297 · T/F 2); treasury reduction 62,208,882; rollover notes 1,547,676,309; notes converting at IPO 292,768,653 for $612.7M. **Supersedes** 18,012,993,381 at $74. |
| `ipo.netProceedsUsd` | 424B4 p. 21 | ~$104.8B (~$117.0B with option) at $83. **Supersedes** ~$84.6B / ~$93.7B at $74. |
| `ipo.scenarioPresets` | FWP | New default preset "IPO price $83"; $74 midpoint no longer default. |
| `anthropic-investor-day.json` | as above | Pricing fact, share counts, proceeds, pricing event, upcoming items, lock-up status (confirmed), filings (S-1/A No. 3, FWP, 424B4). Lock-up day offsets and percentages unchanged; tranche share counts restated by class in the 424B4 (not stored). |

## Correction: VCX Anthropic per-share mark — November 18, 2026

| Record | Evidence | Change & superseded figure |
| --- | --- | --- |
| `marks.json` `anthropic-vcx-nport-2026-06-30` | VCX March 31 and June 30 NPORT lot values (SaxeCap Advisors VIII, AI Access 12: common 2.2729709× multiple); S-1 p. F-47 Series G-1 $259.14, Series H-1 $589.0095 | The multiple applies per share: $259.14 × 2.2729709 = $589.02, the Series H-1 price within the G-1 price's cent rounding. Now `pricePerShare: 589.0095`, `postMoney: $965B`, `pricePerShareInferred: true`. **Supersedes** `postMoney` $863,728,942,543.80 with `pricePerShareFromMark` scaling (≈ $527.17/pre-split share), which applied the multiple to the $380B post-money and ignored the shares issued between Series G and H (1,466.39M → 1,638.34M FD). |
| `VCX` Anthropic leg | as above | Share-equivalents 294,781.9 pre-split units (2.95M ANT shares). **Supersedes** 329,342.96 (−10.5%; the old figure was 11.7% too high). At $74 fully diluted and the frozen $39.78 price, Anthropic per $100 is $15.32 (was $17.11). ESTIMATED VCX NAV $21.71 (was $22.28): the June mark is already the Series H price, so rolling to Series H no longer marks it up. |

## Destiny Tech100 (DXYZ) September 30, 2026 filings — November 16, 2026

NPORT-P ([XML](https://www.sec.gov/Archives/edgar/data/1843974/000089418926030445/primary_doc.xml), [schedule of investments](https://www.sec.gov/Archives/edgar/data/1843974/000089418926030445/destiny4.htm), `0000894189-26-030445`, accepted 2026-11-16 16:36:53, period 2026-09-30) and 424B3 Supplement No. 2 ([EDGAR](https://www.sec.gov/Archives/edgar/data/1843974/000157587226000797/dxyz106_424B3.htm), `0001575872-26-000797`, accepted 2026-11-16 16:45:57). Acceptance times are the "Accepted" field on each `-index.htm`. The schedule was parsed from the filing; the 55 XML lines sum to $1,636,202,777.61.

| Record | Evidence | Change & superseded figure |
| --- | --- | --- |
| `wrappers/DXYZ.json` `filedSnapshot` | NPORT-P fundInfo; NPORT-EX totals; 424B3 NAV and ATM | NAV $38.32, net assets $1,826,366,694, investments $1,636,202,778 (cost $1,147,126,181), shares 47,657,338 (no Q3 ATM). **Supersedes** the June 30 N-CSRS ($34.30, $1,634,830,252). |
| `DXYZ.anthropic` | Magnitude ANC III 386,088 units, valUSD $382,879,608.72 | $99.17 per ANT share. **Supersedes** $235,671,976.08 ($61.04). |
| `DXYZ.openai` | Goanna 26E 269,016 units, $226,651,360.32; DXYZ OAI I $9,466,554.72 | $842.52/unit, August lot inside. **Supersedes** 50,895 units / $35,040,868.20 and the $150M August acquisition entry. |
| `DXYZ.openai.acquisition`, `otherSubsequentPurchases` | 424B3 Portfolio Deployment Update (as of Nov 4) | Five deals, $112.0M at cost. **Removes** Fluidstack ($15.0M) and Boom SAFE ($4.0M) from the subsequent list (now in the schedule at $15,000,068 and $4,000,000). |
| `lib/dxyzHoldings.mjs` SpaceX | SpaceX I 607,877 / $91,704,324.22; MWAM 172,558 / $23,152,698.91; Snowpoint 2.6 142,430 / $21,486,989.80; direct Class A 109,525 / $16,522,941.50 | In-kind distribution of 109,525 shares (−67,798 SpaceX I, −41,727 MWAM; cost $1,670,368 moved). |
| `capitalization.dxyzOpenaiEntry` | 9/30 Goanna mark | $842.52 default. **Supersedes** $688.49. |

### Figures in the update request that differ from the filing

- OpenAI per-unit mark: $226,651,360.32 ÷ 269,016 = **$842.52**, not $842.53.
- "Other Cash & Cash Equivalents" ($190,163,916 in the request) is the schedule's *other assets less liabilities*; gross cash outside investments is $200,111,559.36 (NPORT-P `cshNotRptdInCorD`), less liabilities $12,754,532.07, plus other assets $2,806,889.10. The 424B3's 10.9% is computed on its ~$1.84B portfolio including cash.
- MWAM's $23.15M is reproduced by anchoring to the filed value; the bare 10% carry formula gives ≈$23.70M (see METHODOLOGY).
- The 10/9 proxy record-date share count cited in the request was not checked against a proxy filing; the 47,657,338 count rests on the 424B3 (no Q3 ATM sales) and NAV arithmetic.

---

## Anthropic S-1/A No. 1 and No. 2 — November 2 and 10, 2026 (v1.4.0)

S-1/A No. 1 ([EDGAR](https://www.sec.gov/Archives/edgar/data/2130357/000162828026068676/anthropicpbc-sx1ax1.htm), `0001628280-26-068676`, accepted 2026-11-02 09:24:24 ET) and S-1/A No. 2 ([EDGAR](https://www.sec.gov/Archives/edgar/data/2130357/000162828026072484/anthropicpbc-sx1ax2.htm), `0001628280-26-072484`, accepted 2026-11-10 06:29:24 ET). Acceptance times are the "Accepted" field on each filing's `-index.htm`.

| Record | Evidence | Change & superseded figure |
| --- | --- | --- |
| `capitalization.json` (`anthropic.ipo`, dataset `s1a2`) | S-1/A No. 2 cover, pp. 13, 19–20, 22–24, 172 | Range $70.00–$78.00; offering, option and placement; 13,086,672,593 outstanding; fully diluted table 18,012,993,381 at $74; reserves. **Supersedes** the S-1 derived June 30 count 1,778,366,016 pre-split (kept as frozen dataset `s1`). |
| `reference/fixtures.json`, `estimated-fixtures.json` | — | Price-first: `anthPrice: 74`, `anthShareBasis: "fullyDiluted"`. The previous fixtures are kept as `reference/s1-*.json` and reproduce their old rows exactly. |
| `anthropic-investor-day.json` (`s1Facts`, `quarterly`) | S-1/A No. 1 pp. 10, 23, 158, 160, 163, 172; S-1/A No. 2 pp. 7, 11, 19–20, 22, 24, 177–179, 202 | Q3'26 column, run-rate ($81B Oct 31), price range, share counts, proceeds, cash ($131.9B), commitments ($900.9B, No. 2). **Supersedes** the S-1 "Run-Rate Revenue & Q3 blanks" card and the FT's Q3 $16.8B and $1.70 per compute dollar (filed $16,956M and $1.72). No. 2 commitments **supersede** No. 1's $895.4B set. |
| `anthropic-investor-day.json` (`upcoming`, `events`, `lockupSchedule`) | EDGAR indexes; Anthropic roadshow post; CNBC (Nov 10) | S-1/A No. 1 and No. 2 filed (with acceptance times); roadshow launched (confirmed); pricing Nov 18 / first trade Nov 19 (reported, CNBC sources, not confirmed); `pricingDate: "2026-11-18"`. **Removed** the "expected week of Nov 9 / 135-day staleness" inference. |
| `anthropic-investor-day.json` (`thirdPartyValuations`) | Damodaran blog (Oct 28, Nov 3); Morningstar AU edition (Nov 10) | Reference marks with explicit basis: Damodaran fully diluted (site conversion), Morningstar unconfirmed. |
| `anthropic-investor-day.json` (`perpBasis`) | docs.entropy.io | io:ANTH is quoted on fully diluted valuation and converts in place at listing. |

### Page citations that differ from the request

The request's S-1/A No. 1 page numbers were one page high against the printed pages (checked against the table of contents: Capitalization p. 127): Q3 statement p. 160 (not 161); adjusted operating income p. 163 (not 164); its definition p. 158 (not 159); 9M summary p. 23 (not 24); operating cash flow p. 172 (not 173); commitments summary p. 6 (not 7) and MD&A pp. 173–174 (not 174–175); cash p. 10 (S-1/A No. 2 prints it on p. 11). In S-1/A No. 2 the run-rate sentence is on p. 202 (not 203). The RSUs whose service vesting moves to November 19, 2026 are 101,333,940 gross / 49,754,965 net after withholding (S-1/A No. 2 p. 22), not ~67M.

---


## Anthropic Form S-1 update — October 26, 2026 (v1.3.0)

Anthropic, PBC's Form S-1 (Reg. No. 333-299633, accession `0001628280-26-067168`, [EDGAR filing](https://www.sec.gov/Archives/edgar/data/2130357/000162828026067168/anthropicpbc-sx1.htm)) went public on October 26, 2026 at 09:00:11 ET. It replaces the pre-S-1 Anthropic FD calibration proxy and SKM rounding cross-checks with primary issuer disclosures:

| Record | Observed S-1 evidence | Change & superseded pre-S-1 assumption |
| --- | --- | --- |
| `capitalization.json` (`anthropic`) | S-1 pp. 13, 20, 22, 24, 144, 236, F-47 | `defaultShares = 1,778,366,016` pre-split (`17,783,660,160` post-split) as of June 30, 2026, derived from the `846,840,960` post-split Class N contribution (5% of pre-fund FD `16,936,819,200`) to Anthropic Public Benefit Fund, LLC (`lowShares = 1,693,681,920` ex-fund; `highShares = 1,814,000,000` +one future 2% milestone issuance). Added `splitFactor: 10` (10-for-1 forward split effective 2026-09-17, S-1 p. 22) and `roundPrices` (E-1 `$56.09`, F-1 `$140.97`, G-1 `$259.14`, H-1 `$589.0095`, S-1 p. F-47). **Superseded:** DXYZ-calibrated proxy `1,580,904,637.87` and SKM 0.15%–0.25% cross-checks (`1,544,132,000` / `1,930,165,000` / `2,573,553,333.33`), retained in `anthropic.superseded`. |
| `marks.json` (`anthropic`) | S-1 p. F-47 preferred stock table | Added `pricePerShare: 259.14` to `anthropic-series-g` (1,466.39M implied pre-split FD at $380B) and `pricePerShare: 589.0095` to `anthropic-series-h` (1,638.34M implied pre-split FD at $965B). Added `pricePerShareFromMark: "anthropic-series-h"` to `anthropic-vcx-nport-2026-06-30` (`$589.0095 × 863.729/965 ≈ $527.19/pre-split share`). |
| `DXYZ` Anthropic leg | S-1 pp. 13, 20, 22, 309 | `386,088` Magnitude ANC III units remain pre-split Series B preferred equivalents; noted that Series B preferred converts to non-voting, unlisted Class N common stock (convertible to Class A on a qualifying transfer, S-1 pp. 20, 309). Default look-through changes by `× 0.8890 (−11.10%)`. |
| `SKM` Anthropic leg | S-1 pp. 13, 289–290 | `3,860,330` pre-split shares unchanged (`0.217%` of S-1 FD `1,778,366,016`, matching DART's rounded `0.2%`). Noted that SKM is not named in the S-1 beneficial ownership table (below 5% threshold, pp. 289–290). Default look-through changes by `× 0.8890 (−11.10%)`. |
| `AGIX`, `AMZN`, `ZM` Anthropic legs | S-1 pp. 13, 20, 165, 289–290, F-47 | Converted to share-equivalents at Series H-1 `$589.0095/pre-split share` and divided by S-1 FD (`× 1,638.34M / 1,778.37M = × 0.9213`, `−7.87%`). AMZN notes convert into Class N at IPO up to ownership cap, remainder quarterly afterwards or cash at maturity (S-1 pp. 20, 165); S-1 FD assumes full Amazon Note conversion (S-1 p. 13). ZM is not named in the S-1 ownership table (pp. 289–290). |
| `ARKVX` Anthropic leg | S-1 pp. 13, 20, F-47 | Converted to share-equivalents at Series G-1 `$259.14/pre-split share` and divided by S-1 FD (`× 1,466.39M / 1,778.37M = × 0.8246`, `−17.54%`). Noted that Series C-1 converts into voting Class A common stock (S-1 p. 20). |
| `VCX` Anthropic leg | S-1 pp. 13, F-47 | Converted to share-equivalents using Series H-1 `$589.0095` scaled by `863.729B / 965B` (`≈ $527.19/pre-split share`) as an explicit assumption (`× 0.9213`, `−7.87%`), flagged `EST. ROUND PPS` in UI. |
| `GOOG` Anthropic leg | S-1 pp. 169, 289–290 | Updated ownership cap from `15%` to `14.99%` of outstanding capitalization (post-money, as-converted) under the Google 2026 NPA (S-1 p. 169). Retained `≤14%` (`historical`, not scaled by FD); non-voting Class N holdings are omitted from the S-1 beneficial ownership table (pp. 289–290). |
| `anthropic-investor-day.json` | S-1 pp. 4, 11, 13, 20, 22–25, 118, 133, 144, 158, 165, 168–169, 195, 236, 289–290, 307–309, 318–323, F-47 | Added `s1Facts`, `lockupSchedule`, `s1Public` chart event (`2026-10-26T13:00:11Z`), updated `upcoming`, and marked overlapping Oct 14 FT press figures (`Q1 $4,731M`, `Q2 $11,555M`, H1/Q2 operating income) as superseded in part by the S-1. |

---

## September 5, 2026 (methodology 1.2.0)

This records the evidence checked for methodology 1.2.0 and the distinction between observations and assumptions.

| Record | Observed evidence | Change |
| --- | --- | --- |
| DXYZ | [June 30 N-PORT, filed August 28](https://www.sec.gov/Archives/edgar/data/1843974/000089418926024246/xslFormNPORT-P_X01/primary_doc.xml); [N-CSRS](https://www.sec.gov/Archives/edgar/data/1843974/000121390026095201/ea0302101-01_ncsrs.htm) | Keep 386,088 Anthropic equivalents / $235,671,976.08 and 50,895 OpenAI equivalents / $35,040,868.20. Keep 47,657,338 wrapper shares. Revalue using an adjustable FD assumption; correct the N-CSRS publication date to August 28. |
| DXYZ August purchase | [424B3, Portfolio Deployment Update](https://www.sec.gov/Archives/edgar/data/1843974/000157587226000624/dxyx104_424b3.htm) | August 13 $150M Class A Common purchase through Goanna, funded with existing cash. Cost is filed; quantity and entry price are unknown. Separate from June preferred and ATM deployment. |
| VCX | [June 30 N-PORT](https://www.sec.gov/Archives/edgar/data/1867090/000186709026000109/xslFormNPORT-P_X01/primary_doc.xml); [schedule](https://www.sec.gov/Archives/edgar/data/1867090/000186709026000109/04400.htm) | Anthropic $173,628,474; OpenAI $84,162,466; net assets $776,968,361.92. The 35,797,138 shares are carried forward from March N-CSR/A with June zero-flow support. Estimated mode retains the June 30 share-count date. |
| SKM | [DART half-year report, August 13](https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20260813001728), XII.3 detailed investments and I.4 shares | Beginning 3,703,141 Anthropic shares + 157,189 acquired = 3,860,330 ending. Investment KRW139,925M; ending book value KRW3,505,017M. Printed ownership 0.2% is rounded. Ordinary outstanding 214,790,053 issued − 1,732,142 treasury = 213,057,911. |
| SKM ADS ratio | [2025 20-F cover, filed April 29, 2026](https://www.sec.gov/Archives/edgar/data/1015650/000119312526188763/d78252d20f.htm) | Retain 5 ordinary : 9 ADS. Derive the exact equivalent 383,504,239.8; don't store rounded ADS counts. |
| SKM treasury authorization | [August 27 6-K](https://www.sec.gov/Archives/edgar/data/1015650/000119312526369444/d93094d6k.htm) | 1,061 shares authorized for disposal August 28–September 30. Authorization is not completion; no premature denominator adjustment. |
| SFTBY | [Q1 financial report, August 6](https://group.softbank/media/Project/sbg/sbg/pdf/ir/financials/financial_reports/financial-report_q1fy2026_01_en.pdf); [Vision Funds presentation, slide 10](https://group.softbank/media/Project/sbg/sbg/pdf/ir/presentations/2026/investor-svf_q1fy2026_01_en.pdf) | 5,711,848,120 issued − 12,798,731 treasury = 5,699,049,389 ordinary. Preferred and common exposure; April and July $10B installments complete, October $10B scheduled. Approximately 13% includes the future installment. July 31 cost/value $55B/$100B are rounded. |
| SFTBY ADS ratio | [Citi notice](https://depositaryreceipts.citi.com/adr/guides/bookPdf.aspx?cusip=83404D109&effectDt=2025-12-17&secId=SFTBY) | ORD:DR 1:2. Derive 11,398,098,778 equivalent ADSs. |
| AMZN | [June 10-Q](https://www.sec.gov/Archives/edgar/data/1018724/000101872426000026/amzn-20260630.htm) | Distinguish June $28.7B funded from the post-quarter $21.3B. The $50B total is a subsequent-event amount, not the June balance. Exact completion day remains undisclosed. |
| ARKVX | [April 30 issuer schedule](https://assets.ark-funds.com/media-12243148-2a3e-4996-9763-260f93905eb9/867a89f5-7ecf-4628-8f53-99b9abfaa571/ARK%20Venture%20Fund%20Schedule%20Of%20Investments%2004.30.26.pdf) | Pin the dated schedule supporting the FV observations and $871,119,657 TNA. Matching the Anthropic mark to Series G is explicitly an assumption. |
| MSFT / NVDA Anthropic | [Issuer partnership announcement](https://www.anthropic.com/news/microsoft-nvidia-anthropic-announce-strategic-partnerships); [Series G](https://www.anthropic.com/news/anthropic-raises-30-billion-series-g-funding-380-billion-post-money-valuation) | Primary evidence of commitments replaces secondary-only references. Series G includes a portion, but the allocation/ownership is undisclosed; leave these legs unquantified. |

The SEC submissions indexes for CIK 1843974 and 1867090 were checked again on September 5. The latest NPORT-Ps remain the June 30 reports filed August 28. The August DXYZ purchase was already disclosed separately from the N-PORT; the correction models its units and uncertainty, rather than adding a second $150M balance.

## Assumptions that remain unresolved

- **OpenAI FD shares:** OpenAI still lacks a public S-1 cap table; its default (`1,237,484,749`) calibrates DXYZ marks against [OpenAI's $852B primary](https://openai.com/index/accelerating-the-next-phase-ai/). OpenAI stress bounds do not claim evidence about a foundation stake or option pool. (Anthropic's FD share count is now primary S-1 data as of June 30, 2026; see above.)
- **August entry:** full-precision June preferred mark gives 217,867.033328815 estimated August common equivalents. Independent, adjustable entry price; ±25% presets are sensitivity choices. Actual acquisition units are not public in the examined evidence.
- **SKM rounding (superseded as FD cross-check on 2026-10-26):** SKM's `3,860,330` pre-split shares ÷ `1,778,366,016` S-1 FD shares = `0.2171%`, which rounds to DART's printed `0.2%`. The old 0.15%–0.25% cross-checks (`1,544.1M`–`2,573.6M`) are archived in `capitalization.json` `anthropic.superseded`.
- **VCX marks:** Anthropic's ~$863.729B is an inferred scaling denominator (`$589.0095 × 863.729/965 ≈ $527.19/pre-split share`). The inherited OpenAI $850B denominator lacks an archived Hiive observation. The June filing verifies fair values, not that denominator; it is labeled an unverified assumption.
- **Older source mappings:** GOOG's precise historical court exhibit, AGIX's August 18 holdings/share-count archive and ARKVX's July 31 Class D share-count archive are not pinned. Locator URLs and `verificationStatus: unverified` are retained visibly. Some publication dates remain null rather than invented. MSFT/NVDA retain dated historical denominator observations; a link repair is not a claim they are the latest filings.

## Verification

The numerical matrix tests both holdings modes and cash/pro rata/range, all 11 symbols, each valuation independently, 10% dilution, FD changes, acquisition-price changes, preserved observations, excluded PPUs, and export tampering. Fixtures freeze prices separately from dataset dates and preserve the complete ATM bridge. The application uses the same unit identities; the independent raw-data calculator checks the resolved fund arithmetic. Browser reference URLs make comparison at identical inputs explicit.

## SoftBank SOTP follow-up — September 5, 2026

The `/sftby` audit replaces the $840B anchor and cost-ratio ownership with the shared $852B / pro forma 13% inputs or an explicit July FV proxy. It preserves the reported SVF2 NAV and applies an incremental OpenAI bridge with a separately labeled management-allocation sensitivity. `/ai` continues to display gross fund exposure; its notes now explain why that is not shareholder net ownership. Source-linked subsequent events, unreconciled net cash flows, tax-basis uncertainty and exact equations are documented in [SFTBY_METHODOLOGY.md](./SFTBY_METHODOLOGY.md). Numerical `/ai` reference results are unchanged.

## DXYZ NAV follow-through — September 5, 2026

The `/dxyz` page previously mentioned the August OpenAI purchase but retained only June equity units and all June cash. It now consumes the same raw observations, purchase record and estimated entry-price model as `/ai`; the purchase is a separate estimated-unit lot and its cost is deducted once. Rechecked the [August 28 424B3 Portfolio Deployment Update](https://www.sec.gov/Archives/edgar/data/1843974/000157587226000624/dxyx104_424b3.htm): all three purchases were funded from existing cash. Added the July 16 $15M Fluidstack and August 4 $4M Boom SAFE observations to `otherSubsequentPurchases`, with dates, source and explicit cost valuation assumptions. No new OpenAI quantity, transaction price or FD count was disclosed. `/ai` reference results are unchanged.
