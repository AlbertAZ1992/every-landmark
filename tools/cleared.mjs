import assert from "node:assert/strict";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { assemble, bundle, stableFile } from "#artifacts";
import { readModels, audit, record, verifyRecipe } from "#review";
import { digest, hasPublicMesh, screening } from "#rights";
import { poster } from "#poster";

export async function imageFor(dir) {
  const { view = [] } = JSON.parse(readFileSync(join(dir, "entry.json")));
  const [yaw = 0.5, pitch = 0.27] = view;
  return poster(readFileSync(join(dir, "near.glb")), yaw, pitch);
}

export function reuseNotice(row) {
  assert(row.access === "download", "Only downloadable packages have a reuse notice");
  const { credit, source, reviewed, expires } = row.approval;
  const notice = [
    row.name + " · " + row.id + " · revision " + row.revision,
    "",
    "Model authors — " + row.authors.join(", "),
    "Credit — " + credit,
    "File license — " + row.license + " (see LICENSE)",
    "Reference — " + source,
    "Review basis — " + row.approval.basis,
    "",
    "The project reviewed this revision for editable download on " + reviewed + ".",
    "The file license covers the contributors’ work. It grants no endorsement or trademark rights.",
    "Review again by " + expires + " UTC. This date concerns the project review.",
    "Keep the license and credits. Check your intended use of designs, marks and images.",
    "The review does not grant rights beyond the applicable licenses.",
    "",
  ];
  return notice.join("\n");
}

function snapshot(row, root, work) {
  const from = join(root, "models", row.id);
  const dir = join(work, row.id);
  mkdirSync(dir);
  const files = ["entry.json", "manifest.json", "near.glb", "far.glb", "LICENSE"];
  for (const extra of ["recipe.json", "rights.json"]) {
    if (existsSync(join(from, extra))) files.push(extra);
  }
  for (const name of files) copyFileSync(join(from, name), join(dir, name));
  assert.equal(record(dir, row.id).digest, row.digest, "Working files changed during export");
  return { dir, files };
}

async function entry(row, root, out, work, keys) {
  const { id, name, revision, access, approval, license, authors } = row;
  const { dir, files } = snapshot(row, root, work);
  if (hasPublicMesh(row)) verifyRecipe(dir);
  const bytes = await imageFor(dir);
  assert.equal(digest(bytes), approval.posterHash, "Poster changed: " + id);
  const image = id + ".webp";
  writeFileSync(join(out, image), bytes, { flag: "wx" });
  const { credit, expires, source } = approval;
  const item = {
    schema: "everylandmark-package/0.1",
    keys,
    city: row.city,
    country: row.country,
    id,
    name,
    revision,
    access,
    image,
    imageSha256: approval.posterHash,
    credit,
    expires,
    source,
  };
  if (access === "display") return item;
  if (access === "preview") return { ...item, authors, license, offerDownload: false };
  writeFileSync(join(dir, "REUSE.txt"), reuseNotice(row), { flag: "wx" });
  files.push("REUSE.txt");
  for (const path of files) stableFile(join(dir, path));
  const file = id + ".zip";
  bundle(dir, files, join(out, file));
  return { ...item, authors, license, file, sha256: digest(readFileSync(join(out, file))) };
}

// Both callers pass a fresh staging tree containing only the reviewed file snapshots.
export function bundleDownloads(snapshots, reports, archive) {
  const ids = reports
    .filter((row) => row.access === "download")
    .map((row) => row.id)
    .sort();
  if (!ids.length) return false;
  const files = ids.flatMap((id) => {
    const names = readdirSync(join(snapshots, id)).sort();
    assert(names.includes("REUSE.txt"), "Missing review notice for " + id);
    return names.map((name) => id + "/" + name);
  });
  mkdirSync(dirname(archive), { recursive: true });
  bundle(snapshots, files, archive);
  return true;
}

export async function exportCleared(root, out) {
  const models = readModels(root);
  assert(models.length, "Empty collection");
  audit(models);
  const selected = screening(models, root).filter((r) => r.access !== "hold");
  return assemble(out, async (dest, temp) => {
    const work = join(temp, "snapshots");
    mkdirSync(work);
    const items = [];
    const keys = new Map(models.map((model) => [model.id, model.keys]));
    for (const row of selected) items.push(await entry(row, root, dest, work, keys.get(row.id)));
    bundleDownloads(work, selected, join(dest, "all", "models.zip"));
    const current = screening(models, root).filter((r) => r.access !== "hold");
    assert.deepEqual(current, selected, "Decisions changed during export. Rebuild the collection.");
    writeFileSync(join(dest, "index.json"), JSON.stringify(items, null, 2) + "\n", { flag: "wx" });
    return items;
  });
}

const script = process.argv[1];
if (script && existsSync(script) && import.meta.filename === realpathSync(script)) {
  const out = process.argv[2];
  assert(out, "Usage: pnpm rights:export NEW_DIRECTORY");
  const items = await exportCleared(process.cwd(), resolve(out));
  console.log(items.length, "approved items. Use only the output of a successful run.");
}
