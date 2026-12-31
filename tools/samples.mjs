import sharp from "sharp";
import { publishIndex } from "#search";
import { prepareDocs } from "#documents";
import { exportLibrary } from "#library";
import { packageSkill, packageDemo } from "#skill";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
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
async function socialCard(items) {
  const modelCount = items.length;
  const cityCount = new Set(items.map((item) => item.city)).size;
  const lineup = [
    { id: "blue-mosque", maxW: 204, maxH: 162, cx: 158 },
    { id: "flatiron", maxW: 136, maxH: 218, cx: 342 },
    { id: "hall-of-prayer", maxW: 204, maxH: 184, cx: 522 },
    { id: "eiffel-tower", maxW: 132, maxH: 266, cx: 704 },
    { id: "himeji-keep", maxW: 170, maxH: 198, cx: 866 },
    { id: "st-pauls", maxW: 186, maxH: 170, cx: 1054 },
  ];
  const hasHeroSet =
    existsSync("site/app/tower.webp") &&
    lineup.every((item) => existsSync("docs/collection/" + item.id + ".webp"));
  if (!hasHeroSet) {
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
    return;
  }

  const bg = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="12" cy="12" r="1.15" fill="#191918" fill-opacity="0.085"/>
      </pattern>
      <linearGradient id="fadeDots" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
        <stop offset="52%" stop-color="#ffffff" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <mask id="dotMask">
        <rect width="1200" height="630" fill="url(#fadeDots)"/>
      </mask>
      <radialGradient id="floorGlow" cx="50%" cy="86%" r="54%">
        <stop offset="0%" stop-color="#e9e4da" stop-opacity="0.82"/>
        <stop offset="68%" stop-color="#f5f3ee" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#faf9f6" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="darkPill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#32312f"/>
        <stop offset="100%" stop-color="#191817"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="#faf9f6"/>
    <rect width="1200" height="630" fill="url(#dots)" mask="url(#dotMask)"/>
    <rect width="1200" height="630" fill="url(#floorGlow)"/>
    <rect x="20" y="20" width="1160" height="590" rx="22" fill="none" stroke="#e4e2dc" stroke-width="1.5"/>
    <text x="322" y="124" text-anchor="start"
      font-family="Georgia, 'Liberation Serif', 'DejaVu Serif', serif"
      font-weight="700" font-size="80" letter-spacing="-2.5" fill="#191918">EveryLandmark</text>
    <text x="600" y="176" text-anchor="middle"
      font-family="-apple-system, BlinkMacSystemFont, 'Liberation Sans', 'DejaVu Sans', sans-serif"
      font-weight="500" font-size="30" letter-spacing="-0.4" fill="#52524f">Name a city. Build its landmarks in 3D.</text>
    <g font-family="-apple-system, BlinkMacSystemFont, 'Liberation Sans', 'DejaVu Sans', sans-serif" font-size="18" font-weight="600">
      <rect x="192" y="204" width="276" height="42" rx="21" fill="#ffffff" stroke="#dad8d2" stroke-width="1.5"/>
      <circle cx="219" cy="225" r="5" fill="#366ba8"/>
      <text x="234" y="231" fill="#232321">${modelCount} Landmarks · ${cityCount} Cities</text>
      <rect x="484" y="204" width="210" height="42" rx="21" fill="#ffffff" stroke="#dad8d2" stroke-width="1.5"/>
      <circle cx="511" cy="225" r="5" fill="#b75937"/>
      <text x="526" y="231" fill="#232321">Near &amp; Far GLBs</text>
      <rect x="710" y="204" width="298" height="42" rx="21" fill="url(#darkPill)"/>
      <circle cx="737" cy="225" r="5" fill="#58b89c"/>
      <text x="752" y="231" fill="#fdfdfc">MIT Skill · Rights-Reviewed</text>
    </g>
    <line x1="64" y1="566" x2="1136" y2="566" stroke="#dedbd3" stroke-width="1.5"/>
    <text x="64" y="594" text-anchor="start"
      font-family="Menlo, Consolas, 'Liberation Mono', monospace"
      font-size="15" fill="#7c7b76">Claude Code · Codex · Cursor · Three.js</text>
    <text x="1136" y="594" text-anchor="end"
      font-family="Menlo, Consolas, 'Liberation Mono', monospace"
      font-size="15" fill="#7c7b76">everylandmark.7mlstudio.com</text>
  </svg>`);

  const fitPoster = async (file, maxW, maxH) => {
    const trimmed = await sharp(file).trim().png().toBuffer();
    const buf = await sharp(trimmed)
      .resize({ width: maxW, height: maxH, fit: "inside" })
      .png()
      .toBuffer();
    const { width, height } = await sharp(buf).metadata();
    return { buf, width, height };
  };

  const brand = await fitPoster("site/app/tower.webp", 64, 84);
  const composites = [{ input: brand.buf, left: 240, top: 48 }];
  const baseline = 550;
  for (const item of lineup) {
    const poster = await fitPoster("docs/collection/" + item.id + ".webp", item.maxW, item.maxH);
    composites.push({
      input: poster.buf,
      left: Math.round(item.cx - poster.width / 2),
      top: Math.round(baseline - poster.height),
    });
  }
  await sharp(bg).composite(composites).png().toFile(approve("share.png"));
}

await socialCard(entries);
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
