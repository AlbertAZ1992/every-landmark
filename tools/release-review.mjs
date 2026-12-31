import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { hasPublicMesh, digest } from "#rights";
import { escape, views } from "#rights-queue";

const media = [
  "docs/landmarks.webp",
  "docs/library.webp",
  "docs/structure.webp",
  "examples/palette.webp",
  "site/app/tower.webp",
  "skills/everylandmark/assets/lighthouse.png",
  "LICENSE.md",
  "skills/everylandmark/LICENSE",
];

export function material(root) {
  return media.map((path) => {
    const bytes = readFileSync(join(root, path));
    return { path, bytes };
  });
}

function packageIdentity(row) {
  const grant = row.approval;
  const message = "Resolve the review for " + row.id;
  assert(hasPublicMesh(row) && grant, message);
  if (row.access === "preview") {
    assert(grant.offerDownload === false, message);
    assert(
      grant.use === "download" ||
        (grant.use === "preview" && grant.publicSource && grant.interactive),
      message,
    );
  } else {
    assert(grant.use === "download" && grant.offerDownload !== false, message);
  }
  assert(row.fingerprint === grant.fingerprint && row.posterHash === grant.posterHash, message);
  return [row.id, row.digest, row.fingerprint, row.posterHash, grant];
}

export function reviewDigest(rows, assets) {
  assert(rows.length && assets.length, "An empty review cannot be published");
  const packages = rows.map(packageIdentity).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const files = assets.map(({ path, bytes }) => [path, digest(bytes)]);
  return digest(JSON.stringify({ packages, files }));
}

export function verifyReview(rows, assets, expected) {
  const actual = reviewDigest(rows, assets);
  assert(actual === expected, "Review does not match. Inspect the current edition again.");
}

function asset({ path, bytes }) {
  const label = escape(path);
  if (path.includes("LICENSE")) {
    return `<details><summary>${label}</summary><pre>${escape(bytes)}</pre></details>`;
  }
  const type = path.endsWith(".png") ? "png" : "webp";
  const src = "data:image/" + type + ";base64," + bytes.toString("base64");
  return `<figure><img alt="${label}" src="${src}"><figcaption>${label}</figcaption></figure>`;
}

function controls(name) {
  return `<fieldset><legend>${escape(name)}</legend>
    <label><input type="radio" name="${escape(name)}" value="pass"> Confirm</label>
    <label><input type="radio" name="${escape(name)}" value="hold"> Hold for changes</label>
  </fieldset>`;
}

function sourceLink(url) {
  return `<a href="${escape(url)}" rel="noreferrer noopener" target="_blank">
    ${escape(new URL(url).hostname)} ↗</a>`;
}

async function item(root, row, number) {
  const dir = join(root, "models", row.id);
  const grant = row.approval;
  const sources = [...new Set([grant.source, ...row.sources])].map(sourceLink);
  const license = readFileSync(join(dir, "LICENSE"), "utf8");
  const notes = [
    row.declaration?.subject,
    row.declaration?.origin,
    row.declaration?.reuse,
    ...row.flags,
  ]
    .filter(Boolean)
    .map((s) => "<p>" + escape(s) + "</p>");
  return `<article id="model-${number}">
    <small>${number} · ${escape(row.city)} · ${escape(row.country)} · v${row.revision}</small>
    <h2>${escape(row.name)}</h2>
    <div class="views">${await views(dir, row)}</div>
    <p><b>${row.access === "preview" ? "3D preview only" : "Downloadable"}</b> · ${escape(grant.basis)}</p>
    <p class="sources">${sources.join(" ")}</p>
    <p><b>Credit</b> · ${escape(grant.credit)}</p>
    <p><b>Initial review</b> · ${escape(grant.reviewer)} · Expires ${escape(grant.expires)}</p>
    ${notes.join("")}
    <details><summary>File license, evidence and checksums</summary>
    <p>${escape(row.note)}</p>
    <p>Package ${row.digest}<br>Poster ${row.posterHash}<br>Evidence ${row.fingerprint}</p>
    <pre>${escape(license)}</pre></details>
    ${controls(row.id)}</article>`;
}

