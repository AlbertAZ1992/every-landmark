import assert from "node:assert/strict";
import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { digest, publication } from "#rights";
import { poster } from "#poster";
import { imageFor } from "#cleared";
import { record } from "#review";

export const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const candidate = (row) =>
  row.access === "hold" && row.evidence && ["download", "display"].includes(row.route);

function fields(row) {
  const checks = {
    subject: "Building design, later additions and marks",
    geometry: "Mesh ownership, imports and file license",
    references: "Source material, photo use and credits",
    poster: "Exact poster and intended display",
    redistribution: "Downstream redistribution",
    editable: "Editable source and recipe",
  };
  const options =
    row.route === "download" && row.requested === "download"
      ? '<option value="download">Poster and editable ZIP</option>'
      : "";
  const controls = Object.entries(checks).map(([name, label]) => {
    const extra = ["editable", "redistribution"].includes(name) ? ' class="extra"' : "";
    return `<label${extra}><input type="checkbox" required name="${name}"> ${label}</label>`;
  });
  return `<label>Proposed scope <select name="use">
    <option value="">Keep on hold</option>
    <option value="display">Only this poster</option>${options}</select></label>
    <fieldset disabled hidden>
    <legend>Confirm each right for the proposed use</legend>
    ${controls.join("\n")}
    <label>Public basis <textarea name="basis" required minlength="3"></textarea></label>
    <label>Supporting HTTPS source <input name="source" type="url"
      pattern="https://.+" required></label>
    <label>Exact public credit <input name="credit" required minlength="3"></label>
    <label>Review again by (UTC) <input name="expires" type="date" required></label>
    </fieldset>`;
}

export async function views(dir, row) {
  const read = (name) => readFileSync(join(dir, name));
  const { view = [] } = JSON.parse(read("entry.json"));
  const [yaw = 0.5, pitch = 0.27] = view;
  const image = await imageFor(dir);
  assert.equal(digest(image), row.posterHash, "Poster changed during review");
  const frames = [
    ["Exact poster", image],
    ["Reverse", await poster(read("near.glb"), yaw + Math.PI, 0.4)],
    ["Far model", await poster(read("far.glb"), yaw, pitch)],
  ];
  assert.equal(record(dir, row.id).digest, row.digest, "Model changed during review");
  return frames
    .map(
      ([name, bytes]) =>
        '<figure><img alt="" src="data:image/webp;base64,' +
        bytes.toString("base64") +
        '"><figcaption>' +
        name +
        "</figcaption></figure>",
    )
    .join("\n");
}

async function card(root, row) {
  const dir = join(root, "models", row.id);
  const { models } = JSON.parse(readFileSync(join(dir, "manifest.json")));
  const links = row.sources.map(
    (url, i) =>
      '<a rel="noreferrer" target="_blank" href="' +
      escape(url) +
      '">' +
      (i + 1) +
      ". " +
      escape(new URL(url).hostname) +
      "</a>",
  );
  const sizes = ["near", "far"].map(
    (level) =>
      level + " · " + models[level].triangles + " triangles · " + models[level].bytes + " bytes",
  );
  const notes = [row.declaration?.origin, row.declaration?.reuse, ...row.flags]
    .filter(Boolean)
    .map((s) => "<li>" + escape(s) + "</li>");
  return `<article id="${row.id}" data-fingerprint="${row.fingerprint}"
    data-poster="${row.posterHash}">
    <small>${escape(row.city)} · ${escape(row.country)} · Revision ${row.revision}</small>
    <h2>${escape(row.name)}</h2>
    <div class="views">${await views(dir, row)}</div>
    <p>${escape(row.note)}</p>
    <nav>${links.join(" · ")}</nav>
    <details><summary>Model, sources and hashes</summary>
    <p>${escape(row.authors.join(", "))} · ${escape(row.license)}</p>
    <p>${sizes.join("<br>")}<br>${escape(row.replay)}</p>
    <ul>${notes.join("")}</ul>
    <p>Package ${row.digest}<br>Poster ${row.posterHash}<br>Review ${row.fingerprint}</p>
    </details>${fields(row)}</article>`;
}

