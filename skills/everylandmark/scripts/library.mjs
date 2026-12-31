import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createReadStream, lstatSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { listedUse } from "#ranking";

const { values, positionals } = parseArgs({
  options: {
    city: { type: "string" },
    verify: { type: "string" },
  },
  allowPositionals: true,
});
const [input, path] = positionals;
const verify = values.verify !== undefined;
assert(
  positionals.length === (verify ? 2 : 1),
  "Usage: node library.mjs INDEX.json [--city CITY] [--verify ID LOCAL.zip]",
);
const rows = JSON.parse(readFileSync(input, "utf8"));
assert(Array.isArray(rows), "Supply a library index or catalog array");
const fold = (s) => s.normalize("NFC").trim().toLowerCase();
const city = values.city && fold(values.city);
const text = (s) => typeof s === "string" && s.trim().length > 0;

function location(row) {
  const { id, download, file } = row;
  if (!row.rights) return file === id + ".zip" ? file : null;
  if (download === "./examples/" + id + "/" + id + ".zip") return download;
  if (!text(download) || !URL.canParse(download)) return null;
  const url = new URL(download);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash)
    return null;
  return url.pathname.endsWith(".zip") ? url.href : null;
}

function entry(row) {
  const { id, name, revision, sha256, license } = row;
  const { expires, credit, source, sources } = row.rights ?? row;
  const file = location(row);
  if (!file || !text(credit) || !text(license) || !/^[a-f0-9]{64}$/.test(sha256)) return;
  return {
    id,
    name,
    city: row.city,
    revision,
    file,
    sha256,
    license,
    credit,
    expires,
    source: source ?? sources?.[0],
  };
}

const seen = new Set();
const counts = { download: 0, display: 0, hold: 0, expired: 0, unknown: 0 };
const downloads = [];
const unavailable = [];
for (const row of rows) {
  assert(row?.schema === "everylandmark-package/0.1", "Unexpected package format");
  assert(text(row.id) && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.id), "Invalid ID");
  assert(text(row.name) && text(row.city), "Missing name or city");
  assert(Number.isSafeInteger(row.revision) && row.revision > 0, "Invalid revision");
  assert(!seen.has(row.id), "Duplicate model ID");
  seen.add(row.id);
  if (city && fold(row.city) !== city) continue;
  const listed = listedUse(row);
  const item = listed === "download" && entry(row);
  const access = listed === "download" && !item ? "unknown" : listed;
  counts[access] = (counts[access] ?? 0) + 1;
  if (item) downloads.push(item);
  else unavailable.push({ id: row.id, name: row.name, city: row.city, access });
}

async function checkZip(id, file) {
  const item = downloads.find((row) => row.id === id);
  assert(item, "No current download listed for " + id);
  assert(lstatSync(file).isFile(), "Choose a local ZIP file");
  const hash = createHash("sha256");
  for await (const bytes of createReadStream(file)) hash.update(bytes);
  assert.equal(hash.digest("hex"), item.sha256, "ZIP differs from the listed package");
  return { ...item, checksumMatches: true };
}

const result = verify ? await checkZip(values.verify, path) : { counts, downloads, unavailable };
console.log(JSON.stringify(result, null, 2));
