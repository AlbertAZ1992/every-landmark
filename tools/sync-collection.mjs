import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readModels } from "#review";
import { digest, ledger } from "#rights";
import { imageFor } from "#cleared";

const curatedSections = [
  ["Towers and spires", ["eiffel-tower", "elizabeth-tower", "cologne-cathedral", "washington-monument"]],
  ["Along the water", ["tower-bridge", "brooklyn-bridge", "belem-tower", "castillo-san-marcos"]],
  ["Sacred spaces", ["hall-of-prayer", "blue-mosque", "giant-wild-goose", "songyue-pagoda"]],
  ["City silhouettes", ["flatiron", "white-tower", "liuhe-pagoda", "xian-bell-tower"]],
  ["Public life", ["us-capitol", "independence-hall", "brandenburg-gate", "lincoln-memorial"]],
  ["Coastal lights", ["cape-hatteras-light", "old-point-loma"]],
  ["Timber and tile", ["longhua-pagoda", "toji-pagoda", "geunjeongjeon", "corner-tower"]],
  ["Gateways and arches", ["arc-de-triomphe", "old-town-bridge-tower", "holstentor", "itsukushima-gate"]],
  ["Domes and spires", ["notre-dame", "st-pauls", "himeji-keep", "round-tower"]],
  ["City landmarks", ["rijksmuseum", "tokyo-station", "sultan-abdul-samad", "queen-victoria-building"]],
  ["Across North America", ["golden-gate", "woolworth", "peace-tower", "old-state-house"]],
  ["World wonders", ["taj-mahal", "angkor-wat", "petra-treasury", "hagia-sophia"]],
  ["Iconic monuments", ["statue-of-liberty", "st-basils-cathedral", "stonehenge"]],
];

const regionOrder = [
  "Europe & Türkiye",
  "Asia, Middle East & Oceania",
  "North America",
  "South America",
  "Africa",
  "Other regions",
];

const countryRegion = new Map([
  // Europe & Türkiye
  ["Austria", "Europe & Türkiye"],
  ["Belgium", "Europe & Türkiye"],
  ["Croatia", "Europe & Türkiye"],
  ["Czechia", "Europe & Türkiye"],
  ["Czech Republic", "Europe & Türkiye"],
  ["Denmark", "Europe & Türkiye"],
  ["Finland", "Europe & Türkiye"],
  ["France", "Europe & Türkiye"],
  ["Germany", "Europe & Türkiye"],
  ["Greece", "Europe & Türkiye"],
  ["Hungary", "Europe & Türkiye"],
  ["Iceland", "Europe & Türkiye"],
  ["Ireland", "Europe & Türkiye"],
  ["Italy", "Europe & Türkiye"],
  ["Netherlands", "Europe & Türkiye"],
  ["Norway", "Europe & Türkiye"],
  ["Poland", "Europe & Türkiye"],
  ["Portugal", "Europe & Türkiye"],
  ["Romania", "Europe & Türkiye"],
  ["Russia", "Europe & Türkiye"],
  ["Spain", "Europe & Türkiye"],
  ["Sweden", "Europe & Türkiye"],
  ["Switzerland", "Europe & Türkiye"],
  ["Turkey", "Europe & Türkiye"],
  ["Türkiye", "Europe & Türkiye"],
  ["Ukraine", "Europe & Türkiye"],
  ["United Kingdom", "Europe & Türkiye"],
  ["Vatican City", "Europe & Türkiye"],
  // Asia, Middle East & Oceania
  ["Australia", "Asia, Middle East & Oceania"],
  ["Cambodia", "Asia, Middle East & Oceania"],
  ["China", "Asia, Middle East & Oceania"],
  ["India", "Asia, Middle East & Oceania"],
  ["Indonesia", "Asia, Middle East & Oceania"],
  ["Iran", "Asia, Middle East & Oceania"],
  ["Israel", "Asia, Middle East & Oceania"],
  ["Japan", "Asia, Middle East & Oceania"],
  ["Jordan", "Asia, Middle East & Oceania"],
  ["Malaysia", "Asia, Middle East & Oceania"],
  ["Myanmar", "Asia, Middle East & Oceania"],
  ["Nepal", "Asia, Middle East & Oceania"],
  ["New Zealand", "Asia, Middle East & Oceania"],
  ["Oman", "Asia, Middle East & Oceania"],
  ["Philippines", "Asia, Middle East & Oceania"],
  ["Saudi Arabia", "Asia, Middle East & Oceania"],
  ["Singapore", "Asia, Middle East & Oceania"],
  ["South Korea", "Asia, Middle East & Oceania"],
  ["Sri Lanka", "Asia, Middle East & Oceania"],
  ["Taiwan", "Asia, Middle East & Oceania"],
  ["Thailand", "Asia, Middle East & Oceania"],
  ["United Arab Emirates", "Asia, Middle East & Oceania"],
  ["Uzbekistan", "Asia, Middle East & Oceania"],
  ["Vietnam", "Asia, Middle East & Oceania"],
  // North America
  ["Canada", "North America"],
  ["Cuba", "North America"],
  ["Guatemala", "North America"],
  ["Mexico", "North America"],
  ["Panama", "North America"],
  ["United States", "North America"],
  // South America
  ["Argentina", "South America"],
  ["Bolivia", "South America"],
  ["Brazil", "South America"],
  ["Chile", "South America"],
  ["Colombia", "South America"],
  ["Ecuador", "South America"],
  ["Peru", "South America"],
  // Africa
  ["Algeria", "Africa"],
  ["Egypt", "Africa"],
  ["Ethiopia", "Africa"],
  ["Kenya", "Africa"],
  ["Mali", "Africa"],
  ["Morocco", "Africa"],
  ["Nigeria", "Africa"],
  ["South Africa", "Africa"],
  ["Tanzania", "Africa"],
  ["Tunisia", "Africa"],
]);

