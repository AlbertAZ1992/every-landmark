import assert from "node:assert/strict";
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { assemble } from "#artifacts";
import { packageSkill, packageDemo } from "#skill";
import { exportCleared } from "#cleared";
import { digest } from "#rights";

const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function action(name, file, download) {
  const label = escape((download ? "Download " : "View poster of ") + name);
  const icon = download
    ? "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"
    : "M3 12Q12-3 21 12Q12 27 3 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0";
  return [
    '<a href="library/' + escape(file) + '" title="' + label + '"',
    ' aria-label="' + label + '"' + (download ? " download" : "") + ">",
    '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none"',
    ' stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">',
    '<path d="' + icon + '"/></svg></a>',
  ].join("");
}

function card(item) {
  const preview = action(item.name, item.image, false);
  const file = item.access === "download" ? action(item.name, item.file, true) : "";
  return [
    '<article><img alt="" width="220" height="220" src="library/' + item.image + '">',
    "<h3>" + escape(item.name) + "</h3>",
    "<p>" + escape(item.city) + " · r" + item.revision + "</p>",
    '<div class="pair">' + preview + file + "</div>",
    "<small>" +
      (file ? escape(item.license) : item.access === "preview" ? "Preview only" : "Image only") +
      " · </small>",
    "<small>" + escape(item.credit) + " · Review by " + escape(item.expires) + "</small>",
    "</article>",
  ].join("\n");
}

function page(items) {
  const count = items.filter((item) => item.access === "download").length;
  const preview = items.filter((item) => item.access === "preview").length;
  const bulk = count
    ? '<a download href="library/all/models.zip">Download ' +
      count +
      (count === 1 ? " model" : " models") +
      "</a>"
    : "";
  const contents = items.length
    ? items.map(card).join("\n")
    : "<p>No real landmarks are available in this edition.</p>";
  return `<!doctype html>
<html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy"
 content="default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'">
<title>EveryLandmark · Downloads</title>
<style>
body{margin:6vw auto;padding:0 6vw;max-width:840px;font:17px/1.5 system-ui;color:#20201e}
h1{font-size:clamp(32px,7vw,74px);letter-spacing:-.065em;margin:0;line-height:1.12}
h2{letter-spacing:-.04em;margin-bottom:0}h3{margin-bottom:0}
a{color:inherit;text-underline-offset:4px}
header,footer{border-bottom:1px solid #ddd;padding:1.5em 0}
nav{display:flex;flex-wrap:wrap;gap:12px;margin:24px 0}
nav a{border:1px solid #ccc;border-radius:32px;padding:11px 21px;text-decoration:none}
nav a:first-child{color:white;background:#191919;border-color:#191919}
img{max-width:100%;height:auto}small{color:#615f5c}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:24px}
article{overflow-wrap:anywhere;text-align:center}
.pair{display:flex;justify-content:center;color:#555}
.pair a{display:grid;place-items:center;width:42px;height:42px;border-radius:50%}
.pair a:hover,.pair a:focus-visible{background:#f1f1ef;color:#191919}
article p{margin:6px 0}
</style>
<header>
<h1>EveryLandmark</h1>
<p>Name a city. Find its landmarks. Build them in 3D.</p>
<img width="455" src="lighthouse.png" alt="Tideglass Light in two levels of detail">
<nav><a download href="everylandmark.zip">Download Skill</a>
<a download href="tideglass-light.zip">Download demo GLBs</a></nav>
<p>Extract the Skill and copy the everylandmark folder to your agent’s skills directory.
Ask it to find five landmarks in a city and model one from several views.</p>
<small>The separate fictional lighthouse demo includes both GLBs, previews and an editable
recipe. Open near.glb in a 3D viewer.</small>
</header>
<h2>Landmark library</h2>
<p>${count} downloadable · ${preview} preview only · ${items.length - count - preview} image only</p>
${bulk}
<section>${contents}</section>
<footer>
Keep the license and credits with each download. Check the current review before reuse.
<p><a href="library/index.json">Library index</a> · <a href="SHA256SUMS">Checksums</a> ·
<a href="license.txt">Skill license</a></p>
</footer></html>\n`;
}

function inventory(folder, prefix = "") {
  const parent = join(folder, prefix);
  assert(lstatSync(parent).isDirectory(), "Expected an ordinary directory");
  return readdirSync(parent)
    .sort()
    .flatMap((name) => {
      const file = prefix + name;
      const path = join(folder, file);
      const stat = lstatSync(path);
      if (stat.isDirectory()) return [[file + "/", null], ...inventory(folder, file + "/")];
      assert(stat.isFile() && stat.nlink === 1, "Unexpected file type in release");
      return [[file, digest(readFileSync(path))]];
    });
}

async function prepare(root, dir, work) {
  const tools = join(work, "tools");
  mkdirSync(tools);
  const { archive } = packageSkill(root, tools);
  copyFileSync(archive, join(dir, "everylandmark.zip"));
  packageDemo(tools, join(dir, "tideglass-light.zip"));
  const skill = join(tools, "everylandmark");
  copyFileSync(join(skill, "LICENSE"), join(dir, "license.txt"));
  copyFileSync(join(skill, "assets/lighthouse.png"), join(dir, "lighthouse.png"));
  const items = await exportCleared(root, join(dir, "library"));
  writeFileSync(join(dir, "index.html"), page(items));
  const hashes = inventory(dir)
    .filter(([, hash]) => hash)
    .map(([file, hash]) => hash + "  " + file);
  writeFileSync(join(dir, "SHA256SUMS"), hashes.join("\n") + "\n");
  return items.length;
}

export function makeKit(root, out) {
  const project = realpathSync(root);
  return assemble(out, (dir, work) => prepare(project, dir, work));
}

export async function verifyKit(root, out) {
  const work = mkdtempSync(join(tmpdir(), "everylandmark-verify-"));
  try {
    const reference = join(work, "reference");
    const count = await makeKit(root, reference);
    assert.deepEqual(inventory(out), inventory(reference), "Rebuild from current approvals");
    return count;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

const script = process.argv[1];
if (script && existsSync(script) && import.meta.filename === realpathSync(script)) {
  const [mode, dir] = process.argv.slice(2);
  assert(
    ["prepare", "verify"].includes(mode) && dir && process.argv.length === 4,
    "Usage: pnpm public:prepare NEW_DIRECTORY or pnpm public:verify DIRECTORY",
  );
  const fn = mode === "prepare" ? makeKit : verifyKit;
  console.log(await fn(process.cwd(), resolve(dir)), "approved library entries. Local files only.");
}