function editor() {
  const form = document.querySelector("form");
  const cards = Array.from(form.querySelectorAll("article"));
  const button = document.querySelector("button");
  const today = new Date().toISOString().slice(0, 10);
  function update() {
    let total = 0;
    for (const article of cards) {
      const scope = article.querySelector("select").value;
      const fields = article.querySelector("fieldset");
      fields.disabled = fields.hidden = !scope;
      if (scope) total++;
      for (const label of fields.querySelectorAll(".extra")) {
        label.hidden = label.querySelector("input").disabled = scope !== "download";
      }
      fields.querySelector("[type=date]").min = new Date(Date.parse(today) + 86400000)
        .toISOString()
        .slice(0, 10);
    }
    button.disabled = !total;
    button.textContent = "Save draft (" + total + ")";
  }
  function proposal(article) {
    const use = article.querySelector("select").value;
    const { fingerprint, poster } = article.dataset;
    const reviewer = document.querySelector("#reviewer").value.trim();
    const value = { use, fingerprint, posterHash: poster, reviewer, reviewed: today };
    for (const el of article.querySelectorAll("input:enabled,textarea:enabled")) {
      value[el.name] = el.type === "checkbox" ? el.checked : el.value.trim();
    }
    return value;
  }
  form.addEventListener("change", update);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const selected = cards.filter((article) => article.querySelector("select").value);
    if (!selected.length) return;
    const draft = Object.fromEntries(selected.map((article) => [article.id, proposal(article)]));
    const json = new Blob([JSON.stringify(draft, null, 2) + "\n"], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(json);
    a.download = "review-draft.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  update();
}

export async function writeQueue(root, rows, dir) {
  const cards = [];
  const selected = rows.filter(candidate);
  for (const row of selected) cards.push(await card(root, row));
  const nav = selected.map((row) => '<a href="#' + row.id + '">' + escape(row.name) + "</a>");
  const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>EveryLandmark · Private review</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:;
 style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<style>
body{max-width:840px;margin:40px auto;padding:0 5vw;font:16px/1.55 system-ui;color:#202020}
h1,h2{letter-spacing:-.04em;line-height:1.1}h2{margin:6px 0 12px;font-size:32px}
article{padding:38px 0;border-bottom:1px solid #ddd;scroll-margin-top:70px}
small,figcaption{color:#666}a{color:inherit;text-underline-offset:3px}
.views,header{display:flex;gap:12px}figure{flex:1;margin:0}img{width:100%}
header{position:sticky;top:0;background:white;padding:12px 0;align-items:center;flex-wrap:wrap}
select,input,button,textarea{font:inherit;max-width:100%;box-sizing:border-box;padding:6px}
button{background:#181818;border:0;border-radius:22px;padding:9px 18px;color:white}
button:disabled{opacity:.5}fieldset{border:1px solid #ccc;border-radius:12px;margin:16px 0}
label:not([hidden]){display:block;margin:8px 0}nav,details{margin:12px 0;overflow-wrap:anywhere}
textarea,fieldset input:not([type=checkbox]){display:block;width:100%}
@media(max-width:600px){header{position:static}figcaption{font-size:12px}}
</style>
<h1>Private model review</h1>
<p>${selected.length} candidates. Nothing is selected. Review the specific rights for each use.
Keep uncertain items on hold. Never share this page or put private information in a draft.</p>
<p>Saving creates a local proposal only. Verify with
<code>pnpm rights:draft review-draft.json</code>.
Changes are lost on refresh.</p>
<nav>${nav.join(" · ")}</nav>
<form autocomplete="off">
<header><label>Reviewer <input id="reviewer" required minlength="3"
 placeholder="Public name"></label><button disabled>Save draft (0)</button></header>
${cards.join("\n")}</form>
<script>(${editor.toString()})()</script></html>\n`;
  writeFileSync(join(dir, "index.html"), html, { flag: "wx" });
  return selected.length;
}

export function checkDraft(rows, file) {
  const stat = lstatSync(file);
  assert(stat.isFile() && stat.size <= 8 * 1024 * 1024, "Invalid draft file");
  const data = JSON.parse(readFileSync(file));
  assert(data && typeof data === "object" && !Array.isArray(data), "Expected an object");
  const ids = Object.keys(data);
  assert(ids.length, "Empty draft");
  for (const id of ids) {
    const row = rows.find((r) => r.id === id);
    assert(row && candidate(row), "Unavailable review candidate");
    const result = publication(row, data[id]);
    assert(
      result.approval && data[id].posterHash === row.posterHash,
      "Invalid or outdated draft for " + id,
    );
  }
  return ids;
}
