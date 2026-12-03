# Changelog

## [0.26.1.0] — 2026-12-03

- `/spread` options, checked against IBKR on Dec 3:
  - **Put-call parity spot.** Implied vols are now priced off the spot implied by put-call parity for each expiry. It is the median of C − P + K·e^(−rT) at the three strikes nearest spot, using only quotes within 15% of mid.
    - Before, IVs were priced off Nasdaq's last trade, which is out of step with the delayed option quotes (and carries borrow cost). That put ANT calls about 5 vol points above puts at the same strike.
    - ANT Jan 15 $115/$120/$125 IVs now match IBKR within about 0.5 vol points, and deltas within about 0.01.
    - Wide DXYZ and VCX markets still use the last trade. The chart tooltip shows which spot was used.
  - **Nasdaq flaps.** For a minute or two at a time, Nasdaq answers "Options are not available for this symbol" with no rows. The fetcher now treats that as transient and retries: 3 tries in the page route, 6 over about 95 seconds in the snapshot job. If Nasdaq ever returns fewer rows than `totalRecord`, the rest is fetched by offset.
  - **Snapshot schedule.** The snapshot runs at 15:30 and 15:45 ET. Per ticker, a same-day rerun replaces the earlier capture only if it has at least as many mid-priced ATM IVs. A flap, or a run after quotes go blank, never overwrites better data.

## [0.26.0.0] — 2026-12-02

- New `/spread` page: a monitor for ANT, SPCX, DXYZ and VCX now that all four trade (header link "Spread").
  - **01 Look-through discounts.** DXYZ and VCX NAV at every 30-minute bar since ANT's first trade (Nov 19), with ANT and SPCX at that bar's price. DXYZ uses the `/dxyz` ledger plus the ATM bridge as of each day; VCX uses the `/vcx` ledger with the Anthropic vehicles × ANT ÷ $58.90. Shows each discount, the DXYZ − VCX discount spread, and z-scores vs the last 5 sessions or since listing (N shown). Also ANT $ per $100 of each fund and NAV-neutral hedge ratios.
  - **02 Residual tape.** Each fund's 30-minute returns regressed on ANT and SPCX; the last-session and 5-session unexplained move with z, the cumulative residual, correlation matrices (intraday since ANT, daily per pair, 60-day ex-ANT) and realized vols, all with N.
  - **03 Options.** Nasdaq delayed chains: ATM IV by expiry with bid→ask IV whiskers, 30-day IV vs 20-day realized, and the premium per $1 of ANT delta-notional through DXYZ, VCX and ANT ATM calls (NAV look-through or empirical price beta).
- New APIs: `/api/spread` (Yahoo bars → discounts, residuals, correlations, vols) and `/api/option-chains` (Nasdaq chains → Black-Scholes IVs, deltas, per-expiry summaries).
- Daily option snapshot job: a private Vercel Schedule function (`option-snapshot`, 3:30 pm ET weekdays) stores derived per-expiry stats in private Vercel Blob. It no-ops until a Blob store is connected.
- The VCX holdings ledger moved from `components/VCXNAVFinder.jsx` to `lib/vcxNav.mjs` (no value changes) so `/vcx` and `/spread` share it.

## [0.25.1.1] — 2026-12-01

- `/dxyz` map footer and card note: Ferox Games B.V. (formerly Get Wrecked B.V.) is General Intuition's earlier Dutch entity, per PitchBook. The footer also cites the Medal spin-out (TechCrunch, Oct 16, 2025). This replaces the "destiny.xyz calls it" hedge. Copy only.

## [0.25.1.0] — 2026-12-01

- `/dxyz` portfolio map now has two views, and cash and the long tail are shown by default.
  - **As reported · 9/30** is each position's % of Sept 30 net assets at filed marks: the basis destiny.xyz uses for its Top 10, adding up to 100%. The top 10 names and order match the site. The one-decimal weights match too, except Anthropic (20.96%; the site shows 20.9%) and SpaceX (8.37%; the site shows 8.3%).
  - **Per $100 · today** sizes tiles by today's values (live ANT/SPCX, sliders, ATM bridge) as $ of NAV per $100 of DXYZ. The map is drawn to scale against a dashed "$100 you paid" line, so a discount runs past it and a premium stops short. The header compares, e.g. "Anthropic is 35.1% of what you paid, vs 21.0% of reported NAV."
  - The 1.4% Hexagon Master LLC – Series 1 position (filed as Ferox Games B.V. Series F preferred) is labelled General Intuition, as on destiny.xyz.

## [0.25.0.0] — 2026-12-01

- `/dxyz` portfolio map follows the calculator. Tiles are built from the NAV ledger (`lib/dxyzMap.mjs`), so the PPS and MOIC inputs, live ANT and SPCX, the post-9/30 deals and the ATM bridge all resize them. Before, it was a hard-coded Oct 1 snapshot (June 30 baseline: Anthropic $236M, cash $771M). Tiles sum to the bridge's pro forma net assets. New toggle: **Fund $M / Per $100 of DXYZ**. Per-$100 value = position ÷ shares ÷ DXYZ price × 100, using the bottom bar's shares and price, so the total equals NAV ÷ price × 100 (e.g. "$100 of DXYZ at $25.84 buys $150.96 of NAV"). OpenAI combines the equity SPV, the Oct 13 Series D lot and PPUs. Positions added after the Oct 1 chart capture show grey with no chart. Notice.co colors and charts stay a dated Oct 1 layer (`lib/dxyzChartMeta.mjs`).

## [0.24.2.0] — 2026-11-30

- `/book`: PWRL rolls to September 30, 2026, its fiscal year end. Net assets are $718.5M from the N-PORT-P (`0002052053-26-000008`). NAV is $16.65, up from $16.21 at June 30, per the Nov 30 424B3 and results release. Company fair values come from the 424B3 portfolio table: 19 companies, $666.5M. New: Atoms (CSS Solutions) $33.4M and Stoke Space $19.9M. Figma exited. OpenAI rose to $101.1M from $46.9M, and Kalshi to $66.6M from $37.9M. SpaceX fell to $147.0M from $189.5M after sales. The share count is still net assets ÷ NAV until the audited N-CSR prints it.

