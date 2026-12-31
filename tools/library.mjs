import { bundleDownloads, reuseNotice } from "#cleared";
import { screening, digest as hashBytes } from "#rights";
import { modelAsset } from "#downloads";
import assert from "node:assert/strict";
import { bundle, stableFile } from "#artifacts";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeEntry } from "#catalog";
import { audit, readModels, record } from "#review";

const required = ["entry.json", "manifest.json", "near.glb", "far.glb", "LICENSE"];
const featured = ["eiffel-tower", "tower-bridge", "hall-of-prayer", "blue-mosque"];
const order = ({ id }) => (featured.includes(id) ? featured.indexOf(id) : featured.length);
const digest = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

async function publishModel(row, report, options) {
  const { root, dest, approve, dir } = options;
  const { id, name, city, country, revision, authors, license, kind, keys } = row;
  const source = join(root, "models");
  const model = join(source, id);
  const { view = [] } = JSON.parse(readFileSync(join(model, "entry.json")));
  const listing = [id, name, city, country, ...view];
  const data = await makeEntry(listing, source, join(dest, "examples"));
  const base = "examples/" + id + "/";
  const hasRecipe = existsSync(join(model, "recipe.json"));
  const files = hasRecipe ? [...required, "recipe.json"] : [...required];
  if (row.declaration) files.push("rights.json");
  approve(base + "poster.webp");
  const snapshot = join(dir, "packages", id);
  mkdirSync(snapshot, { recursive: true });
  for (const file of files) {
    const path = join(snapshot, file);
    copyFileSync(join(model, file), path);
    stableFile(path);
    if (file === "recipe.json" && report.access === "preview") continue;
    copyFileSync(path, approve(base + file));
  }
  if (report.access === "preview") rmSync(join(dest, base, "recipe.json"), { force: true });
  const archive = join(dir, id + ".zip");
  const filename = base + id + ".zip";
  if (report.access === "download") {
    assert.equal(record(snapshot, id).digest, row.digest, "Changed package: " + id);
    const notice = join(snapshot, "REUSE.txt");
    writeFileSync(notice, reuseNotice(report));
    stableFile(notice);
    files.push("REUSE.txt");
    bundle(snapshot, files, archive);
    copyFileSync(archive, approve(filename));
  } else {
    // A previous build may have offered a now-expired or changed revision.
    rmSync(join(dest, filename), { force: true });
  }
  copyFileSync(join(model, "LICENSE"), approve(base + "license.txt"));
  return {
    ...data,
    schema: "everylandmark-package/0.1",
    revision,
    authors,
    license,
    kind,
    keys,
    hasRecipe: hasRecipe && report.access !== "preview",
    offerDownload: report.access === "download",
    ...(report.access === "download" && {
      download: modelAsset(id, "zip", options.tag ?? ""),
      sha256: digest(archive),
    }),
  };
}

export async function exportLibrary(options) {
  const { root, approve, dir } = options;
  const rows = readModels(root);
  assert(rows.length, "No approved model packages");
  for (const warning of audit(rows)) console.log("Manual review:", warning);
  const reports = screening(rows, root);
  const entries = [];
  for (const row of rows.toSorted((a, b) => order(a) - order(b))) {
    const report = reports.find((r) => r.id === row.id);
    const item = await publishModel(row, report, options);
    const { fingerprint, route, note, access, reason, sources, approval } = report;
    if (approval) {
      assert.equal(
        digest(join(options.dest, item.base, "poster.webp")),
        approval.posterHash,
        "Recheck the changed poster: " + row.id,
      );
    }
    const rights = {
      fingerprint,
      checked: report.evidence?.checked,
      expires: approval?.expires,
      route,
      note,
      access,
      reason,
      sources: approval ? [...new Set([approval.source, ...sources])] : sources,
      credit: approval?.credit,
      decisionHash: approval && hashBytes(JSON.stringify(approval)),
    };
    entries.push({ ...item, rights });
  }
  assert.deepEqual(screening(rows, root), reports, "Decisions changed during the build");
  writeFileSync(approve("catalog.json"), JSON.stringify(entries));
  const archive = join(dir, "models.zip");
  if (bundleDownloads(join(dir, "packages"), reports, archive)) {
    copyFileSync(archive, approve("models.zip"));
  } else {
    rmSync(join(options.dest, "models.zip"), { force: true });
  }
  return entries;
}
