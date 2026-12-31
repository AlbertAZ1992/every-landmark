import sharp from "sharp";
import { createHash } from "node:crypto";
import { renderDoc } from "#documents";
import { test, expect } from "vitest";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";

const read = (path) => readFileSync(path, "utf8");

test("each illustrated landmark links to its own package and both levels of detail", () => {
  const gallery = read("docs/gallery.md");
  const ids = new Set();
  const decisions = JSON.parse(read("rights/decisions.json"));
  for (const [, title, id] of gallery.matchAll(/!\[([^\]]+)\]\(collection\/([\w-]+)\.webp\)/g)) {
    expect(ids.has(id)).toBe(false);
    ids.add(id);
    const image = readFileSync("docs/collection/" + id + ".webp");
    expect(createHash("sha256").update(image).digest("hex")).toBe(decisions[id].posterHash);
    const folder = "models/" + id + "/";
    expect(JSON.parse(read(folder + "manifest.json")).name).toBe(title);
    expect(gallery).toContain("](../" + folder + ")");
    for (const file of ["near.glb", "far.glb"])
      expect(gallery).toContain("](../" + folder + file + ")");
    expect(
      readFileSync("docs/collection/" + id + ".webp")
        .subarray(8, 12)
        .toString(),
    ).toBe("WEBP");
  }
  const photos = readdirSync("docs/collection").map((p) => p.replace(/\.webp$/, ""));
  expect([...ids].sort()).toEqual(photos.sort());
  expect(ids.size).toBeGreaterThan(0);
  const catalog = JSON.parse(read("site/out/catalog.json"));
  expect(catalog.map((m) => m.id).sort()).toEqual(readdirSync("models").sort());
});

test("repository links resolve without the website", () => {
  for (const page of [
    "README.md",
    "docs/install.md",
    "docs/gallery.md",
    "examples/README.md",
    "docs/README.md",
  ]) {
    for (const [, path] of read(page).matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
      if (path.startsWith("https://")) continue;
      const file = join(dirname(page), path);
      expect(existsSync(file), file).toBe(true);
    }
  }
});

test("the GitHub cover animates and the handbook keeps its static alternative", async () => {
  const md = read("README.md");
  const image = await sharp("docs/landmarks.webp").metadata();
  expect(image.pages).toBeGreaterThan(1);
  expect(md).toContain('src="site/app/tower.webp"');
  expect(existsSync("site/app/tower.webp")).toBe(true);
  const { html, sections } = renderDoc("README.md", md);
  expect(html).toContain("<h1>EveryLandmark</h1>");
  expect(html).toContain('src="../../library.webp"');
  expect(html).not.toContain("landmarks.webp");
  const ids = sections.map((s) => s.id);
  for (const [, id] of md.matchAll(/\]\(#([a-z-]+)\)/g)) expect(ids).toContain(id);
  expect(() => renderDoc("README.md", md.replace("EveryLandmark", "<script>"))).toThrow();
  expect(() => renderDoc("README.md", md.replace("tower.webp", "external.webp"))).toThrow();
});

test("the README mesh links report the counts from each manifest", () => {
  const rows = read("README.md").matchAll(
    /\[([0-9,]+)(?: triangles)?\]\(models\/([a-z-]+)\/(near|far)\.glb\)/g,
  );
  let checked = 0;
  for (const [, count, id, tier] of rows) {
    const meta = JSON.parse(read("models/" + id + "/manifest.json"));
    expect(meta.models[tier].triangles.toLocaleString("en-US")).toBe(count);
    checked++;
  }
  expect(checked).toBe(6);
});

test("project installs use the bundled Skill name and the right agent flag", () => {
  const name = read("skills/everylandmark/SKILL.md").match(/^name: (.+)$/m)?.[1];
  const base = "npx skills add AlbertAZ1992/every-landmark";
  expect(name).toBe("everylandmark");
  for (const path of ["README.md", "skills/everylandmark/README.md"])
    expect(read(path)).toContain(base + " --skill " + name);
  for (const agent of ["codex", "claude-code", "cursor"])
    expect(read("docs/install.md")).toContain(
      base + " -s " + name + " -a " + agent + " --project\n",
    );
  expect(read("site/out/docs/install/index.html")).toContain(base);
});

test("the launch guide links to versioned downloads without a prelaunch notice", () => {
  const source = read("README.md");
  expect(source).not.toContain("will be live");
  for (const file of ["everylandmark", "models"]) {
    expect(source).toContain("/releases/latest/download/" + file + ".zip");
  }
  const home = read("site/out/index.html");
  expect(home).toContain("npx skills add AlbertAZ1992/every-landmark --skill everylandmark");
  expect(home).toContain('aria-label="Copy install command"');
});

test("the GitHub header opens the gallery and interactive demo directly", () => {
  const source = read("README.md");
  const site = "https://everylandmark.7mlstudio.com/";
  const { html } = renderDoc("README.md", source);
  for (const [label, route] of [
    ["Website", ""],
    ["Gallery", "#library"],
    ["3D demo", "#view/sample/tower-bridge"],
    ["Community", "community/"],
  ]) {
    expect(source).toContain("[" + label + "](" + site + route + ")");
    expect(html).toContain('href="../../' + route + '">' + label + "</a>");
  }
  expect(html).not.toContain(site);
  expect(() => renderDoc("README.md", "[bad](" + site + "//other.host)")).toThrow();
});
