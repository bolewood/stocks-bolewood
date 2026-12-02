// Private Vercel Blob storage for the daily option snapshots: one JSON file,
// option-snapshots/history.json. Until a Blob store is connected to the
// project (BLOB_READ_WRITE_TOKEN or OIDC credentials), reads return
// { configured: false } and the snapshot job no-ops.
import { get, put } from "@vercel/blob";

export const HISTORY_PATH = "option-snapshots/history.json";
const READ_TTL_MS = 10 * 60 * 1000;
let cache = null; // { value, at }

export function blobConfigured(env = process.env) {
  return Boolean(env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID);
}

async function readRaw() {
  const res = await get(HISTORY_PATH, { access: "private", useCache: false });
  if (!res || res.statusCode !== 200) return [];
  const text = await new Response(res.stream).text();
  const parsed = JSON.parse(text);
  return Array.isArray(parsed) ? parsed : [];
}

export async function readSnapshotHistory({ fresh = false } = {}) {
  if (!blobConfigured()) return { configured: false, entries: [] };
  if (!fresh && cache && Date.now() - cache.at < READ_TTL_MS) return cache.value;
  try {
    const value = { configured: true, entries: await readRaw() };
    cache = { value, at: Date.now() };
    return value;
  } catch (err) {
    // A missing file is "no history yet", not a failure.
    if (err?.name === "BlobNotFoundError") return { configured: true, entries: [] };
    return { configured: true, entries: cache?.value?.entries ?? [], error: String(err?.message || err) };
  }
}

export async function writeSnapshotHistory(entries) {
  await put(HISTORY_PATH, JSON.stringify(entries), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  cache = { value: { configured: true, entries }, at: Date.now() };
}