## [0.24.1.0] — 2026-11-30

- `/book`: RVI rolls to its September 30, 2026 filings (NPORT-P `0001193125-26-475951` and semi-annual N-CSRS `0002085091-26-000018`, filed Nov 24). Net assets $795.7M, 27,247,215 shares, NAV $29.20 (was $25.02 at June 30). No share issuance or redemptions. New positions: Crusoe, Whatnot, Cognition and Erebor, funded from the money-market fund ($220.1M → $125.1M). Revolut marked up 1.44× and Mercor 1.67×.
- `/book`: PIIVX removed (its book file, column and price fetch).

## [0.24.0.0] — 2026-11-30

- VCX rolls to its September 30, 2026 filings (NPORT-P and the semi-annual N-CSRS, both filed Nov 27): net assets $809.5M, NAV $22.33, 36,247,380 shares. The 450,242 new shares came from a Jefferies at-the-market program in September, sold at $30.70, above NAV.
- Anthropic is unchanged at $173.6M (21.4% of net assets, Series H-1 mark, $58.90 per ANT share). Nothing was sold from the two remaining vehicles. The "VCX sold Anthropic" story traces to a third vehicle that left between March 31 and June 30, already reflected here; no filing gives its price. The IPO is a subsequent event, not in the September 30 NAV.
- OpenAI is now held through AI-LLM, LLC: about $71.2M (8.8% of net assets, rounded) vs $84.2M in two vehicles at June 30. The filings don't explain the change.
- `/book`: new VCX September 30 column (73 filing lines → 44 rows, tied to net assets to the cent; the $150M T-bill and its $148.3M same-day TD repo are shown as cash and liability). New companies: Nscale, Span, Polymarket, Wild Canyons note, Treasury bills.
- `/ai`: VCX share count, NAV and OpenAI leg roll to September 30; Anthropic leg unchanged. Reference results: only VCX rows change.
- `/vcx`: positions rebased to September 30. New "Anthropic at live ANT" preset scales the Anthropic vehicles by ANT ÷ $58.90. The June 1 Notice/Ventuals presets are retired (pre-IPO and computed against the old ~$864B reading, which this page still showed). Share-count note now covers the ATM.

## [0.23.0.0] — 2026-11-19

- Anthropic IPO priced at **$83.00** on Nov 18 (pricing FWP and 424B4; AP, TechCrunch and CNN coverage), above the $70–$78 range. The offering was upsized to 980M shares ($81.34B), alongside a $26.0B Class N placement at $83.
- Share counts move to the final prospectus: 13.22B outstanding and 18.14B fully diluted at $83. They were 13.09B and 18.01B at $74. Every $T on the site converts on these. At $83 that's ≈$1.505T fully diluted (the press's "$1.5 trillion") or ≈$1.097T outstanding.
- `/ai` now defaults to the $83 IPO price. Links that set `antPx` keep their price; their $T moves slightly with the new count.
- `/dxyz` gains an "IPO price $83" preset. At $83, DXYZ's Anthropic sleeve is 0.837× the 9/30 mark, −$1.31 per DXYZ share.
- `/anthropic-ipo-tape` shows Anthropic as priced, compares the perp-implied price with the $83 IPO price, marks pricing and lock-up dates as confirmed, and lists the FWP, 424B4 and S-1/A No. 3.

 — 2026-11-19

- ANT listing-day guard (`/api/prices` for `/dxyz`, `/api/investor-day` for `/anthropic-ipo-tape`): Yahoo can leave `firstTradeDate` empty on IPO day, and before the first trade it shows the IPO price ($83) as a placeholder. The quote is now accepted without `firstTradeDate` only when the bar shows traded volume, the quote time is on or after the listing date, and the issuer name is Anthropic. A `firstTradeDate` before the listing date is still rejected.

 — 2026-11-18

- Fix `/ai` VCX Anthropic exposure, which was 11.7% too high. VCX files no Anthropic share count, so the page infers one from VCX's dollar value. VCX's June 30 lots are at the Series H-1 price per share ($58.90 per ANT share); the page had used ≈$52.72, from an ≈$863.7B company value that ignored shares issued between the Series G and H rounds.
- At $74 and today's price, VCX Anthropic per $100 is ≈$26.88 (was ≈$30.03). DXYZ is unchanged at ≈$22.64.
- Old `/ai` links (including `?reference=s1`) also show the corrected VCX row.

## [0.22.0.0] — 2026-11-18

- `/book`, updated to the latest fund filings:
  - NSLR rolls to its September 30, 2026 10-Q.
  - RVII (Robinhood Ventures Fund II) is added from its September 30 10-Q. Its SAFEs are grouped as one row.
  - DXYZ defaults to the filed 9/30 N-PORT. The Aug 13 and Nov 4 post-deal views are still selectable, marked "(est.)".
  - ARKVX rolls from April 30 to its audited July 31 annual report (N-CSR).
  - VCX and RVI stay on their June 30 reports, marked pending: their Q3 N-PORT is due by Nov 29.
- Every fund column and card shows:
  - its NAV date and price ÷ NAV;
  - a "stale" tag when the NAV is more than 75 days old, worked out in the browser from today's date;
  - a link to the filing it came from;
  - the time of its quote.
- RVII shows net cash per share ($19.25) next to the price, and what the price implies for its private holdings.
- `/api/book-prices`: a quote kept from an earlier fetch after a failed refresh is now labelled cached, not live.
- `npm run check:filings` (`scripts/check-book-filings.mjs`): lists EDGAR filings newer than each fund's current /book report.

 — 2026-11-17

- Archived `/private-tape`, `/echo`, `/sftby` and `/muse`: they're no longer updated. They're off the top navigation, moved to an "Archived Tools" section on the home page and an "Archived" row in the footer, and each shows a banner with the date its data was last updated (Private Tape Nov 16, ECHO Aug 24, SFTBY Sep 5, Muse Sep 25, 2026). The pages and their APIs still work.

## [0.20.1.0] — 2026-11-17