export function regionFor(country) {
  return countryRegion.get(country) ?? "Other regions";
}

function galleryTable(items) {
  const rows = [];
  for (let i = 0; i < items.length; i += 4) {
    const chunk = items.slice(i, i + 4);
    const titles = chunk.map((m) => `[${m.name}](../models/${m.id}/)`);
    const aligns = chunk.map(() => ":---:");
    const images = chunk.map((m) => `[![${m.name}](collection/${m.id}.webp)](../models/${m.id}/)`);
    const cities = chunk.map((m) => m.city);
    const meshes = chunk.map(
      (m) => `[Near](../models/${m.id}/near.glb) · [Far](../models/${m.id}/far.glb)`,
    );
    rows.push(
      [
        "| " + titles.join(" | ") + " |",
        "| " + aligns.join(" | ") + " |",
        "| " + images.join(" | ") + " |",
        "| " + cities.join(" | ") + " |",
        "| " + meshes.join(" | ") + " |",
      ].join("\n"),
    );
  }
  return rows.join("\n\n");
}

export function renderGallery(rows) {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const placed = new Set();
  const sections = [];

  for (const [title, ids] of curatedSections) {
    const items = ids.map((id) => byId.get(id)).filter(Boolean);
    if (!items.length) continue;
    for (const item of items) placed.add(item.id);
    sections.push(`## ${title}\n\n${galleryTable(items)}`);
  }

  const extras = rows.filter((r) => !placed.has(r.id));
  if (extras.length) {
    const byRegion = new Map();
    for (const row of extras) {
      const region = regionFor(row.country);
      const list = byRegion.get(region) ?? [];
      list.push(row);
      byRegion.set(region, list);
    }
    for (const region of regionOrder) {
      const list = byRegion.get(region);
      if (!list?.length) continue;
      list.sort((a, b) => a.name.localeCompare(b.name, "en"));
      sections.push(`## More in ${region}\n\n${galleryTable(list)}`);
    }
  }

  return [
    "# Selected landmarks",
    "",
    "Explore the timber eaves of Liuhe Pagoda and the towers of London.",
    "Each image matches the reviewed poster for its model. Open the model's folder",
    "for the license, creator credits and sources.",
    "",
    "**Select a building** for its source files, license and credits. Select **Near** or",
    "**Far** to open a mesh on GitHub, then choose **Download raw file**.",
    "",
    "[All model folders](../models/) · [Try the examples](../examples/README.md) · [Submit a landmark](submitting-a-model.md)",
    "",
    ...sections.flatMap((section) => [section, ""]),
    "## Working with a model",
    "",
    "Use metres and keep the Y axis pointing up. Both meshes share an origin, so you can",
    "swap them as the camera moves. These are architectural studies. Verify position and",
    "orientation before placing one on a map.",
    "",
    "See the [package format](../skills/everylandmark/references/package.md) for the",
    "manifest, IDs and revision rules. The [model directory](../models/) also includes",
    "any contributions added since this selection was made.",
    "",
  ].join("\n");
}

function renderRegionalIndex(rows) {
  const byRegion = new Map();
  for (const row of rows) {
    const region = regionFor(row.country);
    const cities = byRegion.get(region) ?? new Map();
    const list = cities.get(row.city) ?? [];
    list.push(row);
    cities.set(row.city, list);
    byRegion.set(region, cities);
  }

  const lines = ["| Region | Landmarks |", "| --- | --- |"];
  for (const region of regionOrder) {
    const cities = byRegion.get(region);
    if (!cities?.size) continue;
    let total = 0;
    const cityEntries = [...cities.entries()]
      .sort(([a], [b]) => a.localeCompare(b, "en"))
      .map(([city, items]) => {
        total += items.length;
        const links = items
          .sort((a, b) => a.name.localeCompare(b.name, "en"))
          .map((m) => `[${m.name}](models/${m.id}/)`)
          .join(", ");
        return `**${city}:** ${links}`;
      });
    lines.push(`| **${region} (${total})** | ${cityEntries.join(" · ")} |`);
  }
  return lines.join("\n");
}

