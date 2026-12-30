import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import { routes } from "#preview";
import { repository } from "#downloads";
const read = (path) => readFileSync("site/out/" + path, "utf8");
const page = read("community/index.html");
const report = read("review.html");
test("community links reach the request, submission and review routes", () => {
  for (const target of ["request", "install", "submit", "correction", "maintain", "contribute"]) {
    expect(page).toContain('href="../docs/' + target + '/"');
  }
  expect(page).toContain('href="../review.html"');
  expect(read("docs/submit/index.html")).toContain('href="../../review.html"');
  expect(read("docs/maintain/index.html")).toContain('href="../../community/"');
  const online = process.env.SITE_ISSUES === "1";
  for (const path of ["/pulls", "/issues?q=", "/graphs/contributors"]) {
    expect(page.includes(repository + path)).toBe(online);
  }
  expect(read("docs/submit/index.html").includes(repository + "/compare")).toBe(online);
});
test("the public example renders four actual views from the packaged building", () => {
  const example = JSON.parse(read("examples/tower-bridge/manifest.json"));
  for (const key of ["near", "far"]) {
    expect(report).toContain(example.models[key].sha256);
  }
  expect(report.match(/data:image\/webp;base64/g)).toHaveLength(4);
  expect(report).toContain("Example · Revision");
  expect(report).toContain('href="./community/"');
  expect(report).not.toMatch(/\.work\/|\.private\/|file:\/\/|<script/i);
});
test("community separates the review example from the model authors", () => {
  const rows = JSON.parse(read("catalog.json"));
  const named = rows.filter((row) =>
    row.authors.some((name) => name !== "EveryLandmark contributors"),
  );
  const anchor = page.indexOf('id="contributors"');
  expect(anchor > 0).toBe(named.length > 0);
  expect(page.includes('href="#contributors"')).toBe(named.length > 0);
  expect(page).not.toContain("EveryLandmark contributors");
  expect(page).toContain("Build with the Skill");
  expect(page).toContain("Submit a model");
  expect(page).toContain('aria-label="Explore Tower Bridge in 3D"');
  for (const row of named)
    expect(page.slice(anchor)).toContain('href="../#view/sample/' + row.id + '"');
});

test("all community paths resolve", () => {
  const paths = routes();
  const prefix = process.env.SITE_BASE_PATH ?? "";
  for (const [, ref] of page.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (/^(mailto:|https:)/.test(ref)) continue;
    const url = new URL(ref, "https://example.org" + prefix + "/community/");
    expect(paths.has(url.pathname.slice(prefix.length)), ref).toBe(true);
  }
});

test("visitors can help with evidence and see how the decision was reached", () => {
  const pending = JSON.parse(read("catalog.json")).some(
    (m) => m.rights.access === "hold" && m.rights.route === "research",
  );
  expect(page.includes("Help verify a landmark")).toBe(pending);
  expect(page).toContain("How review works");
  const rights = read("rights/index.html");
  expect(rights).toContain('aria-label="Search model reviews"');
  expect(rights).toContain("Evidence checked");
  expect(rights).toContain("See an example");
  expect(page).toContain('href="../docs/conduct/"');
  expect(read("docs/conduct/index.html")).toContain("Report a problem");
  expect(report).toContain("Both GLBs match the recipe byte for byte");
  expect(report).toContain("Rights checks to follow up");
  expect(report).not.toContain("0 flags for manual review");
  const online = process.env.SITE_ISSUES === "1";
  expect(rights.includes("issues/new?template=correction.md")).toBe(online);
  for (const route of ["contribute", "overview"]) {
    const html = read("docs/" + route + "/index.html");
    expect(html.includes(repository + "/issues/new")).toBe(online);
  }
});
