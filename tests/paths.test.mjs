import { archive, modelAsset } from "#downloads";
const tag = process.env.RELEASE_TAG ?? "";
import { readFileSync, existsSync } from "node:fs";
import { test, expect } from "vitest";

const root = "site/out";
const html = readFileSync(root + "/index.html", "utf8");
const catalog = JSON.parse(readFileSync(root + "/catalog.json", "utf8"));
test("the Skill action and model availability describe two different downloads", () => {
  const visible = html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, "").replace(/<[^>]*>/g, "");
  const count = catalog.filter((item) => item.rights.access === "download").length;
  expect(visible).toContain("Get the Skill");
  expect(visible).toContain("Demo GLBs");
  expect(html).toContain('href="' + archive("tideglass-light", "./", tag) + '"');
  expect(visible).toContain(
    count + (count === 1 ? " model" : " models") + " available for download",
  );
  expect(visible).toContain("Downloadable " + count);
  expect(html).toContain('aria-label="Find a city or country"');
  expect(visible).not.toContain("Download ZIP");
  const cards = html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, "");
  expect(cards.match(/class="modelActions"/g) ?? []).toHaveLength(catalog.length);
  expect(cards.match(/data-access="download"/g) ?? []).toHaveLength(count);
  for (const model of catalog) {
    if (model.rights.access !== "download") continue;
    expect(cards).toContain('aria-label="Download ' + model.name + ' ZIP"');
    expect(cards).toContain('aria-label="View ' + model.name + ' in 3D"');
  }
});

test("the review queue keeps pending work out of the download tab", () => {
  const page = readFileSync(root + "/rights/index.html", "utf8");
  const main = page.replace(/<script[^>]*>[\s\S]*?<\/script>/g, "");
  const count = catalog.filter((item) => item.rights.access === "download").length;
  expect(main.replace(/<[^>]*>/g, "")).toContain("Downloadable " + count);
  const tabs = main.match(/<div class="reviewTabs".*?<\/div>/s)?.[0];
  expect(tabs).not.toContain("Review downloads");
  if (catalog.some((r) => r.rights.access === "hold" && r.rights.route === "download")) {
    expect(tabs).toContain("Pending model review");
  }
  expect(main.match(/data-access="download"/g) ?? []).toHaveLength(count);
});

test("sample resources resolve under a subdirectory without reaching the domain root", () => {
  const origin = "https://example.org/every-landmark/";
  const hrefs = catalog.flatMap((item) =>
    [
      "poster.webp",
      "near.glb",
      "far.glb",
      "manifest.json",
      "entry.json",
      "license.txt",
      ...(item.download ? [item.id + ".zip"] : []),
    ].map((file) => item.base + file),
  );
  for (const href of [...hrefs, "./everylandmark.zip", "./license.txt", "./format.md"]) {
    const target = new URL(href, origin);
    expect(target.href).toBe(origin + href.slice(2));
    expect(existsSync(root + "/" + href.slice(2))).toBe(true);
  }
  expect(html).toContain('href="' + archive("everylandmark", "./", tag) + '"');
  const posters = Array.from(
    html.matchAll(/src="(\.\/examples\/[^"]+\/poster.webp)"/g),
    (m) => m[1],
  );
  expect(posters).toHaveLength(catalog.length);
  expect(new Set(posters)).toEqual(new Set(catalog.map((x) => x.base + "poster.webp")));
  expect(html).toContain('aria-label="Explore Hall of Prayer for Good Harvests"');
});
test("all static entry dependencies resolve under an optional mount", () => {
  const prefix = process.env.SITE_BASE_PATH ?? "";
  const deps = Array.from(html.matchAll(/(?:src|href)="(\/[^"]+)"/g), (m) => m[1]);
  expect(deps.length).toBeGreaterThan(0);
  for (const file of deps) {
    expect(file.startsWith(prefix + "/_next/")).toBe(true);
    expect(existsSync(root + file.slice(prefix.length))).toBe(true);
  }
});