export function updateReadme(source, rows) {
  const modelCount = rows.length;
  const downloadCount = rows.filter((r) => r.offerDownload !== false).length;
  const cityCount = new Set(rows.map((r) => r.city)).size;
  const glbCount = modelCount * 2;

  let next = source;
  const replacements = [
    [/\[\d+ landmarks\]\(#included-landmarks\)/, `[${modelCount} landmarks](#included-landmarks)`],
    [
      /\*\*\[\d+ models\]\(docs\/gallery\.md\)\*\* · \*\*\d+ cities\*\* · \*\*\d+ GLBs\*\*/,
      `**[${modelCount} models](docs/gallery.md)** · **${cityCount} cities** · **${glbCount} GLBs**`,
    ],
    [/\[Download (?:all )?\d+ models ↓\]/, `[Download ${downloadCount === modelCount ? "all " : ""}${downloadCount} models ↓]`],
    [
      /### All \d+ models across \d+ cities\n\n(?:\|[^\n]*\n)+/,
      `### All ${modelCount} models across ${cityCount} cities\n\n${renderRegionalIndex(rows)}\n`,
    ],
  ];

  for (const [pattern, replacement] of replacements) {
    assert(pattern.test(next), "Expected README collection block matching " + pattern);
    next = next.replace(pattern, replacement);
  }
  return next;
}

export async function syncCollection(root, { check = false } = {}) {
  const models = readModels(root);
  const { decisions } = ledger(root);
  const cleared = models.filter((m) => Object.hasOwn(decisions, m.id));
  assert(cleared.length > 0, "No reviewed models in rights/decisions.json");

  const collectionDir = join(root, "docs", "collection");
  mkdirSync(collectionDir, { recursive: true });

  const drift = [];
  const written = [];
  const activeFiles = new Set();

  for (const row of cleared) {
    const filename = row.id + ".webp";
    activeFiles.add(filename);
    const filePath = join(collectionDir, filename);
    const bytes = await imageFor(join(root, "models", row.id));
    const actualHash = digest(bytes);
    const expectedHash = decisions[row.id].posterHash;
    assert.equal(
      actualHash,
      expectedHash,
      `Poster hash mismatch for ${row.id}. Re-approve with pnpm rights:approve to update posterHash.`,
    );
    const existing = existsSync(filePath) ? readFileSync(filePath) : null;
    if (!existing || !existing.equals(bytes)) {
      drift.push("docs/collection/" + filename);
      if (!check) {
        writeFileSync(filePath, bytes);
        written.push("docs/collection/" + filename);
      }
    }
  }

  for (const name of readdirSync(collectionDir)) {
    if (!name.endsWith(".webp") || activeFiles.has(name)) continue;
    drift.push("docs/collection/" + name + " (stale)");
    if (!check) {
      unlinkSync(join(collectionDir, name));
      written.push("docs/collection/" + name + " (removed)");
    }
  }

  const galleryPath = join(root, "docs", "gallery.md");
  const nextGallery = renderGallery(cleared);
  const prevGallery = existsSync(galleryPath) ? readFileSync(galleryPath, "utf8") : "";
  if (prevGallery !== nextGallery) {
    drift.push("docs/gallery.md");
    if (!check) {
      writeFileSync(galleryPath, nextGallery);
      written.push("docs/gallery.md");
    }
  }

  const readmePath = join(root, "README.md");
  const prevReadme = readFileSync(readmePath, "utf8");
  const nextReadme = updateReadme(prevReadme, cleared.map((row) => ({
    ...row,
    offerDownload: decisions[row.id].use === "download" && decisions[row.id].offerDownload !== false,
  })));
  if (prevReadme !== nextReadme) {
    drift.push("README.md");
    if (!check) {
      writeFileSync(readmePath, nextReadme);
      written.push("README.md");
    }
  }

  return {
    models: cleared.length,
    cities: new Set(cleared.map((r) => r.city)).size,
    drift,
    written,
  };
}

const script = process.argv[1];
if (script && existsSync(script) && import.meta.filename === realpathSync(script)) {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const unknown = args.filter((a) => a !== "--check");
  assert(!unknown.length, "Usage: pnpm sync:collection [--check]");
  const result = await syncCollection(process.cwd(), { check });
  if (check) {
    if (result.drift.length) {
      console.error("Collection files are out of sync:", result.drift.join(", "));
      console.error("Run `pnpm sync:collection` to regenerate them automatically.");
      process.exitCode = 1;
    } else {
      console.log(
        `Collection in sync: ${result.models} models across ${result.cities} cities (${result.models * 2} GLBs).`,
      );
    }
  } else {
    console.log(
      `Synced ${result.models} models across ${result.cities} cities (${result.models * 2} GLBs).`,
    );
    if (result.written.length) console.log("Updated:", result.written.join(", "));
    else console.log("Already up to date.");
  }
}
