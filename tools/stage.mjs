import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";
import { archive, modelAsset, releaseBase } from "#downloads";
import { verifyPublishedReview } from "#rights";
import { reuseNotice } from "#cleared";

const tag = process.env.RELEASE_TAG;
const prefix = releaseBase(tag);
execFileSync(process.execPath, ["tools/rights-report.mjs", "--release"], { stdio: "inherit" });
const source = "site/out";
const root = join(".work", "release", tag);
const downloads = join(root, "downloads");
const pages = join(root, "pages");
const catalog = JSON.parse(readFileSync(join(source, "catalog.json")));
const cleared = JSON.parse(readFileSync(".work/rights/report.json"));
assert.equal(catalog.length, cleared.length, "Rebuild the catalog");
for (const row of cleared) {
  const item = catalog.find((entry) => entry.id === row.id);
  assert(item, "Missing listing: " + row.id);
  verifyPublishedReview(item, row);
  const file = join(source, "examples", row.id, "poster.webp");
  assert.equal(createHash("sha256").update(readFileSync(file)).digest("hex"), row.posterHash);
}
function credits(row) {
  const { id } = row;
  const file = (name) => join(source, "examples", id, name);
  const text = reuseNotice(row);
  const single = execFileSync("unzip", ["-p", file(id + ".zip"), "REUSE.txt"]);
  const all = execFileSync("unzip", ["-p", join(source, "models.zip"), id + "/REUSE.txt"]);
  assert.equal(single.toString(), text, "Stale notice in " + id);
  assert.equal(all.toString(), text, "Stale collection notice for " + id);
  const license = readFileSync(join("models", id, "LICENSE"));
  assert(readFileSync(file("LICENSE")).equals(license), "Stale license: " + id);
  return "model-" + id + ".*\n" + text + "\n" + license.toString();
}

const offered = cleared.filter((row) => row.access === "download");
const notices = offered.map(credits).join("\n\n");
const bulk = join(source, "models.zip");
assert.equal(existsSync(bulk), offered.length > 0, "Rebuild the collection ZIP");
if (offered.length) {
  const paths = execFileSync("unzip", ["-Z1", bulk], { encoding: "utf8" }).trim().split("\n");
  const members = new Set(paths.map((path) => path.split("/")[0]));
  assert.deepEqual(
    members,
    new Set(offered.map((row) => row.id)),
    "Unexpected collection contents",
  );
}
const names = new Set();
const exclude = new Set();
const checksums = [];

function addFile(path, url, digest) {
  assert(url.startsWith(prefix), "Mismatched release URL");
  const name = basename(url);
  assert(/^[a-z0-9.-]+$/.test(name) && !names.has(name), "Invalid or duplicate asset");
  const file = join(source, path);
  assert(statSync(file).size < 2 ** 31, "Split the release into smaller files");
  const sha = createHash("sha256").update(readFileSync(file)).digest("hex");
  if (digest) assert.equal(sha, digest, path);
  copyFileSync(file, join(downloads, name));
  names.add(name);
  checksums.push(sha + "  " + name);
  if (!name.endsWith(".glb")) exclude.add(path);
}

function addModel(item) {
  const { id, base, download, sha256 } = item;
  assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id));
  assert.equal(base, "./examples/" + id + "/");
  if (item.rights.access === "preview") {
    for (const file of [id + ".zip", "recipe.json"])
      assert(!existsSync(join(source, base, file)), "Stale preview asset: " + id);
    for (const tier of ["near", "far"]) {
      const file = tier + ".glb";
      const bytes = readFileSync(join(source, base, file));
      assert(bytes.equals(readFileSync(join("models", id, file))), "Rebuild preview: " + id);
    }
    assert(
      readFileSync(join(source, base, "license.txt")).equals(
        readFileSync(join("models", id, "LICENSE")),
      ),
      "Stale license: " + id,
    );
    return;
  }
  assert.equal(download, modelAsset(id, "zip", tag));
  addFile(join(base, id + ".zip"), download, sha256);
  for (const tier of ["near", "far"]) {
    const name = tier + ".glb";
    addFile(join(base, name), modelAsset(id, name, tag), item[tier].sha256);
  }
  if (item.hasRecipe) addFile(join(base, "recipe.json"), modelAsset(id, "recipe.json", tag));
}

function stagePage(entry) {
  assert(!entry.isSymbolicLink());
  if (entry.isDirectory()) return;
  const file = join(entry.parentPath, entry.name);
  const path = file.slice(source.length + 1);
  if (exclude.has(path)) return;
  assert(!path.endsWith(".zip") && entry.name !== "recipe.json", "Unexpected download");
  assert(!/(^|\/)(local|\.[^/]+)(\/|$)/.test(path) || path === ".nojekyll", path);
  const dest = join(pages, path);
  mkdirSync(join(dest, ".."), { recursive: true });
  copyFileSync(file, dest);
}

const html = readFileSync(join(source, "index.html"), "utf8");
const archives = ["everylandmark", "tideglass-light"];
if (offered.length) archives.unshift("models");
for (const name of archives) {
  assert(html.includes('href="' + archive(name, "./", tag) + '"'), "Rebuild with RELEASE_TAG set");
}
mkdirSync(join(".work", "release"), { recursive: true });
mkdirSync(root);
mkdirSync(downloads);
for (const name of archives) addFile(name + ".zip", archive(name, "./", tag));
for (const item of catalog) addModel(item);
writeFileSync(join(downloads, "CREDITS.txt"), notices);
checksums.push(createHash("sha256").update(notices).digest("hex") + "  CREDITS.txt");
names.add("CREDITS.txt");
assert(names.size < 1000, "Too many release files. Split this collection before publishing.");
writeFileSync(join(downloads, "SHA256SUMS"), checksums.sort().join("\n") + "\n");
for (const file of readdirSync(source, { recursive: true, withFileTypes: true })) stagePage(file);
console.log(root, catalog.length, "models,", names.size + 1, "release files including SHA256SUMS");
