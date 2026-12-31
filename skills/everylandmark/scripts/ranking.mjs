import assert from "node:assert/strict";
import { family } from "#types";

const radians = (x) => (x * Math.PI) / 180;
const earth = 6371008.8;
export function coordinates({ lon, lat }) {
  assert(Number.isFinite(lat) && Math.abs(lat) <= 90, "Invalid latitude");
  assert(Number.isFinite(lon) && Math.abs(lon) <= 180, "Invalid longitude");
}
function distance(a, b) {
  const sin2 = (v) => Math.sin(radians(v) / 2) ** 2;
  const h =
    sin2(a.lat - b.lat) + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * sin2(a.lon - b.lon);
  return 2 * earth * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function local(point, lon, lat) {
  const d = ((lon - point.lon + 540) % 360) - 180;
  return [earth * radians(d) * Math.cos(radians(point.lat)), earth * radians(lat - point.lat)];
}
function inside(site, polygon = []) {
  const ring = polygon.map(([lon, lat]) => local(site, lon, lat));
  let odd = false;
  for (let i = 0; i < ring.length; i++) {
    const [x, y] = ring[i],
      [u, v] = ring[(i + 1) % ring.length];
    if (y > 0 !== v > 0 && x - (y * (u - x)) / (v - y) > 0) odd = !odd;
  }
  return odd;
}

const text = (v) => typeof v === "string" && v.trim().length > 0;
function validateNames(row) {
  for (const field of ["kinds", "aliases"]) {
    const list = row[field];
    if (list !== undefined) assert(Array.isArray(list) && list.every(text), "Invalid " + field);
  }
}

function validateIdentity(row) {
  validateNames(row);
  assert(text(row.name) && text(row.source), "A name and evidence reference are required");
  coordinates(row);
  assert(Array.isArray(row.keys) && row.keys.every(text), "Supply an array of identifiers");
  if (row.footprint === undefined) return;
  assert(Array.isArray(row.footprint) && row.footprint.length >= 3, "Incomplete footprint");
  for (const [lon, lat] of row.footprint) coordinates({ lon, lat });
}

function score(row, metres, radius) {
  const { links = 0, height = 0, signature = "" } = row;
  assert(Number.isSafeInteger(links) && links >= 0, "Invalid mention count");
  assert(Number.isFinite(height) && height >= 0, "Expected height in metres");
  const components = {
    recognition: Math.min(8, Math.log2(1 + links)),
    silhouette: text(signature) ? 4 : 0,
    scale: Math.min(1, height / 320),
    proximity: Math.max(0, 1 - metres / radius),
  };
  const total = Object.values(components).reduce((sum, item) => sum + item, 0);
  return { score: Math.round(total * 100) / 100, components };
}

function names(row) {
  return [row.name, ...(row.aliases ?? [])]
    .map((s) =>
      s
        .normalize("NFKC")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, ""),
    )
    .filter(Boolean);
}

export function conflict(row, other) {
  if (row.keys.some((key) => other.keys.includes(key))) return "shared identifier";
  if (inside(row, other.footprint) || inside(other, row.footprint))
    return "anchor inside footprint";
  const metres = distance(row, other);
  if (metres <= 30) return "nearby anchor";
  if (metres < 250 && names(row).some((s) => names(other).includes(s))) return "nearby name";
}

export function listedUse(item) {
  const { access, expires } = item.rights ?? item;
  if (access === "hold") return "hold";
  if (!["display", "preview", "download"].includes(access)) return "unknown";
  if (!/^\d{4}-\d\d-\d\d$/.test(expires)) return "unknown";
  const until = Date.parse(expires);
  if (!Number.isFinite(until) || new Date(until).toISOString().slice(0, 10) !== expires)
    return "unknown";
  if (until <= Date.now()) return "expired";
  if (access === "download" && !text(item.download ?? item.file)) return "unknown";
  return access;
}

