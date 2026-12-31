import sharp from "sharp";
import { publishIndex } from "#search";
import { prepareDocs } from "#documents";
import { exportLibrary } from "#library";
import { packageSkill, packageDemo } from "#skill";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const dest = "site/public";
mkdirSync(".work", { recursive: true });
const skill = "skills/everylandmark";
const expected = new Set();
function approve(name) {
  expected.add(name);
  return join(dest, name);
}
async function prepareArchives() {
  const dir = mkdtempSync(".work/examples-");
  try {
    const entries = await exportLibrary({
      root: process.cwd(),
      dir,
      dest,
      approve,
      tag: process.env.RELEASE_TAG,
    });
    const { archive, count } = packageSkill(process.cwd(), dir);
    copyFileSync(archive, approve("everylandmark.zip"));
    const demo = join(dir, "tideglass-light.zip");
    packageDemo(dir, demo);
    copyFileSync(demo, approve("tideglass-light.zip"));
    return { entries, count };
  } finally {
    rmSync(dir, { recursive: true });
  }
}

const { entries, count } = await prepareArchives();
if (!entries.some((entry) => entry.download)) {
  rmSync(join(dest, "models.zip"), { force: true });
}
copyFileSync(skill + "/LICENSE", approve("license.txt"));
const fonts = [
  "@fontsource-variable/plus-jakarta-sans",
  "@fontsource-variable/fraunces",
  "@fontsource/caveat",
];
const notices = fonts.map((font) => readFileSync("node_modules/" + font + "/LICENSE", "utf8"));
const icons = [
  "Kubai Icons · https://icons.kubai.design/",
  readFileSync("node_modules/kubai-icons-react/LICENSE", "utf8"),
  readFileSync("node_modules/kubai-icons-react/THIRD-PARTY-NOTICES.txt", "utf8"),
  "Social marks · Simple Icons · https://simpleicons.org/",
  "React Simple Icons · https://github.com/icons-pack/react-simple-icons",
  readFileSync("node_modules/@icons-pack/react-simple-icons/LICENSE", "utf8"),
].join("\n");
const runtime = ["next/license.md", "react/LICENSE", "react-dom/LICENSE", "three/LICENSE"].map(
  (file) => file.split("/")[0] + "\n" + readFileSync("node_modules/" + file, "utf8"),
);
writeFileSync(approve("site-credits.txt"), [icons, ...notices, ...runtime].join("\n\n"));
async function socialCard() {
  const label = Buffer.from(`<svg width="1200" height="190" xmlns="http://www.w3.org/2000/svg">
    <g text-anchor="middle" fill="#20201e">
      <text x="600" y="101" font-family="Georgia,serif" font-weight="bold"
        font-size="86" letter-spacing="-4">EveryLandmark</text>
      <text x="600" y="161" font-family="sans-serif" font-size="34">
        Name a city. Find its landmarks. Build them in 3D.
      </text>
    </g>
  </svg>`);
  const models = await sharp("docs/library.webp").resize(1110).png().toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#f8f8f6" } })
    .composite([
      { input: label, left: 0, top: 18 },
      { input: models, left: 45, top: 223 },
    ])
    .png()
    .toFile(approve("share.png"));
}

await socialCard();
prepareDocs(approve);
publishIndex(entries, approve);
const example = entries.find((item) => item.id === "tower-bridge") ?? entries[0];
execFileSync(process.execPath, ["tools/report.mjs", "--example", example.id]);
approve("review.html");
for (const name of ["entry.schema.json", "manifest.schema.json"]) {
  copyFileSync(skill + "/references/" + name, approve(name));
}
writeFileSync(approve(".nojekyll"), "");

for (const file of readdirSync(dest, { recursive: true, withFileTypes: true })) {
  assert(!file.isSymbolicLink());
  if (file.isDirectory()) continue;
  const path = join(file.parentPath, file.name).slice(dest.length + 1);
  assert(expected.has(path), "Unexpected public file: " + path);
}
console.log("Prepared", entries.length, "models for local review and", count, "Skill files");
