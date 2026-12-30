import { correctionText } from "#filter";
import { archive } from "#downloads";
import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { routes } from "#preview";

const read = (path) => readFileSync(path, "utf8");
const html = (name) => read("site/out/docs/" + name + "/index.html");

test("a correction identifies the reviewed model without echoing arbitrary query text", () => {
  const template = read(".github/ISSUE_TEMPLATE/correction.md");
  const models = JSON.parse(read("site/out/catalog.json"));
  expect(correctionText(template, models, "tower-bridge")).toContain(
    "Tower Bridge · London · tower-bridge · r1",
  );
  expect(correctionText(template, models, "<unknown>")).toBe(template);
  const path = "docs/correction/?model=tower-bridge";
  expect(read("site/out/landmarks/tower-bridge/index.html")).toContain(path);
  if (process.env.SITE_ISSUES !== "1") expect(read("site/out/rights/index.html")).toContain(path);
});

test("the library, contribution guide and templates are usable from static HTML", () => {
  expect(read("site/out/index.html")).toContain('href="./docs/contribute/"');
  expect(html("contribute")).toContain("Gateway Arch");
  expect(html("contribute")).toContain('href="../../docs/request/"');
  expect(html("contribute")).toContain('href="../../docs/correction/"');
  expect(html("submit")).toContain("node tools/review.mjs");
  expect(html("request")).toContain("What landmark should we add?");
  expect(html("correction")).toContain("Which landmark?");
  expect(html("pull-request")).toContain("What changed?");
  expect(read("site/out/overview.md")).toEqual(read("README.md"));
  expect(read("site/out/submit.md")).toEqual(read("docs/submitting-a-model.md"));
  expect(read("site/out/guide.md")).toEqual(read("skills/everylandmark/README.md"));
  if (process.env.SITE_ISSUES !== "1") {
    expect(html("correction")).not.toContain("/issues/new?");
  } else {
    const repo = "https://github.com/AlbertAZ1992/every-landmark";
    expect(html("correction")).toContain(repo + "/issues/new?template=correction.md");
    expect(html("request")).toContain(repo + "/issues/new?template=landmark.md");
  }
});

test("every page, file and document section resolves under the site mount", () => {
  const mount = process.env.SITE_BASE_PATH ?? "";
  const root = "https://example.org" + mount;
  const files = routes();
  const docs = readdirSync("site/out/docs", { withFileTypes: true }).filter((d) => d.isDirectory());
  expect(docs.length).toBeGreaterThanOrEqual(12);
  for (const { name } of docs) {
    const url = root + "/docs/" + name + "/";
    for (const [, href] of html(name).matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (href.startsWith("mailto:")) {
        expect(href).toBe("mailto:albertaz1992@gmail.com");
        continue;
      }
      if (/^(https:|data:)/.test(href)) continue;
      const link = new URL(href, url);
      expect(link.href.startsWith(root + "/"), href).toBe(true);
      const key = link.pathname.slice(mount.length);
      expect(files.has(key), url + " → " + href).toBe(true);
      if (link.hash && key.startsWith("/docs/")) {
        expect(read(files.get(key))).toContain('id="' + link.hash.slice(1) + '"');
      }
    }
  }
});

test("the handbook keeps the original source and section links alongside the guide", () => {
  const submit = html("submit");
  expect(submit).toContain('href="../../submit.md"');
  expect(submit).toContain('href="../../#view/sample/belem-tower"');
  expect(submit).toContain('aria-label="On this page"');
  expect(submit).toContain('aria-current="location"');
  expect(html("request")).not.toContain('aria-label="On this page"');
  expect(html("request")).toContain('class="language-md"');
  expect(html("overview")).toContain(
    'href="' + archive("everylandmark", "../../", process.env.RELEASE_TAG ?? "") + '"',
  );
});

test("the gallery and handbook separate creator support from community actions", () => {
  const gallery = read("site/out/index.html");
  const support = gallery.match(/href="(https:\/\/buy\.stripe\.com\/[^"]+)"/)?.[1];
  expect(support).toBeTruthy();
  const pages = [
    [gallery, "./"],
    [html("submit"), "../../"],
  ];
  for (const [page, root] of pages) {
    const footer = page.match(/<footer[^>]*>.*?<\/footer>/s)?.[0];
    expect(footer).toContain('id="footer"');
    expect(footer).toContain('href="' + support + '"');
    expect(footer).toContain('href="https://github.com/AlbertAZ1992"');
    expect(footer).toContain('href="mailto:albertaz1992@gmail.com"');
    expect(footer).toContain("Albert Zhang on Xiaohongshu");
    expect(footer).toContain("Albert Zhang on Threads");
    expect(footer).toContain("Albert Zhang on X");
    expect(footer.includes("github.com/AlbertAZ1992/every-landmark")).toBe(
      process.env.SITE_ISSUES === "1",
    );
    const links = footer.match(/<nav aria-label="Community">.*?<\/nav>/s)?.[0];
    for (const slug of ["request", "submit", "correction"]) {
      expect(links).toContain('href="' + root + "docs/" + slug + '/"');
    }
    expect(links).not.toContain(support);
  }
  expect(read("site/out/site-credits.txt")).toContain(
    read("node_modules/@icons-pack/react-simple-icons/LICENSE"),
  );
});

test("More by Albert points to the web and iOS products", () => {
  const section = html("overview").match(/<nav [^>]*aria-label="More by Albert">.*?<\/nav>/s)?.[0];
  expect(section.match(/<a /g)).toHaveLength(2);
  expect(section).toContain('href="https://everycitymap.com/"');
  expect(section).toContain('href="https://ohmycity.7mlstudio.com/"');
  expect(section).toContain("EveryCityMap");
  expect(section).toContain("OhMyCity");
  expect(section).toContain("(Web)");
  expect(section).toContain("(iOS app)");
});

test("the README leads to models, the contributor path and the offline reviewer", () => {
  const overview = html("overview");
  expect(overview).toContain('href="../../#library"');
  expect(overview).toContain('href="../../#view/sample/tower-bridge"');
  expect(overview).toContain('href="../../docs/maintain/#review-a-contribution"');
  expect(overview).toContain('src="../../library.webp"');
  expect(read("site/out/maintain.md")).toEqual(read("MAINTAINERS.md"));
  expect(html("maintain")).toContain("pnpm inspect-model tower-bridge");
  expect(html("development")).toContain("catalog.json");
  expect(html("submit")).toContain("pnpm inspect-model gateway-arch");
});

test("three PR templates, the default checklist and bug reports work without login", () => {
  for (const kind of ["new-model", "update-model", "project"]) {
    const path = ".github/PULL_REQUEST_TEMPLATE/" + kind + ".md";
    expect(read("site/out/pr-" + kind + ".md")).toBe(read(path));
    expect(html("pr-" + kind)).toContain("GitHub pull request");
    expect(html("submit")).toContain('value="' + kind + '"');
    expect(html("contribute")).toContain('href="../../docs/pr-' + kind + '/"');
  }
  expect(html("bug")).toContain("What happened?");
  expect(html("pull-request")).toContain("Prepare a pull request");
  expect(html("submit")).toContain("Fork owner");
});
