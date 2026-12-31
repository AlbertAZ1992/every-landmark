import assert from "node:assert/strict";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Marked } from "marked";

const skill = "skills/everylandmark/";
const reference = skill + "references/";
const issue = ".github/ISSUE_TEMPLATE/";
const pull = ".github/PULL_REQUEST_TEMPLATE/";
const sources = [
  ["overview", "Overview", "README.md", "Start here"],
  ["install", "Install", "docs/install.md", "Start here"],
  ["guide", "Use the Skill", skill + "README.md", "Start here"],
  ["examples", "Try the examples", "examples/README.md", "Start here"],
  ["inside", "Inside a landmark", "docs/README.md", "Modeling"],
  ["city", "Find landmarks", reference + "city.md", "Modeling"],
  ["photos", "Check photos", reference + "photos.md", "Modeling"],
  ["construction", "Build a model", reference + "construction.md", "Modeling"],
  ["package", "Package format", reference + "package.md", "Modeling", "format.md"],
  ["rights", "Rights and reuse", reference + "rights.md", "Community"],
  ["contribute", "Contributing", "CONTRIBUTING.md", "Community", "contributing.md"],
  ["submit", "Submit a model", "docs/submitting-a-model.md", "Community"],
  ["development", "Development", "docs/development.md", "Community"],
  ["conduct", "Community guidelines", "CODE_OF_CONDUCT.md", "Community"],
  ["maintain", "Review submissions", "MAINTAINERS.md", "Community"],
  ["request", "Request a landmark", issue + "landmark.md", "Templates"],
  ["correction", "Improve a landmark", issue + "correction.md", "Templates"],
  ["bug", "Report a bug", issue + "bug.md", "Templates"],
  ["pr-new-model", "New model", pull + "new-model.md", "Templates"],
  ["pr-update-model", "Model revision", pull + "update-model.md", "Templates"],
  ["pr-project", "Code or docs", pull + "project.md", "Templates"],
  ["pull-request", "Pull request", ".github/pull_request_template.md", "Templates"],
];
const assets = new Map([
  ["docs/structure.webp", "structure.webp"],
  ["examples/palette.webp", "palette.webp"],
  ["docs/library.webp", "library.webp"],
  [skill + "assets/lighthouse.png", "lighthouse.png"],
  [skill + "scripts/types.mjs", "structure-types.txt"],
]);
const targets = new Map([
  ...sources.map(([slug, , path]) => [path, "docs/" + slug + "/"]),
  ...assets,
  ["models/", "#library"],
  ["models/eiffel-tower/", "#view/sample/eiffel-tower"],
  ["models/eiffel-tower/recipe.json", "#format/eiffel-tower"],
  ["docs/gallery.md", "#library"],
  ["models/hall-of-prayer/", "#view/sample/hall-of-prayer"],
  ["models/tower-bridge/", "#view/sample/tower-bridge"],
  [skill + "LICENSE", "license.txt"],
  [reference + "entry.schema.json", "entry.schema.json"],
  [reference + "manifest.schema.json", "manifest.schema.json"],
]);

// The handbook uses a still image in place of the animated GitHub cover.
function readmeBody(source) {
  const opening = '<div align="center">\n\n<img src="site/app/tower.webp" height="68" alt="">\n\n';
  if (!source.startsWith(opening)) return source;
  return source
    .slice(opening.length)
    .replace("\n\n</div>\n", "\n")
    .replace("(docs/landmarks.webp)", "(docs/library.webp)");
}

const website = "https://everylandmark.7mlstudio.com/";
const siteLinks = new Set(["", "#library", "#view/sample/tower-bridge", "community/", "rights/"]);

const github = "https://github.com/AlbertAZ1992/every-landmark/";
const offline = new Map([
  ["issues/new?template=landmark.md", "docs/request/"],
  ["issues/new?template=correction.md", "docs/correction/"],
  ["issues/new?template=bug.md", "docs/bug/"],
  ["issues", "community/"],
  ["pulls", "docs/pull-request/"],
]);

function destination(path, href, image) {
  if (!image && href === "mailto:albertaz1992@gmail.com") return href;
  if (!image && process.env.SITE_ISSUES !== "1" && href.startsWith(github)) {
    const path = offline.get(href.slice(github.length));
    if (path) return "../../" + path;
  }
  if (!image && href.startsWith(website)) {
    const route = href.slice(website.length);
    assert(siteLinks.has(route), "Unknown site route in " + path + ": " + href);
    return "../../" + route;
  }
  if (!image && href.startsWith("https://")) return new URL(href).href;
  const [name, fragment] = href.split("#");
  const file = name ? join(dirname(path), name) : path;
  const mesh = /^models\/([a-z0-9-]+)\/(near|far)\.glb$/.exec(file);
  if (!image && mesh && targets.has("models/" + mesh[1] + "/")) {
    return "../../landmarks/" + mesh[1] + "/";
  }
  const folder = /^models\/([a-z0-9-]+)\/$/.exec(file);
  if (!image && folder && !targets.has(file)) {
    return "../../landmarks/" + folder[1] + "/";
  }
  const target = (image ? assets : targets).get(file);
  assert(target, "Unknown reference in " + path + ": " + href);
  assert(!fragment || /^[a-z0-9-]+$/.test(fragment), "Invalid heading link");
  return "../../" + target + (fragment ? "#" + fragment : "");
}

export function renderDoc(path, markdown) {
  const sections = [];
  const parser = new Marked({
    walkTokens(token) {
      if (token.type === "html") throw Error("Raw HTML in " + path);
      if (token.type === "image" || token.type === "link") {
        token.href = destination(path, token.href, token.type === "image");
      }
    },
    renderer: {
      heading({ depth, text, tokens }) {
        if (depth !== 2) return false;
        const id = text
          .toLowerCase()
          .replace(/[^a-z0-9 ]/g, "")
          .replace(/ +/g, "-");
        assert(id && !sections.some((s) => s.id === id), "Ambiguous heading in " + path);
        sections.push({ id, text });
        return '<h2 id="' + id + '">' + this.parser.parseInline(tokens) + "</h2>\n";
      },
    },
  });
  const html = parser.parse(path === "README.md" ? readmeBody(markdown) : markdown, {
    async: false,
  });
  return { html, sections };
}

function template(slug, title, body) {
  const form = slug === "pull-request" || slug.startsWith("pr-") ? "pull request" : "issue";
  return [
    "# " + title,
    "Copy the template into a new GitHub " + form + " and replace the prompts with your details.",
    "```md\n" + body + "\n```",
    "[Back to contributing](CONTRIBUTING.md)",
  ].join("\n\n");
}

export function prepareDocs(approve) {
  for (const [path, output] of assets) copyFileSync(path, approve(output));
  const requests = {};
  const pages = sources.map(([slug, label, path, group, raw = slug + ".md"]) => {
    copyFileSync(path, approve(raw));
    const source = readFileSync(path, "utf8");
    const meta = { slug, label, raw, group };
    if (group !== "Templates") return { ...meta, ...renderDoc(path, source) };
    const body = source.replace(/^---[\s\S]*?\n---\s*/, "").trim();
    if (slug === "request") requests.landmark = body;
    if (slug === "correction") requests.correction = body;
    return { ...meta, ...renderDoc("README.md", template(slug, label, body)) };
  });
  writeFileSync(approve("requests.json"), JSON.stringify(requests));
  writeFileSync(".work/handbook.json", JSON.stringify(pages));
}
