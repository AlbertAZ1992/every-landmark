import assert from "node:assert/strict";
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { repository } from "#downloads";

export function publishIndex(items, approve) {
  const root = process.env.SITE_URL;
  const mount = process.env.SITE_BASE_PATH ?? "";
  const docs = JSON.parse(readFileSync(".work/handbook.json", "utf8"));
  const guides = docs.filter((page) => page.group !== "Templates");
  const pages = [
    "",
    "community/",
    "rights/",
    ...guides.map((p) => "docs/" + p.slug + "/"),
    ...items.map((item) => "landmarks/" + item.id + "/"),
  ];
  const files = ["sitemap.xml", "llms.txt", "robots.txt"].map(approve);
  if (!root) return clearIndex(files);
  const origin = new URL(root);
  assert(
    origin.protocol === "https:" && root === origin.origin + mount + "/",
    "SITE_URL must use HTTPS, match SITE_BASE_PATH and end with a slash",
  );
  assert.equal(new Set(pages).size, pages.length);
  const links = pages.map((page) => "  <url><loc>" + root + page + "</loc></url>");
  writeFileSync(
    files[0],
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...links,
      "</urlset>",
      "",
    ].join("\n"),
  );
  writeFileSync(
    files[1],
    [
      "# EveryLandmark",
      "",
      "> Free low-poly 3D city landmarks (near & far GLBs) and an open-source MIT AI skill for Claude Code, Codex and Cursor.",
      "",
      "- [Repository](" + repository + ")",
      "- [Contribute a model](" + root + "community/)",
      "- [Model catalog](" + root + "catalog.json)",
      "- [Model rights review](" + root + "rights/)",
      "- [Model licenses and credits](" + root + "docs/package/)",
      "",
      "## Guides",
      "",
      ...guides.map((page) => "- [" + page.label + "](" + root + page.raw + ")"),
      "",
      "## Models and sources",
      "",
      ...items.map(({ name, city, id }) => `- [${name}, ${city}](${root}landmarks/${id}/)`),
      "",
    ].join("\n"),
  );
  if (mount) clearIndex([files[2]]);
  else writeFileSync(files[2], "User-agent: *\nAllow: /\nSitemap: " + root + "sitemap.xml\n");
}

function clearIndex(files) {
  for (const file of files) rmSync(file, { force: true });
}
