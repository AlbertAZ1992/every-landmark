import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { compile } from "#compiler";
import { checkPackage } from "#check";

const text = (value) => typeof value === "string" && value.trim().length >= 3;
const uses = ["display", "download"];
export function publicLink(value) {
  if (!text(value) || !URL.canParse(value)) return false;
  const url = new URL(value);
  return (
    url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    !url.search &&
    url.hostname.includes(".") &&
    !url.hostname.endsWith(".local")
  );
}

export function declaration(data) {
  const keys = ["origin", "reuse", "subject", "sources", "requested"];
  assert(data && Object.keys(data).every((key) => keys.includes(key)), "Unexpected rights field");
  for (const key of ["origin", "reuse", "subject"])
    assert(text(data[key]), "Missing rights." + key);
  assert(
    Array.isArray(data.sources) && data.sources.length && data.sources.every(publicLink),
    "Supply public HTTPS rights sources without query parameters",
  );
  assert(uses.includes(data.requested), "Request display or download");
  return data;
}

const json = (path) => JSON.parse(readFileSync(path));
export const regular = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const hash = (b) => createHash("sha256").update(b).digest("hex");
export const sizes = new Map([
  ["entry.json", 64],
  ["rights.json", 32],
  ["manifest.json", 256],
  ["LICENSE", 128],
  ["recipe.json", 10240],
  ["near.glb", 8192],
  ["far.glb", 8192],
]);

export function payload(bytes) {
  return hash(bytes.subarray(28 + bytes.readUInt32LE(12)));
}

function inspectFiles(dir) {
  assert(lstatSync(dir).isDirectory(), "Expected a real model directory");
  const files = readdirSync(dir).sort();
  const digest = createHash("sha256");
  for (const name of files) {
    const limit = sizes.get(name);
    assert(
      name !== "REUSE.txt",
      "Keep REUSE.txt with the original download. Omit it from your revision folder only.",
    );
    assert(limit, "Unexpected file or folder. Submit only the files in the package guide.");
    const path = join(dir, name);
    const info = lstatSync(path);
    assert(info.isFile() && info.size <= limit * 1024, "Invalid file type or size");
    digest.update(name).update(hash(readFileSync(path)));
    if (name === "recipe.json") assert(Array.isArray(json(path)?.parts), "Invalid recipe");
  }
  return digest.digest("hex");
}

function sourceKey(source) {
  const wiki = /^https?:\/\/(?:www\.)?wikidata\.org\/(?:entity|wiki)\/(Q\d+)\/?(?:[?#]|$)/i;
  const osm =
    /^https?:\/\/(?:www\.)?openstreetmap\.org\/((?:way|node|relation)\/\d+)\/?(?:[?#]|$)/i;
  const q = source.trim().match(wiki);
  if (q) return "wikidata:" + q[1].toUpperCase();
  const way = source.trim().match(osm);
  if (way) return "osm:" + way[1].toLowerCase();
}

function inspectMesh(bytes) {
  const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
  assert(!doc.images?.length && !doc.textures?.length, "Use solid colors without textures");
  assert(!doc.extensionsUsed?.length && !doc.extensionsRequired?.length, "Unsupported extensions");
  assert(!doc.animations?.length && !doc.skins?.length, "Only static geometry is supported");
  const meshes = doc.meshes.flatMap((mesh) => mesh.primitives);
  for (const part of meshes) {
    const pos = doc.accessors[part.attributes.POSITION];
    assert(pos?.type === "VEC3" && pos.componentType === 5126, "Expected float positions");
    assert(!part.targets && !part.extensions, "Unsupported primitive");
  }
  return payload(bytes);
}

export function record(dir, id) {
  const digest = inspectFiles(dir);
  const result = checkPackage(dir);
  assert.equal(result.id, id, "Directory and entry.id differ");
  assert.notEqual(result.kind, "fictional", "Submit a real landmark");
  const { authors, keys = [], license, city, country } = json(join(dir, "entry.json"));
  const { name, site, sources } = json(join(dir, "manifest.json"));
  const claims = join(dir, "rights.json");
  const identities = [...new Set([...keys, ...sources.map(sourceKey).filter(Boolean)])];
  const payloads = ["near", "far"].map((x) => inspectMesh(readFileSync(join(dir, x + ".glb"))));
  return {
    ...result,
    city,
    country,
    name,
    authors,
    keys: identities,
    site,
    license,
    digest,
    payloads,
    declaration: existsSync(claims) ? declaration(json(claims)) : null,
    photoCount: sources.filter((s) => s.includes("commons.wikimedia.org")).length,
  };
}

export function verifyRecipe(dir) {
  const recipe = join(dir, "recipe.json");
  if (!existsSync(recipe)) return "No recipe supplied. Verify the original model manually.";
  const { files, report } = compile(json(recipe));
  for (const [name, data] of files) {
    assert(data.equals(readFileSync(join(dir, name))), "Recipe cannot reproduce " + name);
  }
  assert.deepEqual(report, json(join(dir, "manifest.json")), "Recipe and manifest differ");
  return "Both GLBs match the recipe byte for byte. The manifest matches too.";
}

export function checkSubmission(folder) {
  const dir = resolve(folder);
  const row = record(dir, basename(dir));
  assert(row.declaration, "New models and revisions require rights.json");
  assert(row.city && row.country, "Include city and country in entry.json");
  return {
    id: row.id,
    revision: row.revision,
    identifiers: row.keys,
    credit: row.authors,
    license: row.license,
    replay: verifyRecipe(dir),
    requested: row.declaration.requested,
    decision: "Unreviewed",
    next: "Check for duplicates in the library. A maintainer must verify sources and permissions.",
  };
}

const script = process.argv[1];
if (script && existsSync(script) && import.meta.filename === realpathSync(script)) {
  try {
    assert(process.argv.length === 3, "Usage: node submission.mjs MODEL_FOLDER");
    console.log(JSON.stringify(checkSubmission(process.argv[2]), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