test("the library contains unique real models with both schema documents", () => {
  expect(new Set(catalog.map((x) => x.id)).size).toBe(catalog.length);
  expect(existsSync(root + "/showcase")).toBe(false);
  for (const name of ["entry", "manifest"]) {
    const schema = JSON.parse(readFileSync(root + "/" + name + ".schema.json"));
    for (const item of catalog) {
      const data = JSON.parse(readFileSync(root + "/" + item.base + name + ".json"));
      expect(Object.keys(data)).toEqual(expect.arrayContaining(schema.required));
      expect(Object.keys(data).every((key) => key in schema.properties)).toBe(true);
      expect(data.schema).toEqual(schema.properties.schema.const);
    }
  }
});
test("local contribution forms come from the actual issue templates", () => {
  const requests = JSON.parse(readFileSync(root + "/requests.json"));
  for (const name of ["correction", "landmark"]) {
    const source = readFileSync(".github/ISSUE_TEMPLATE/" + name + ".md", "utf8");
    expect(requests[name]).toMatch(/^## /);
    expect(source.trim().endsWith(requests[name])).toBe(true);
  }
  expect(readFileSync(root + "/contributing.md")).toEqual(readFileSync("CONTRIBUTING.md"));
});

test("each model has a viewer and only cleared packages have a download link", () => {
  for (const item of catalog) {
    const href = modelAsset(item.id, "zip", tag);
    const canDownload = item.rights.access === "download";
    expect(item.download).toBe(canDownload ? href : undefined);
    expect(existsSync(root + "/" + item.base + item.id + ".zip")).toBe(canDownload);
    expect(html.includes('href="' + href + '"')).toBe(canDownload);
    if (!canDownload) expect(html).toContain('href="./rights/#' + item.id + '"');
    const kind = item.sample ? "sample" : "model";
    expect(html).toContain('href="#view/' + kind + "/" + item.id + '"');
    expect(html).toContain('src="' + item.base + 'poster.webp"');
  }
  expect(html).toContain('href="./docs/request/"');
  expect(html.includes('href="' + archive("models", "./", tag) + '"')).toBe(
    catalog.some((item) => item.rights.access === "download"),
  );
  expect(html).toContain('href="./docs/submit/"');
  expect(html).not.toContain("360° previews");
});

test("the skyline opens seven real entries with matching preview art", () => {
  const featured = html.match(/<nav[^>]*aria-label="Featured landmarks".*?<\/nav>/s)?.[0];
  const links = Array.from(featured.matchAll(/href="#view\/(sample|model)\/([^"]+)"/g));
  const records = catalog;
  expect(new Set(links.map(([, , id]) => id)).size).toBe(7);
  for (const [, kind, id] of links) {
    const entry = records.find((item) => item.id === id);
    expect(entry.sample).toBe(kind === "sample");
    expect(featured).toContain(entry.base + "poster.webp");
  }
  expect(html).toContain('id="library"');
  expect(html).toContain('href="./docs/guide/"');
});

test("navigation graphics ship inline with the static site and include the icon license", () => {
  const nav = html.match(/<nav aria-label="Main".*?<\/nav>/s)?.[0];
  expect(nav?.match(/kubai-duotone/g)).toHaveLength(4);
  const credit = readFileSync(root + "/site-credits.txt", "utf8");
  expect(credit).toContain(readFileSync("node_modules/kubai-icons-react/LICENSE", "utf8"));
});

test("the homepage describes city discovery and sends coffee to the creator directly", () => {
  expect(html).toContain("Name a city.");
  expect(html).toContain("finds and ranks");
  const header = html.match(/<header[^>]*>.*?<\/header>/s)?.[0];
  expect(header).toMatch(
    /<a[^>]+href="https:\/\/buy\.stripe\.com\/[^"]+"[^>]+aria-label="Buy me a coffee"/,
  );
  expect(header).not.toContain("popover");
  expect(header).toContain("community/");
});
