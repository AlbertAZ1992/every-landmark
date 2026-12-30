import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

const text = (value) => typeof value === "string" && value.trim().length > 0;
const list = (values) => Array.isArray(values) && values.every(text);
const positive = (value) => Number.isSafeInteger(value) && value > 0;
const vector = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

function keys(values) {
  if (values === undefined) return;
  assert(list(values) && new Set(values).size === values.length, "entry.keys");
  const key = /^(wikidata:Q[1-9][0-9]*|osm:(node|way|relation)\/[1-9][0-9]*)$/;
  assert(
    values.every((value) => key.test(value)),
    "entry.keys identifier",
  );
}

function displayFields({ city, country, view }) {
  for (const label of [city, country]) {
    if (label !== undefined) assert(text(label) && label.length <= 100, "Invalid city or country");
  }
  if (view === undefined) return;
  assert(Array.isArray(view) && view.length === 2 && view.every(Number.isFinite), "entry.view");
  assert(Math.abs(view[1]) <= 1.57, "Invalid view elevation");
}

function entryFields(entry) {
  displayFields(entry);
  keys(entry.keys);
  assert.equal(entry.schema, "everylandmark-package/0.1", "entry.schema");
  assert(text(entry.id) && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(entry.id), "entry.id");
  assert(positive(entry.revision), "entry.revision");
  assert(list(entry.authors) && entry.authors.length > 0, "entry.authors");
  assert(
    text(entry.license) && /^[A-Za-z0-9][A-Za-z0-9.+-]*$/.test(entry.license),
    "entry.license",
  );
  assert(["study", "fictional", "placed"].includes(entry.kind), "entry.kind");
}

function placement(kind, site) {
  if (kind !== "placed") {
    assert.equal(site, null, "site must be null for unplaced work");
    return;
  }
  assert(site, "site required for placement");
  const { lat, lon, heading } = site;
  assert(Number.isFinite(lat) && Math.abs(lat) <= 90, "site.lat");
  assert(Number.isFinite(lon) && Math.abs(lon) <= 180, "site.lon");
  assert(Number.isFinite(heading) && heading >= 0 && heading < 360, "site.heading");
}

function description(data, kind) {
  assert.equal(data.schema, "everylandmark/1", "manifest.schema");
  assert(text(data.name) && text(data.signature), "name and signature");
  assert.equal(data.units, "m", "units must be m");
  assert.deepEqual(data.axes, ["east", "up", "south"], "axes must be east, up, south");
  assert(Number.isFinite(data.height) && data.height > 0, "height");
  assert(list(data.sources) && data.sources.length, "sources");
  assert(list(data.estimates), "estimates");
  placement(kind, data.site);
}

function triangles(gltf, prim) {
  assert.equal(prim.mode ?? 4, 4, "only triangle primitives are supported");
  const count = gltf.accessors[prim.indices ?? prim.attributes.POSITION]?.count;
  assert(positive(count) && count % 3 === 0, "invalid triangle accessor");
  return count / 3;
}

function inspectGLB(buffer) {
  assert(buffer.length >= 28 && buffer.toString("ascii", 0, 4) === "glTF", "GLB magic");
  assert.equal(buffer.readUInt32LE(4), 2, "GLB version");
  assert.equal(buffer.readUInt32LE(8), buffer.length, "GLB length");
  assert.equal(buffer.readUInt32LE(16), 0x4e4f534a, "GLB JSON chunk");
  const end = 20 + buffer.readUInt32LE(12);
  assert(end + 8 <= buffer.length && buffer.readUInt32LE(end + 4) === 0x004e4942, "GLB BIN chunk");
  assert.equal(end + 8 + buffer.readUInt32LE(end), buffer.length, "GLB BIN length");
  const gltf = JSON.parse(buffer.subarray(20, end).toString("utf8"));
  assert.equal(gltf.asset.version, "2.0", "glTF version");
  assert.equal(gltf.buffers.length, 1, "one embedded buffer required");
  assert(!("uri" in gltf.buffers[0]), "external buffer");
  assert(!(gltf.images ?? []).some((image) => "uri" in image), "external image");
  const parts = gltf.meshes.flatMap((mesh) => mesh.primitives);
  return parts.reduce((n, prim) => n + triangles(gltf, prim), 0);
}

function level(tier, info, bytes, height) {
  assert(info, tier + " metadata");
  assert.equal(info.bytes, bytes.length, tier + " byte count");
  assert.equal(info.sha256, createHash("sha256").update(bytes).digest("hex"), tier + " sha256");
  assert(positive(info.triangles), tier + " triangles");
  assert.equal(inspectGLB(bytes), info.triangles, tier + " triangle count");
  assert(vector(info.min) && vector(info.max), tier + " bounds");
  assert(
    info.min.every((x, i) => x <= info.max[i]),
    tier + " inverted bounds",
  );
  assert(Math.abs(info.min[1]) <= 0.001, tier + " ground level");
  assert(Math.abs(info.max[1] - height) <= 0.001, tier + " height");
}

export function checkPackage(folder) {
  const read = (file) => {
    const path = join(folder, file);
    assert(lstatSync(path).isFile(), file + " must be a regular file");
    return readFileSync(path);
  };
  const entry = JSON.parse(read("entry.json"));
  entryFields(entry);
  assert(text(read("LICENSE").toString("utf8")), "LICENSE is empty");
  const manifest = JSON.parse(read("manifest.json"));
  description(manifest, entry.kind);
  for (const key of ["near", "far"]) {
    level(key, manifest.models[key], read(key + ".glb"), manifest.height);
  }
  assert(
    manifest.models.far.triangles < manifest.models.near.triangles,
    "far must use fewer triangles",
  );
  return { id: entry.id, revision: entry.revision, kind: entry.kind };
}

const script = process.argv[1];
if (script && existsSync(script) && import.meta.filename === realpathSync(script)) {
  try {
    assert(process.argv[2], "Usage: node check.mjs <unpacked-folder>");
    console.log(JSON.stringify(checkPackage(process.argv[2])));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