- `/book`: 2-year Notice.co sparklines, chart cards and secondary prices for five names new to DXYZ in the September 30 filings: Erebor, Synchron, Blue Origin, Varda Space Industries and Together AI (captured 2026-11-17). Blue Origin, Synchron, Varda and Together AI carry basis warnings for one-day steps in their series; Erebor's history only starts Oct 28, 2025. EnduroSat has a Notice page but no price history, and Blykalla has no Notice page, so both stay without a trend.
- Each trend card shows its own capture date (the earlier 119 stay at Oct 3, 2026), and the no-trend message gives the live coverage count instead of "18 core positions".

## [0.20.0.0] — 2026-11-16

- `/dxyz`, `/ai`, `/private-tape`, `/book`: Destiny Tech100 rolled to its September 30, 2026 filings (NPORT-P `0000894189-26-030445` and 424B3 Supplement No. 2 `0001575872-26-000797`, both Nov 16). Filed NAV $38.32, net assets $1,826.37M, 47,657,338 shares (no Q3 ATM sales). Cash $719.8M (39.4%) at 9/30; ≈$607.8M (≈33%) after $112.0M of October deals added at cost.
- Anthropic: 9/30 mark $99.17 per ANT share (3,860,880 share-equivalents, $382.9M, 20.96% of net assets), now entered per ANT share on `/dxyz`; ΔNAV ≈ $0.081 per $1, break-even $99.17; ≈$1.79T on the S-1/A No. 2 fully diluted count (replacing the S-1's 1,778.4M pre-split basis). IPO-range presets now read 0.746× the mark at the $74 midpoint. Follows the listed ANT price once it trades, with a Class N / lock-up discount input (default 0).
- OpenAI: Goanna 26E re-marks to $842.52 on 269,016 units (the August lot is now filed: 218,121 units ≈ $687.69). The $688.49 August entry proxy is retired; the Oct 13 $25.0M Series D uses the 9/30 mark as its entry proxy.
- Disclosure re-dated to 2026-11-16, positions unchanged.
- SpaceX: 109,525 Class A shares now held directly after an in-kind SPV distribution (not a purchase); SPCX $150.86 at 9/30.
- Estimated NAV now nets the management fee on gross assets, other expenses (default 0) and money-market interest; the ATM bridge re-bases on 9/30.
- Fix: the DXYZ price could silently fall back to a hardcoded $32.97; it now shows its quote time and falls back visibly to the last completed close.

## [0.19.1.0] — 2026-11-12

- `/anthropic-ipo-tape`: the two reference panels at the top ("What the filings show" and "What the investor day showed") are collapsible and start collapsed, so the live tape sits near the top. Each reader's choice is remembered in the browser.

## [0.19.0.0] — 2026-11-10

- Update every Anthropic calculator, the methodology (`1.4.0`) and `/anthropic-ipo-tape` for S-1/A No. 1 (Nov 2, `0001628280-26-068676`, Q3 financials and commitments) and S-1/A No. 2 (Nov 10, `0001628280-26-072484`, $70–$78 range, share counts, Oct 31 Run-Rate Revenue).
- Share bases: new `lib/shareBasis.mjs` (outstanding 13.087B · fully diluted 18.013B at $74, treasury method · fully diluted incl. option). Every $T ↔ $/share conversion is labelled with its basis, and a unit test fails if a chart lane mixes bases.
- `/ai`: price-first Anthropic input (ANT $/share, presets $70 / $74 / $78 / Series H $58.90 / DXYZ $61.04) with a basis selector for the implied $T; caption now "Defaults use the IPO range midpoint ($74; S-1/A No. 2)". Old `anth`/`anthFd` links load their exact old numbers; `?reference=s1` stays frozen.
- `/dxyz`: IPO-range presets for the Anthropic PPS and the midpoint vs NAV mark (1.212×; sleeve $285.7M at $74). Implied EV uses the S-1/A No. 2 fully diluted count and names its basis. NAV ledger unchanged.
- `/anthropic-ipo-tape`: new "The roadshow range vs the tape" panel (range band; Polymarket on outstanding, io:ANTH with a basis toggle defaulting to fully diluted per Entropy's docs, Damodaran and Morningstar reference marks; one basis per row). Filing panel covers S-1 + S-1/A Nos. 1–2 with a quarterly table including Q3'26, run-rate, price range and share counts, proceeds and placement, commitments ($900.9B, S-1/A No. 2) and cash. Polymarket brackets show per-share thresholds, the Class-A-only caveat, low-tail sensitivity and the median bracket. io:ANTH hero shows per-share on both bases vs the range, volume records since the first candle, and OI vs a recorded snapshot. Meter shows the trailing σ before today. Lock-up dates from a single `pricingDate` (Nov 18, reported). S-1/A event markers. ANT quote guard (Nasdaq, first trade ≥ listing date) and a listed-ANT headline.
- Footers on Anthropic pages list the primary sources (S-1, S-1/A No. 1, S-1/A No. 2). Disclosure re-dated to 2026-11-10, positions unchanged.

## [0.18.0.0] — 2026-10-26

- Update Anthropic data, methodology (`1.3.0`), footnotes, and the IPO tape for Anthropic, PBC's public Form S-1 (Reg. No. 333-299633, accession `0001628280-26-067168`, filed Oct 26, 2026 at 09:00:11 ET; Nasdaq Global Select ticker `"ANT"`, S-1 p. 20).
- `data/capitalization.json`: replace the DXYZ-calibrated Anthropic FD proxy (`1,580.9M`) with the issuer-derived June 30, 2026 count (`1,778,366,016` pre-split / `17,783,660,160` post-split, including `846,840,960` post-split Class N shares contributed to Anthropic Public Benefit Fund, LLC, S-1 pp. 13, 144, 236), S-1 sensitivity presets (`1,693.7M` ex-fund, `1,778.4M` incl. fund, `1,814.0M` +one 2% milestone issuance), `splitFactor: 10` (10-for-1 split effective 2026-09-17, S-1 p. 22), `roundPrices` (`E-1` `$56.09`, `F-1` `$140.97`, `G-1` `$259.14`, `H-1` `$589.0095`, S-1 p. F-47), and `superseded` history.
- `/ai` and `reference/`: convert Anthropic `filed-fv-equiv` and `carrying-value-equiv` legs (`AGIX`, `AMZN`, `ARKVX`, `VCX`, `ZM`) to pre-split share-equivalents at the measurement round's preferred price (`reportedFairValue ÷ roundPricePerPreSplitShare`) and divide by the selected FD share count (`= old % × FD_round / FD_now`). At defaults, `DXYZ`/`SKM` move `-11.10%` (`× 0.8890`), `AGIX`/`AMZN`/`ZM`/`VCX` move `-7.87%` (`× 0.9213`), and `ARKVX` moves `-17.54%` (`× 0.8246`). Update `GOOG` ownership cap to `14.99%` (Google 2026 NPA, S-1 p. 169). Show dual pre-split and post-split (`÷10` ANT) share prices everywhere. Add `?reference=s1`.
- `/dxyz`: label Anthropic PPS (`$610.41` June mark) and Implied EV (`$T`) per pre-split unit alongside the post-split ANT share equivalent (`$61.04/ANT`), note Series B → Class N conversion (S-1 pp. 20, 309), and cite the S-1 FD count in the Implied EV footnote.
- `/anthropic-ipo-tape`: add "What the Form S-1 shows" panel with audit badges (`audited`, `filed, unaudited interim`, `filed`) and page citations, staged lock-up release schedule table (S-1 pp. 321–323), `"S-1 public, 9:00 ET (Oct 26)"` event marker on the σ and `io:ANTH` charts (`2026-10-26T13:00:11Z`), updated IPO calendar milestones (`s1Public` filed, `s1Amendment`, `lockupReleases`), and S-1 supersession badges on the Oct 14 press panel.
- Update `data/disclosure.json` (`asOf: "2026-10-26"`, positions unchanged) and add `docs/listing-day-plan.md`.

## [0.17.0.0] — 2026-10-15

- New standing page `/anthropic-ipo-tape` replaces `/investor-day`, which now permanently redirects (308) along with its subpaths so cached share-card URLs keep working. Header, page title, OG/Twitter cards retitled "LIVE TAPE · ANTHROPIC IPO"; the nav link becomes "IPO tape".
- "What the investor day showed" panel from the new `data/anthropic-investor-day.json` (validated; every record sourced): Q3 revenue $16.8B, the Q3 × 4 average run-rate (computed, kept distinct from exit run-rate), exit run-rate not disclosed alongside the last company figure and an outside estimate, profitability, revenue per compute dollar, distillation share, and IPO timing, with numbered footnotes and the FT attribution.
- σ chart: Today / Since Oct 14 toggle (1m vs 5m, 15m after 16 days), investor-day date band and FT publish-time marker, DST-safe day ticks, and an Upcoming list (reported, not confirmed; S-1 timing inferred from the 15-day rule).
- Unusual-move meter headlines the move's percentile rank among all available Hyperliquid 15-minute moves; σ unchanged.
- Update position disclosures to October 15, 2026 (positions unchanged) site-wide and in the README; the IPO tape shows the disclosure date and warns when it is over 7 days old.

## [0.16.4.0] — 2026-10-14

- `/investor-day`: "Sigma through the day" moves to its own full-width section (taller on wide screens) instead of the half-width meter panel.
- `/investor-day`: 15-minute echoes are no longer counted. A rolling return whose base sits inside an earlier opposite-sign ≥3σ run, and that is under 3σ against the pre-spike level, is drawn hollow and excluded from minutes at ≥3σ, breaches, and the largest move (`echoMinutes` reports how many). A reversal that overshoots the pre-spike level still counts.

## [0.16.3.0] — 2026-10-14

- `/investor-day`: add "Sigma through the day" under the unusual-move meter — the rolling 15-minute io:ANTH move at every 1m close since 00:00 ET in units of the 30-day 15-minute σ (fixed ±5σ, meter-colored bands, 9:30 ET marker, tappable ≥3σ dots), a 1m close chart on the same x-axis, and a summary of minutes at ≥3σ, breaches, and the largest move.
- `/api/investor-day`: return `sigmaSeries` `{t, sigma, ret, mark}` and `sigmaSummary`; the meter's current σ and "peak today" now come from the same 1m series.

## [0.16.2.0] — 2026-10-13

- Update position disclosures to October 13, 2026, adding a direct long position in Anthropic through an SPV; `/investor-day` marks the hero valuation HELD (SPV).
- `/investor-day`: link every number to its source market (Hyperliquid io:ANTH/io:OAI, the four Polymarket events, the three Kalshi event pages, Yahoo quotes); the hero sparkline, bracket chart, and tiles are clickable.
- `/investor-day`: Kalshi IPO tiles say "IPO confirmed" (S-1 effective, priced, or ticker assigned), which differs from Polymarket's "open for trading"; the expected-close tile says it is conditional on an IPO with normalized brackets.
- `/investor-day`: the unusual-move meter uses a rolling window (mark vs 15 minutes ago), shows a signed σ, and keeps "Peak today" so earlier spikes stay visible.
- `/investor-day`: proxy rows explain each name's Anthropic link (from `data/wrappers`) and link to `/ai`; a pre-open banner explains the empty day columns before 9:30 ET.
- `/api/investor-day` marks a last-good payload `stale` (with the current errors) when Hyperliquid fails, instead of re-serving it as `live`.
- `/investor-day`: a caveat under the hero that io:ANTH is a thin perp mark (live open interest and volume), not a priced round.
- `/investor-day`: drop LAZR from the proxies (no Anthropic position in this site's data).
- `/api/investor-day`: a venue that fails one refresh keeps its last good value for up to 30 minutes, flagged in a new `reused` field and in the status line, instead of blanking.
- Temporary highlighted "Investor Day" link in the site nav; the header nav now wraps cleanly between 721px and 1180px.

## [0.16.1.0] — 2026-10-13

- `/investor-day`: add a static 1200×630 share card (`opengraph-image` / `twitter-image`, Fraunces + JetBrains Mono, OFL fonts in `assets/og/`). Previously the page had no `og:image`.
- `/investor-day`: add "Volume vs normal" — per-venue relative volume with each row's own window (io:ANTH last 60 min vs 30-day avg hour; Polymarket and Kalshi 24h vs the prior six-day average, excluding today from its own norm) — and a proxy column showing today's volume as a share of a 20-day average day.

## [0.16.0.0] — 2026-10-13

- Add `/investor-day`: live Anthropic Investor Day tape with Hyperliquid io:ANTH implied valuation (since 00:00 ET / 9:30 open, 5m sparkline), Polymarket and Kalshi scoreboard tiles, the 9-bracket first-day closing-cap chart with 00:00 ET ghost bars and a probability-weighted expected close, an io:ANTH unusual-move volatility gauge (15m return vs trailing 30-day σ), and public proxies vs QQQ with HELD pills and the dated disclosure.
- Add `/api/investor-day` (15s CDN cache; Yahoo proxy quotes held 60s; midnight-ET baselines cached 10 min).
- `startJsonPoll` gains an opt-in `pauseWhenHidden` that skips interval ticks in background tabs.

## [0.15.5.0] — 2026-10-03

- Expand 2-year secondary trend pulse on `/book` to 119 private holdings (adding high-concentration holdings Dyna Robotics, Maven Robotics, CubeFabs, Saronic, FourKites, Rippling, and Tempus AI).

## [0.15.4.0] — 2026-10-03

- Expand 2-year secondary trend pulse on `/book` to 112 private holdings (adding ClickHouse, Lookout, NextRoll, Blink Health, Hydra Host, Lucra, Iambic Therapeutics, PayJoy, Alamar Biosciences, CIBO Technologies, Omni, Ditto, Hydrow, and Click Therapeutics).

## [0.15.3.0] — 2026-10-03

- Expand 2-year secondary trend pulse on `/book` to 98 private holdings (adding Figma, Waymo, Consensys, Devoted Health, BETA Technologies, True Anomaly, GrubMarket, Docker, MasterClass, Lime, Intercom, Anyscale, Color Health, Freenome, Securitize, Hightouch, Immuta, Carbon, Varo Money, Brain Corp, Contrast Security, Fundbox, Outrider, Zocdoc, Tealium, Ocrolus, Collective Health, Farmers Business Network, and Manna Drone Delivery).

## [0.15.2.0] — 2026-10-03

- Expand 2-year secondary trend pulse on `/book` to 69 private holdings (adding CoreWeave, Plaid, ElevenLabs, Zipline, Oura, Crusoe, Deel, Replit, Ripple, Relativity Space, Vanta, Fivetran, Liquid Death, Arctic Wolf, Betterment, Tanium, Upgrade, Checkr, Automation Anywhere, Locus Robotics, Path Robotics, Ayar Labs, Tradeshift, EquipmentShare, TensorWave, Radiant Industries, Learneo, Flock Safety, and Standard Bots).

## [0.15.1.0] — 2026-10-03

- Add 2-year secondary trend pulse to `/book`: compact SVG sparklines, color-coded performance badges, sort by 2Y move, and expandable inline Notice.co chart showcase cards across 40 core private holdings.

## [0.15.0.3] — 2026-10-02

- Update position disclosures to October 2, 2026, adding long positions in NSLR and PWRL.

## [0.15.0.2] — 2026-10-02

- Overhaul `/book` UX: instant company search, overlapping holdings toggle, inline lot & valuation inspector, contained 2D sticky table scrolling, collapsible fund overview deck with live pricing pills, and shareable look-through basket calculator.

## [0.15.0.1] — 2026-10-02

- Let `/book` use the full viewport on wide screens, and keep the fund column headers pinned under the site nav while the company list scrolls.

## [0.15.0.0] — 2026-10-02

- Add `/book`, a company-by-fund matrix of reported NAV weights for DXYZ, RVI, BOT, NSLR, VCX, ARKVX, PIIVX, and PWRL. Dollars per $100 use the live price over the last reported NAV. RVII stays off until a post-IPO percent of net assets exists.

## [0.14.1.0] — 2026-10-01

- Add a collapsed holdings chart wall on `/dxyz`: default-mark treemap and Notice.co two-year charts captured Oct 1, 2026. The tiles do not follow the PPS sliders.

## [0.14.0.0] — 2026-09-25

- Add `/muse`, a static research calculator for Meta Muse compute: token burn, duty-cycle versus always-on VMs, and explicit assumptions for Graviton, EC2 overflow, and Bedrock.

## [0.13.2.0] — 2026-09-16

- Add an implied enterprise-value ($T) input on the DXYZ NAV calculator for Anthropic and OpenAI, inverted from share price × the same estimated FD denominator as `/ai`, so a headline like $1.2T OpenAI can be marked without converting to PPS by hand.

## [0.13.1.0] — 2026-09-05

- Connect DXYZ NAV to the shared AI exposure holdings and August OpenAI unit model. Both equity lots respond to price; an adjustable entry-price estimate determines the undisclosed August quantity.
- Deduct cash-funded purchase costs once, include Fluidstack and Boom at cost, preserve exact June snapshot restoration, and flag incomplete ATM history.
- Add cross-calculator exposure/NAV regressions and disable DXYZ controls until their calculation handlers attach.

## [0.13.0.1] — 2026-09-05

- Disable SFTBY controls until client calculation handlers attach, preventing an early slider movement from leaving stale server-rendered results.

## [0.13.0.0] — 2026-09-05

- Align `/sftby` with the shared $852B OpenAI anchor, exact SBG ADR denominator and disclosed pro forma 13% stake. Replace cost-ratio ownership with an explicitly labeled July fair-value proxy.
- Preserve issuer June SVF2 NAV and bridge subsequent OpenAI changes and funding. Add management-allocation sensitivity, dilution, optional tax/basis inputs and an unresolved net-debt adjustment.
- Document September bond and SB Energy IPO announcements with evidence links; remove undated EV comparisons and misleading currency/ownership assumptions.
- Add a $1.6T IPO preset, complete scenario links and downloads, and regressions for issuer NAV, funding offsets, `/ai` parity and every sensitivity. Clarify that `/ai` SFTBY figures are gross fund exposure.

## [0.12.0.0] — 2026-09-05

- Revalue every quantified Anthropic/OpenAI leg in both Filed Holdings and Estimated Holdings, including DXYZ and SKM. Add shared company FD sliders, numeric entry, sourced sensitivity presets and reset controls.
- Separate DXYZ June preferred units from the August $150M common purchase. Add an independent entry-price assumption, prevent ATM scaling/double counting, retain PPU exclusion and itemize the exact scenario equation.
- Refresh SKM June shareholding and outstanding shares from DART; refresh SFTBY shares and completed/scheduled funding with explicit 13% pro forma status. Preserve VCX's June denominator date and flag inferred marks.
- Version data/methodology 1.2.0, add source URLs, date distinctions and explicit unverified-source flags. Correct the blanket claim that all stored percentages are derived.
- Add complete frozen scenario exports, reproducible Filed/Estimated fixtures, reference preview URLs and all-symbol sensitivity/parity regression tests. Update methodology and worked example.


All notable changes to stocks.bolewood.com are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/) with 4-digit versions (MAJOR.MINOR.PATCH.MICRO).

## [0.11.0.1] - 2026-08-31

### Changed
- `/vcx` and `/ai` VCX rows now cross-reference Fundrise Real Estate Interval Fund&apos;s June 30 N-CSRS (accession 0001777677-26-000057, filed August 31): Note 6 confirms the $50M February registered offering purchase, $192.9M of sales proceeds realized ($164.1M gain) through June 30, and 1,163,216 shares ($100.5M Level 1 FV) remaining in affiliate hands as of June 30. Form 144 filings show ongoing sales into August. Added note on the retail lockup acceleration (expired Aug 13, 2026, freely tradeable Aug 14 per July 27 Form 8-K).

## [0.11.0.0] - 2026-08-30

### Changed
- `/dxyz` and `/ai` DXYZ rows now use the June 30, 2026 N-CSRS and NPORT-P: 47,657,338 shares, net assets $1,634,830,252, printed NAV $34.30. Anthropic and OpenAI equity are filed unit counts (386,088 and 50,895), not last-primary FV-equivalent. SpaceX marks to live SPCX with per-SPV carry. New `filed-units` basis. ATM remaining capacity is no longer a leftover $1B figure; the August 2026 below-NAV repurchase sits beside the open ATM. Private Tape sleeve uses NPORT fair values.

## [0.10.2.0] - 2026-08-28

### Changed
- `/vcx` and `/ai` VCX rows now use the June 30, 2026 NPORT-P: net assets $777.0M, NAV $21.70, 35.8M shares. Anthropic remaining lots marked 2.273× to $173.6M (implied ~$864B, not full Series H); OpenAI lots unchanged at $84.2M. Figure AI, FSTK FR, and RWL AI are new; dbt Labs is Fivetran.

## [0.10.1.0] - 2026-08-28

### Changed
- `/dxyz` and `/ai` DXYZ rows now use the August 28, 2026 424B3: June 30 NAV $34.30, ~$1.64B portfolio, Anthropic 14.4%, OpenAI equity 2.1%. Filed April–June ATM sales are in the baseline; the issuance bridge estimates only from July 1. Private Tape sleeve weights follow the same print.

## [0.10.0.3] - 2026-08-27

### Changed
- Private Tape now distinguishes Anthropic's private/pre-IPO tape from SpaceX's public SPCX/perp tape. The SpaceX card no longer shows a placeholder fully diluted valuation, and the page, metadata, README, manifest, and caveats describe DXYZ's SpaceX SPV NAV-lag risk.

## [0.10.0.2] - 2026-08-27

### Fixed
- Private Tape chart titles now have help tooltips explaining axes, sample units, and how to read each view. The Opening Gap Buckets bars are bounded inside the track so negative buckets no longer overflow.

## [0.10.0.1] - 2026-08-27

### Changed
- Private Tape now includes fuller Entropy/Hyperliquid market-structure context and a stronger non-endorsement note: the page uses those markets as observable price-discovery inputs only.

## [0.10.0.0] - 2026-08-27

### Added
- `/private-tape` DXYZ Shadow NAV lab for comparing 24/7 Hyperliquid Anthropic (`io:ANTH`) and SpaceX (`xyz:SPCX`) return signals against DXYZ. Includes NYSE-hours return correlations, overnight lead/lag buckets, a two-asset private index, DXYZ factor residuals, caveats, and live cards.
- `/api/private-tape` JSON plus CSV exports for overnight and NYSE-hours aligned derived samples. `/api/private-tape/manifest` exposes the open-data contract, columns, methodology, source links, and licensing notes.
- `data/private-tape.json` as the single curated config layer for modeled assets, weights and sources, with schema validation and tests.

## [0.9.0.1] - 2026-08-26

### Changed
- `/ai` Zoom row uses the Q2 FY27 10-Q: Anthropic preferred carrying value $3,134.5M as of July 31 (marked to Series H), cover-page shares 291.8M as of August 14. The prior print was $1,266.9M / Series G as of April 30.

## [0.9.0.0] - 2026-08-24

### Added
- `/sftby` holdco SOTP for SoftBank Group (OTCPK: SFTBY / TSE: 9984). Live ARM mark, OpenAI stripped from SVF2, IR-adjusted SBG net debt (not consolidated EV), 2:1 ADR math, and a debt reconciliation panel.

### Removed
- `/bot` RoboStrategy NAV Finder.

## [0.8.5.0] - 2026-08-24

### Changed
- `/echo` SOTP rebuilt after AT&T closed (28 Jul: $20.25B cash + $2.4B FCC Wireless Creditor Trust) and Hughes US Chapter 11 (2 Aug). Net cash default is $7.1B from Ergen's post-close stack. Operating stub splits Boost / DISH DBS stalking-horse / Hughes $0. SPCX haircut is delivery/lockup, not a private block. Spectrum tax splits realized AT&T vs contingent SpaceX. Basic shares 290.5M from the 10-Q.

## [0.8.4.0] - 2026-08-21

### Fixed
- `/ai` price chip no longer sticks on a prior session's close. Next was overwriting `Cache-Control` to bare `public`, so browsers kept Wednesday's JSON; clients now fetch `no-store` and poll every 60s (and on tab focus). The CDN TTL lives on `CDN-Cache-Control`. STALE is a prior-ET-day print while the tape is open — same-day delayed quotes (OTC, interval NAV) stay CACHED.

## [0.8.3.0] - 2026-08-20

### Changed
- `/dxyz` SpaceX row uses post-split shares (177,992 N-CSR × 5-for-1 = 889,960; split effective May 4, 2026 per SpaceX 424B4) and the live Yahoo SPCX quote from `/api/prices`.

## [0.8.2.0] - 2026-08-20

### Fixed
- Price routes no longer fan out one Yahoo chart call per visitor. `/api/ai-prices` and `/api/prices` send `Cache-Control` so Vercel can serve the JSON from the CDN, coalesce in-flight refreshes, keep last-good quotes when Yahoo 429s, and retry `query2` after `query1` fails.

## [0.8.1.0] - 2026-08-20

### Added
- `/ai` call-out above Sources & footnotes for the public dataset: GitHub link and a two-line LLM audit prompt.

## [0.8.0.0] - 2026-08-20

### Added
- Public README for the open data layer: generated DXYZ worked example and disclosure sentence from `data/` (`npm run sync:readme`). Tests fail if either region is stale, or if `disclosure.asOf` is older than 30 days.

### Changed
- Site and README render the same `disclosureSentence()` string; disclosure age sits beside it on `/ai`, not inside it.

### Removed
- Root `dxyz_holdings.csv`. Scratch EDGAR fetch scripts moved to `scripts/scratch/`.

## [0.7.1.0] - 2026-08-19

### Changed
- Quote chip uses **CLOSE** after the NYSE cash session (and all weekend) when the print is last session's close. **STALE** is only a lagging quote while 9:30–16:00 ET is open.

### Removed
- Internal v1 plan (`docs/ai-per-dollar-plan.md`) and Playwright `test-results/` from the published tree.

## [0.7.0.0] - 2026-08-19

### Added
- Public data layer under `data/`: one JSON file per wrapper, `marks.json`, discriminated-union schema, methodology, and a MIT reference calculator (`npm run reference`) that reproduces `reference/expected-results.json` from `data/` with no app code.
- `SECONDARY` marker on estimate/commitment legs that have no primary source. DXYZ OpenAI row expansion states that OAI I PPUs are not equity and are excluded.

### Changed
- Production `/ai` wrapper records load only through `lib/loadAiData.mjs`. Ticker-specific financial inputs no longer live in `lib/aiWrappers.mjs`.

## [0.6.0.0] - 2026-08-19

### Added
- Position disclosure from `data/disclosure.json`: above-fold text on `/ai`, a `HELD` pill on DXYZ, SKM, ZM, AMZN, GOOG and NVDA, and a generated README section. Tests fail if the README section is stale.
- Quote-feed states `LIVE` / `CACHED` / `STALE` / `UNAVAILABLE` with explicit 15-minute and 18-hour thresholds. The chip shows `quoteAsOf` as an absolute Eastern date-time; page state is the worst material row.

### Changed
- `/ai` headline is **Pre-IPO Anthropic and OpenAI per $100**. `<title>` and `og:title` are `Pre-IPO Anthropic & OpenAI per $100 | stocks.bolewood.com`. Subtitle is estimated exposure per $100 of wrapper value, not market cap.

## [0.5.0.0] - 2026-08-19

### Fixed
- MSFT Anthropic is a commitment with no percentage (combined is OpenAI-only). NVDA no longer shows a bare ownership % — OpenAI is $30B ÷ $852B round-implied; Anthropic is a commitment.
- SKM denominator is 383,368,095 ADS-equivalent from the 20-F 212,982,275 ordinary × 9/5 (ADS ratio 5/9).
- ARKVX denominator is NPORT-EX total net assets $871,119,657 as of 2026-04-30, not a synthetic share count. Deploy range is ~$13.49 cash – ~$19.19 into-book at $1.0T/$1.25T. Row labeled as an Apr 30 snapshot.
- AMZN Anthropic is filed $92.5B preferred + $97.9B notes = $190.4B ÷ $965B (10-Q 2026-06-30). OpenAI is $50B ÷ $852B.

### Changed
- Default sliders are 1.0× last primary (Anthropic $0.965T, OpenAI $0.852T). Per-leg Basis badges; collapsed table is Ticker / Basis / Wrapper value / per-$100 / Evidence / As of; click a row for the source arithmetic and four as-of dates. Implied exposure digits use enough precision to reproduce per-$100.

## [0.4.1.0] - 2026-08-19

### Fixed
- VCX ESTIMATED no longer inflates Anthropic stake % (0.03% → 0.08%). Rolling the mark to Series H now rolls the marking round too, so ownership is invariant across bases. Only PREM/NAV moves.

### Changed
- `/ai` headline is **Per $100**; `<title>` / `og:title` stay `Anthropic & OpenAI Per $100`. Dropped the TYPE column so CONF (HIGH/MED/LOW) stays visible. Removed Bear/Base/Bull/Ultra chips. IPO sliders are log-scaled $0.5T–$5.0T in trillions, with a last-primary tick. Basis toggle is labeled "Share counts, net assets & marks".

## [0.4.0.0] - 2026-08-19

### Added
- `/ai` FILED ONLY / ESTIMATED toggle (default ESTIMATED) so fund shares, net assets, stakes, and marks move together. DXYZ ESTIMATED shares come from the same `computeAtmBridge` as `/dxyz`. ATM/inflow deployment is a stated range (cash vs into-book) until the next N-PORT. Prem/NAV column on fund rows.

### Changed
- ARKVX ESTIMATED uses 21,613,728 shares as of 2026-07-31 (ARK published SO). VCX share count held stable (listed CEF as of 2026-03-19; no post-listing continuous offering); ESTIMATED rolls Anthropic/OpenAI marks to last primary. Confidence cannot be HIGH when the row as-of is >90 days. DXYZ confidence is MEDIUM.

## [0.3.2.0] - 2026-08-19

### Added
- `/ai` preset chips and sliders show multiples vs last primary round (Anthropic Series H $965B, 2026-05-28; OpenAI $852B, 2026-03-31), from a single `LAST_PRIMARY_ROUNDS` config. Security column, as-of staleness dots, shareable `?anth=&oai=&dil=&sort=` URLs, copy-link, SFTBY expandable NAV note, and a dedicated OG image.

### Changed
- `/ai` meta text (chips, captions, as-of dates) raised to WCAG AA contrast against the cream background.

## [0.3.1.0] - 2026-08-19

### Changed
- VCX and BOT now fetch live Yahoo v8 prices from `/api/prices` (they had been sitting on dated hardcoded quotes). DXYZ, ECHO, and `/ai` already did; `/api/prices` now shares `lib/yahooQuote.mjs` with `/api/ai-prices`.
- Site chrome is consistent: Header and Footer on every calculator page (DXYZ was missing both; BOT was missing Footer), and Footer links match Header (Home, VCX, DXYZ, BOT, ECHO, AI Per $, About).

## [0.3.0.0] - 2026-08-19

### Added
- **Anthropic & OpenAI Per $** calculator at `/ai` — look-through table for 11 public wrappers (GOOG, AMZN, MSFT, SFTBY, NVDA, SKM, ZM, AGIX, DXYZ, ARKVX, VCX). Live Yahoo v8 prices; curated share counts; dollars of underlying per $100 of wrapper market cap at a user-set IPO valuation and optional dilution. Not per share.
- `/api/ai-prices` route (price-only, 60s cache, recycled-ticker guard) and `lib/aiWrappers.mjs` ownership/FV table with unit tests pinning the Aug 7 AMZN and DXYZ examples.

## [0.2.2.0] - 2026-07-10

### Changed
- EchoStar calculator migrated from SATS to ECHO, matching the Nasdaq ticker change effective June 24, 2026 — the page now lives at /echo (`/sats` redirects permanently), the price API serves `ECHO`, and all live quotes flow from the new symbol.
- The missed-payment credit alert became the actual event: on June 30, 2026 DISH DBS and certain wireless subsidiaries filed a prepackaged Chapter 11 (88% bondholder support, expected Q3 exit) after the delayed ~$23B AT&T spectrum sale left $2B of notes unpaid. The banner now states the parent and SpaceX stake sit outside the filing, and the restructuring toggle models on-plan exit vs. contested.
- Wall Street reconciliation gained Citi's renewed coverage (7/8/26: Buy, $126 target, SpaceX valued at $200/share → $52B stake) alongside the ~$146 average target across 7 analysts.
- Defaults refreshed: ECHO ~$95.88, SPCX base ~$150 (live-fetched); stale VCX fallback corrected ($211 → $69.17).

### Fixed
- Mobile header navigation overflowed the viewport on every page that renders the site header (pre-existing); the header now wraps within 390px.
- Preset clicks no longer revert live market prices to dated constants (ECHO and SPCX quotes persist across scenario switches), and the heatmap's active-row highlight now picks the nearest price row instead of silently disappearing between grid steps.
- The stale VCX default price ($211 → $69.17) on the VCX page; the price API validates that Yahoo returned the symbol it asked for (recycled-ticker guard) and emits a transitional SATS alias for pre-migration browser bundles.

## [0.2.1.0] - 2026-07-09

### Changed
- The DXYZ bridge's inferred Apr–May proceeds are now capped at the original $1B ATM program's filed remainder (~$429M gross per the N-CSR and Q1 424B3), deriving a ~$39 effective average price instead of assuming the $46.23 close-VWAP — the new $1B prospectus wasn't effective until May 26, so the old shelf was the only legal capacity. Default pro forma NAV moves from $32.39 to ~$30.77.
- Commission default recalibrated to 1.0% from the audited 2025 gross-vs-net disclosure (~0.95% effective), replacing the 0.5% placeholder.
- Sensitivity high bound raised from 10% to 16.4% volume participation — the Aug–Sep 2025 pace (filed share issuance over observed volume), the program's high-water mark. Custom Apr–May price overrides are honored uncapped as explicit counterfactuals.

### Added
- Prior ATM program history in the sources (original shelf effective July 15, 2025; 11.1M shares at $29.48 through December 2025) and a "next filed NAV: June 30 N-PORT, due ~Aug 29, 2026" checkpoint note.
- Calibration-window guard: truncated price history covering fewer than 30 of the window's 36 trading days now degrades to zero inferred issuance instead of producing absurd participation rates.

## [0.2.0.0] - 2026-07-09

### Added
- **DXYZ ATM Issuance Bridge** — the DXYZ NAV Finder now estimates share issuance since the March 31, 2026 filing, so the headline NAV reflects the fund as it likely exists today instead of a quarter-old snapshot. Three modes: Filed Only (the filed baseline), Calibrated Estimate (inferred Apr–May issuance of ~10.9M shares from the May 26 424B5, plus daily post-May-26 simulation at a market-calibrated ~8.3% volume-participation rate), and Custom (every assumption editable: shares, prices, participation, commission, capacity, premium threshold, expense drag, as-of date).
- Every bridge row carries a FILED / INFERRED / ESTIMATED confidence badge, with a prominent "Estimated, not company reported" notice; user re-marks are never displayed under a FILED label.
- Low / calibrated / high participation sensitivity table, remaining $1B ATM capacity readout, and per-share accretion.
- Daily DXYZ price/volume history served by a new `/api/dxyz-history` route with layered resilience: 1-hour cache, single in-flight upstream fetch, stale-cache fallback, and a checked-in snapshot as last resort — the UI badges live/cached data as LIVE, degraded data as CACHED or SNAPSHOT.
- Test infrastructure: `npm test` (node --test) with 22 tests covering the issuance math, gates, clamps, and calibration.

### Changed
- DXYZ baseline now reconciles to the filed NPORT-P: $742.5M portfolio plus $5.9M other net assets equals $748.36M net assets, implying ~30.47M shares (previously 30.23M from portfolio-only division) while preserving the filed $24.56 NAV per share.
- The below-NAV issuance gate runs on filed-basis NAV, so hypothetical holding re-marks change the estimated NAV but never the modeled share issuance.
- History data uses completed trading sessions only, including today's bar once the market has closed.

### Fixed
- Aggressive/Dream scenario presets silently valued two SPV positions (SpaceX Snowpoint, Skild AI) at zero and detached their inputs.
- Stale DXYZ fallback price ($12.50 → $27.60) in the shared price API.
- Premium/ratio metrics no longer display Infinity while the shares input is being edited.
