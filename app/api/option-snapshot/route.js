import { handleSchedule } from "@vercel/schedules";
import { OPTION_TICKERS } from "../../../lib/optionChain.mjs";
import { fetchChainSummary, SNAPSHOT_RETRY } from "../../../lib/optionChainFetch.mjs";
import { snapshotFromChains, mergeHistory } from "../../../lib/optionSnapshots.mjs";
import { blobConfigured, readSnapshotHistory, writeSnapshotHistory } from "../../../lib/optionSnapshotStore.mjs";
import { etDateKey, isNyseSessionDate } from "../../../lib/privateTape.mjs";

// Daily option snapshot for /spread Screen 3 (vercel.json schedule
// "option-snapshot", 15:30 America/New_York on weekdays, inside the session so
// composite bid/ask quotes exist; after the close they go blank). A private
// schedule/v1beta function: only Vercel's scheduler can invoke it. Writes
// derived stats (ATM IV band, 25Δ skew, open interest per expiry) to private
// Blob. Idempotent per date; no-ops on market holidays and until a Blob store
// is connected.

export const POST = handleSchedule(async (metadata) => {
  const now = Date.now();
  const date = etDateKey(now);
  if (!isNyseSessionDate(date)) {
    console.log(`option-snapshot ${metadata.executionId}: ${date} is not a session day, skipped`);
    return;
  }
  if (!blobConfigured()) {
    console.log(`option-snapshot ${metadata.executionId}: no Blob store connected, skipped`);
    return;
  }
  const chains = {};
  const errors = {};
  await Promise.all(
    OPTION_TICKERS.map(async (t) => {
      try {
        chains[t] = await fetchChainSummary(t, now, SNAPSHOT_RETRY);
      } catch (err) {
        errors[t] = String(err?.message || err);
      }
    })
  );
  if (Object.keys(chains).length === 0) throw new Error(`no chains fetched: ${JSON.stringify(errors)}`);
  const snap = { ...snapshotFromChains(chains, { date, takenAt: new Date(now).toISOString() }), errors };
  const history = await readSnapshotHistory({ fresh: true });
  if (history.error) throw new Error(`history read failed: ${history.error}`);
  await writeSnapshotHistory(mergeHistory(history.entries, snap));
  console.log(`option-snapshot ${metadata.executionId}: wrote ${date} (${Object.keys(chains).join(", ")}${Object.keys(errors).length ? `; failed ${Object.keys(errors).join(", ")}` : ""})`);
});
