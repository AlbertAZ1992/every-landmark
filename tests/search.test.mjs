import { readFileSync, existsSync } from "node:fs";
import { test, expect } from "vitest";
import sharp from "sharp";
import { routes } from "#preview";

const read = (name) => readFileSync("site/out/" + name, "utf8");
const site = process.env.SITE_URL;
const catalog = JSON.parse(read("catalog.json"));
const structured = (html) =>
  JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1] ?? "null");

test("every landmark has an HTML page with working credits, viewer, image and mesh links", () => {
  const home = read("index.html");
  const files = routes();
  for (const item of catalog) {
    const path = "landmarks/" + item.id + "/";
    expect(home).toContain('href="./' + path + '"');
    const page = read(path + "index.html");
    expect(page).toContain(
      'href="../../#view/' + (item.sample ? "sample" : "model") + "/" + item.id + '"',
    );
    expect(page).toContain('href="../../examples/' + item.id + '/license.txt"');
    for (const [, href] of page.matchAll(/(?:href|src)="(\.\.\/[^"]+)"/g)) {
      const url = new URL(href, "https://example.org/" + path);
      expect(files.has(url.pathname), path + " → " + href).toBe(true);
    }
    if (!site) {
      expect(page).toContain('content="noindex, follow"');
      expect(page).not.toContain('rel="canonical"');
      continue;
    }
    const data = structured(page);
    expect(data).toMatchObject({ "@type": "3DModel", url: site + path, name: item.name });
    if (item.rights.access !== "download") expect(data.encoding).toBeUndefined();
    else
      expect(data.encoding.map((v) => v.contentUrl)).toEqual(
        ["near", "far"].map((tier) => site + "examples/" + item.id + "/" + tier + ".glb"),
      );
    expect(page).toContain('property="og:image" content="' + data.image + '"');
    expect(page).toContain('name="twitter:image" content="' + data.image + '"');
  }
});

test("the public library shares one wide cover and links every model by its own URL", async () => {
  const home = read("index.html");
  const blocks = [...home.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/g)];
  if (!site) {
    expect(blocks).toHaveLength(0);
    expect(home).toContain('content="noindex, follow"');
    return;
  }
  const cover = await sharp("site/out/share.png").metadata();
  expect(cover).toMatchObject({ width: 1200, height: 630, format: "png" });
  expect(home).toContain('property="og:image" content="' + site + 'share.png"');
  expect(home).toContain('name="twitter:card" content="summary_large_image"');
  const list = JSON.parse(blocks[1][1]);
  expect(list).toMatchObject({ "@type": "ItemList", numberOfItems: catalog.length });
  const urls = catalog.map(({ id }) => site + "landmarks/" + id + "/");
  expect(list.itemListElement.map((entry) => entry.url)).toEqual(urls);
  const guide = read("llms.txt");
  for (const url of urls) expect(guide).toContain(url);
});

test("the sitemap contains only indexable pages with distinct titles and descriptions", () => {
  if (!site) {
    for (const name of ["sitemap.xml", "robots.txt", "llms.txt"])
      expect(existsSync("site/out/" + name)).toBe(false);
    return;
  }
  const urls = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const titles = new Set(),
    descriptions = new Set();
  expect(urls).toContain(site + "docs/install/");
  expect(urls).toContain(site + "community/");
  expect(urls.filter((url) => url.includes("/landmarks/"))).toHaveLength(catalog.length);
  for (const url of urls) {
    expect(url.startsWith(site)).toBe(true);
    const page = read(url.slice(site.length) + "index.html");
    expect(page).toContain('rel="canonical" href="' + url + '"');
    expect(page).toContain('property="og:url" content="' + url + '"');
    expect(page).toContain('content="index, follow"');
    titles.add(page.match(/<title>([^<]+)<\/title>/)[1]);
    descriptions.add(page.match(/name="description" content="([^"]+)"/)[1]);
  }
  expect(titles.size).toBe(urls.length);
  expect(descriptions.size).toBe(urls.length);
  expect(structured(read("index.html"))["@type"]).toBe("SoftwareSourceCode");
  expect(read("docs/pr-project/index.html")).toContain('content="noindex, follow"');
  expect(read("llms.txt")).toContain(site + "catalog.json");
  expect(existsSync("site/out/robots.txt")).toBe(!process.env.SITE_BASE_PATH);
});
