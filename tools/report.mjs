import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { poster } from "#poster";
import { researchBatch } from "#rights";
import { lookup } from "#lookup";
import { review } from "#review";

const escape = (input) =>
  String(input).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const list = (items) => items.map((s) => "<li>" + escape(s) + "</li>").join("");
const read = (folder, name) => readFileSync(join(folder, name), "utf8");

function openModel(root, id) {
  const path = join(root, "models", id);
  const entry = JSON.parse(read(path, "entry.json"));
  const data = JSON.parse(read(path, "manifest.json"));
  const license = read(path, "LICENSE");
  return { path, entry, data, license };
}

function size({ data }) {
  const { min, max } = data.models.near;
  const half = (i) => Math.max(Math.abs(min[i]), Math.abs(max[i]));
  return Math.hypot(half(0), half(2));
}

async function anglePair(model, tier, frame, yaw) {
  const bytes = readFileSync(join(model.path, tier + ".glb"));
  const { triangles, sha256 } = model.data.models[tier];
  const images = [];
  for (const angle of [yaw, yaw + Math.PI]) {
    const image = await poster(bytes, angle, frame.pitch, frame);
    images.push(
      '<img alt="' + tier + ' view" src="data:image/webp;base64,' + image.toString("base64") + '">',
    );
  }
  return `<h3>${tier} · ${triangles} triangles · ${bytes.length} bytes</h3>
    <div class="views">${images.join("")}</div><code>${sha256}</code>`;
}

async function panel(model, label, frame, yaw) {
  const { entry, data, license } = model;
  const location = data.site ? JSON.stringify(data.site) : "Unplaced study";
  const near = await anglePair(model, "near", frame, yaw);
  const far = await anglePair(model, "far", frame, yaw);
  return `<section><h2>${label} · Revision ${entry.revision}</h2>
    <b>${escape(data.name)} · ${escape(entry.city)}, ${escape(entry.country)}</b>
    <p>${escape(entry.authors.join(", "))} · ${escape(entry.license)} · ${data.height} m</p>
    ${near}${far}
    <h3>Identity and placement</h3><p>${escape((entry.keys ?? []).join(", "))}</p>
    <p>${escape(location)}</p><p>${escape(data.signature)}</p>
    <h3>Sources</h3><ul>${list(data.sources)}</ul>
    <h3>Estimates</h3><ul>${list(data.estimates)}</ul>
    <details><summary>License and credits</summary><pre>${escape(license)}</pre></details>
    </section>`;
}

function rightsPanel(r) {
  const claims = r.declaration;
  const evidence = claims ? [claims.origin, claims.reuse, claims.subject] : [];
  return `<section><h2>Rights review · ${r.access}</h2>
    <p>${escape(r.replay)}</p>
    <p>Requested use · ${r.requested ?? "not specified"}. ${escape(r.reason)}</p>
    <p>${escape(r.note)}</p><ul>${list([...evidence, ...r.sources, ...r.flags])}</ul>
    <p>Review brand and advertising separately. File checks do not grant permission.</p>
    <code>${r.fingerprint}</code></section>`;
}

function documentFor(id, panels, result, example, batch) {
  const r = result.rights.find((row) => row.id === id);
  const warnings = result.warnings.filter((line) =>
    line.split(" — ")[0].split(" and ").includes(id),
  );
  const link = example ? '<a href="./community/">← Community</a>' : "";
  const help =
    panels.length === 2
      ? "Both revisions use the same camera and scale."
      : "Compare both sides of each model at the same scale.";
  const card = `<article id="${id}">
    ${batch ? '<a href="#_list">↑ All models</a>' : link}<h1>EveryLandmark · ${id}</h1>
    <p>Verify the silhouette, ground contact, scale, evidence, permission and attribution.
    ${help}</p>
    <p>File and geometry checks passed. Publication is a separate decision.</p>
    <p>Possible duplicates for this model · ${warnings.length}.
    Rights checks to follow up · ${r.flags.length}.</p>
    <p>${escape(r.lookup ?? "Offline review. No live lookup performed.")}</p>
    <ul>${list(warnings)}</ul>
    ${rightsPanel(r)}
    <div class="panels">${panels.join("")}</div></article>`;
  return {
    card,
    header: `<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none';
      style-src 'unsafe-inline'; img-src data:">
    <title>EveryLandmark review · ${batch ? "New models" : id}</title>
    <style>
      body{font:15px/1.55 system-ui;color:#1c1c1c;max-width:${panels.length === 1 ? "700px" : "1280px"};margin:4% auto;padding:0 4%;background:#fdfdfc}
      a{color:inherit;text-underline-offset:4px}h2{font-family:Georgia,serif}
      details{padding:12px 0;border-block:1px solid #ddd}
      h1{font:700 2rem Georgia,serif}h3{font-size:14px}code{font-size:11px}
      .panels{display:grid;grid-template-columns:repeat(${panels.length},minmax(0,1fr));gap:4%}
      section{overflow-wrap:anywhere;max-width:700px}pre{white-space:pre-wrap}
      img{width:49%}.views{background:#f7f7f5;border-radius:14px}summary{cursor:pointer}
      @media(max-width:720px){.panels{display:block}}
    </style>
    `,
  };
}

const [arg, path] = process.argv.slice(2);
const candidate = arg === "--candidate" ? resolve(path) : undefined;
const result = review(process.cwd(), candidate);
const example = arg === "--example";
const ids = candidate ? result.ids : [example ? path : arg];
const batch = ids.length > 1;
if (candidate && process.env.EVERYLANDMARK_CONTACT) {
  const proposed = result.rights.filter((row) => ids.includes(row.id));
  const leads = await researchBatch(proposed, lookup);
  for (const [index, row] of proposed.entries()) row.lookup = leads[index].join(" ");
}

async function renderModel(id) {
  assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id ?? ""), "Use inspect-model <id> or --candidate <path>");
  const current = openModel(candidate ?? ".", id);
  const prior = candidate && existsSync(join("models", id)) ? openModel(".", id) : null;
  const [yaw = 0.5, pitch = 0.27] = current.entry.view ?? [];
  const frame = {
    pitch,
    height: Math.max(current.data.height, prior?.data.height ?? 0),
    radius: Math.max(size(current), prior ? size(prior) : 0),
  };
  const panels = [];
  if (prior) panels.push(await panel(prior, "Before", frame, yaw));
  const label = candidate ? "Proposed" : example ? "Example" : "Local";
  panels.push(await panel(current, label, frame, yaw));
  return documentFor(id, panels, result, example, batch);
}

const cards = [];
let header;
for (const id of ids) {
  const rendered = await renderModel(id);
  header ??= rendered.header;
  cards.push(rendered.card);
}
const links = ids.map((id) => `<li><a href="#${id}">${id}</a></li>`).join("");
const menu = batch
  ? `<nav id="_list"><h1>${ids.length} proposed models</h1><ol>${links}</ol></nav>`
  : "";
mkdirSync(".work", { recursive: true });
const target = example ? "site/public/review.html" : ".work/review.html";
writeFileSync(target, header + "<main>" + menu + cards.join("<hr>") + "</main></html>");
console.log(
  "Review",
  ids.join(", "),
  "·",
  result.checked,
  "packages checked ·",
  result.warnings.length,
  "library duplicate warnings",
);
console.log("Open", target, "to inspect the model.");