function progress(code) {
  const blocks = Array.from(document.querySelectorAll("article"));
  const show = document.querySelector("#show");
  const result = document.querySelector("#result");
  const count = document.querySelector("output");
  function refresh() {
    const ready = blocks.filter((b) => b.querySelector('input[value="pass"]:checked'));
    const held = blocks.filter((b) => b.querySelector('input[value="hold"]:checked'));
    const total = ready.length + " of " + blocks.length;
    count.textContent = total + " confirmed · " + held.length + " held";
    show.disabled = ready.length !== blocks.length;
    result.hidden = true;
    result.querySelector("code").textContent = "";
  }
  document.querySelector("#next").onclick = () => {
    const next =
      blocks.find((b) => !b.querySelector("input:checked")) ??
      blocks.find((b) => b.querySelector('input[value="hold"]:checked'));
    (next ?? show).scrollIntoView();
    (next?.querySelector("input") ?? show).focus({ preventScroll: true });
  };
  document.addEventListener("change", refresh);
  show.onclick = () => {
    refresh();
    if (show.disabled) return;
    result.querySelector("code").textContent = code;
    result.hidden = false;
    result.scrollIntoView();
  };
  refresh();
}

const styles = `
*{box-sizing:border-box}
body{margin:0 auto 64px;padding:0 5vw;max-width:940px;color:#202020;font:16px/1.55 system-ui}
h1,h2{letter-spacing:-.04em;line-height:1.1}h1{margin:48px 0 18px;font-size:clamp(34px,5vw,50px)}
h2{margin:6px 0 20px;font-size:32px}a,summary{color:inherit;text-underline-offset:4px}
header,fieldset,.sources{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
header{position:sticky;top:0;background:white;padding:14px 0;border-bottom:1px solid #ddd}
output{margin-right:auto;font-variant-numeric:tabular-nums}
button{background:#202020;color:white;border:0;padding:9px 16px;border-radius:26px;font:inherit}
button,summary,label,input{cursor:pointer}button:disabled{opacity:.4;cursor:default}
input{accent-color:black;width:17px;height:17px;vertical-align:middle}
fieldset{border:0;border-radius:14px;background:#f6f5f2;padding:16px;margin:22px 0 0}
legend{position:absolute;clip-path:inset(100%)}
article{padding:40px 0;border-bottom:1px solid #ddd;scroll-margin-top:78px}
.views,.media{display:grid;gap:12px;grid-template-columns:repeat(3,minmax(0,1fr))}
.media{grid-template-columns:repeat(2,minmax(0,1fr));align-items:center}
figure{margin:0;text-align:center}img{width:100%;object-fit:contain}
.media img{max-height:240px}figcaption,small{font-size:14px;color:#666}
p,pre,code,details,figure{overflow-wrap:anywhere}pre{white-space:pre-wrap;font-size:13px}
details{margin:14px 0}#result{scroll-margin-top:140px;padding-top:24px}
code{user-select:all;background:#f6f5f2;padding:12px;display:block}
@media(max-width:620px){body{font-size:15px}header{font-size:13px;gap:6px}
output{width:100%}button{padding:8px 12px}article{scroll-margin-top:110px}
.media{grid-template-columns:1fr}.views{gap:4px}figcaption{font-size:12px}}
`;

export async function checklist(root, rows, art) {
  const stamp = reviewDigest(rows, art);
  const cards = [];
  for (const row of rows) cards.push(await item(root, row, cards.length + 1));
  const images = art.filter((a) => !a.path.includes("LICENSE"));
  const terms = art.filter((a) => a.path.includes("LICENSE"));
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<title>EveryLandmark · Release review</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:;
 style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<style>${styles}</style>
<h1>Release review</h1>
<p>Review ${rows.length} models and the project artwork. Check each design,
source, license, credit and editable file. Confirm only the uses you have verified.
If anything is unclear, hold the release and fix that item first.</p>
<p>This private page saves nothing. Closing or refreshing clears your choices.
The review code identifies these files. It cannot grant permission or publish them.</p>
<header><output aria-live="polite"></output>
<button id="next">Next pending</button>
<button id="show" disabled>Show code</button></header>
${cards.join("\n")}
<article><small>Final check</small><h2>Artwork and licenses</h2>
<div class="media">${images.map(asset).join("\n")}</div>${terms.map(asset).join("\n")}
${controls("Artwork and licenses")}</article>
<section id="result" hidden><h2>Review code</h2>
<p>Copy this code into the manual release form after independent approval.
Keep the reviewer’s identity and decision in your review record.</p><code></code></section>
<script>(${progress.toString()})("${stamp}")</script></html>\n`;
}