function inventoryRecord(item) {
  if (item.schema !== "everylandmark-package/0.1") {
    validateIdentity(item);
    return { ...item, model: undefined };
  }
  assert(text(item.id) && text(item.name) && text(item.city), "Invalid library entry");
  assert(Number.isSafeInteger(item.revision) && item.revision > 0, "Invalid library revision");
  assert(Array.isArray(item.keys) && item.keys.every(text), "Invalid library keys");
  const { name, keys, id, revision, city } = item;
  const model = { id, revision, listedAccess: listedUse(item) };
  return { name, keys, city, model };
}

function compareInventory(row, other, city) {
  if (!other.model) return conflict(row, other);
  if (row.keys.some((key) => other.keys.includes(key))) return "shared identifier";
  if (!names(city).includes(names({ name: other.city })[0])) return;
  if (names(row).some((s) => names(other).includes(s))) return "same name in city, verify identity";
}

function matches(row, records, city) {
  const hits = [];
  for (const other of records) {
    const reason = compareInventory(row, other, city);
    if (!reason) continue;
    const match = { name: other.name, keys: other.keys, reason };
    if (other.model) match.model = other.model;
    hits.push(match);
  }
  return hits;
}

function screen(row, known, radius, city) {
  if (row.distanceM > radius) return { decision: "outside" };
  if (row.exclusion) return { decision: "skip", reason: row.exclusion };
  const hits = matches(row, known, city);
  if (hits.length) return { decision: "review-existing", matches: hits };
  if (row.family === "artwork" && !text(row.signature)) {
    return { decision: "review-object", reason: "Verify permanent outdoor placement and scale" };
  }
  return { decision: "reserve" };
}

function prepare(row, city, radius, existing) {
  validateIdentity(row);
  const distanceM = distance(city, row);
  const item = { ...row, family: family(row.kinds), distanceM, ...score(row, distanceM, radius) };
  return { ...item, ...screen(item, existing, radius, city), repetition: 0, cluster: 0 };
}

// A soft penalty lets two exceptional landmarks of the same kind both make the cut.
function update(row, chosen) {
  const reason = conflict(row, chosen);
  if (reason) {
    row.decision = "review-overlap";
    row.matches = [{ name: chosen.name, keys: chosen.keys, reason }];
    return;
  }
  if (row.family !== "unknown" && row.family === chosen.family) {
    row.repetition = Math.min(180, Math.round(row.repetition * 100) + 60) / 100;
  }
  const nearby = Math.max(0, 1 - distance(row, chosen) / 1000);
  row.cluster = Math.max(row.cluster, Math.round(nearby * 35) / 100);
}

const priority = (row) => Math.round(100 * (row.score - row.repetition - row.cluster)) / 100;

function shortlist(rows, limit) {
  const selected = [];
  let pool = rows.filter((row) => row.decision === "reserve");
  while (pool.length && selected.length < limit) {
    const best = pool.reduce((a, b) => (priority(a) >= priority(b) ? a : b));
    best.decision = "inspect";
    best.reviewRank = selected.length + 1;
    best.priority = priority(best);
    selected.push(best);
    for (const row of pool) if (row !== best) update(row, best);
    pool = pool.filter((row) => row.decision === "reserve");
  }
  return selected;
}

export function survey(input) {
  const { city, candidates, existing = [], radius = 12000, limit = 20 } = input;
  coordinates(city);
  assert(text(city.name), "City name required");
  assert(Number.isFinite(radius) && radius > 0, "Expected radius in metres");
  assert(Number.isInteger(limit) && limit > 0, "Invalid shortlist length");
  assert(Array.isArray(existing) && Array.isArray(candidates), "Invalid inventory");
  const inventory = existing.map(inventoryRecord);
  const rows = candidates.map((row) => prepare(row, city, radius, inventory));
  rows.sort((a, b) => b.score - a.score || a.distanceM - b.distanceM);
  const selected = shortlist(rows, limit);
  const decisions = [...selected, ...rows.filter((r) => r.decision !== "inspect")];
  return {
    city,
    radius,
    limit,
    inventoryChecked: input.existing !== undefined,
    unplacedComparisons: inventory.filter((row) => row.model).length,
    possiblyTruncated: input.possiblyTruncated,
    warning: input.warning,
    families: [...new Set(selected.map((row) => row.family))],
    decisions,
  };
}
