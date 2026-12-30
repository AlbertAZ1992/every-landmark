import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { assemble, bundle, stableFile } from "#artifacts";

export function packageSkill(root, dir) {
  const source = join(root, "skills");
  const archive = join(dir, "everylandmark.zip");
  const allow = readFileSync(join(root, "tools/skill-files.txt"), "utf8").trim().split("\n");
  assert(new Set(allow).size === allow.length, "Duplicate Skill file");
  for (const name of allow) {
    assert(/^everylandmark\/(?:[a-z]+\/)?[\w.-]+$/.test(name) && !name.includes(".."));
    const file = join(source, name);
    assert(lstatSync(file).isFile() && realpathSync(file) === resolve(file), "Unsafe Skill path");
    const dest = join(dir, name);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(file, dest);
    stableFile(dest);
  }
  bundle(dir, allow, archive);
  const hash = createHash("sha256").update(readFileSync(archive)).digest("hex");
  writeFileSync(join(dir, "SHA256SUMS"), hash + "  everylandmark.zip\n");
  return { archive, count: allow.length };
}

export function packageDemo(dir, archive) {
  const skill = join(dir, "everylandmark");
  const folder = join(dir, "demo");
  const script = join(skill, "scripts/demo.mjs");
  execFileSync(process.execPath, ["--no-experimental-fetch", script, folder]);
  const read = (path) => readFileSync(join(folder, path));
  assert(read("front.png").equals(readFileSync(join(skill, "assets/lighthouse.png"))));
  copyFileSync(join(skill, "LICENSE"), join(folder, "LICENSE"));
  const guide = [
    "Tideglass Light · EveryLandmark",
    "",
    "This fictional lighthouse is the offline Skill example. It has no real location.",
    "Open near.glb in a 3D viewer. Use far.glb for smaller scenes.",
    "Compare front.png and back.png. The right model is the lighter version.",
    "Edit recipe.json and rebuild from this folder with the extracted Skill next to it.",
    "",
    "node ../everylandmark/scripts/build.mjs recipe.json edited",
    "",
    "Keep the accompanying MIT notice with this example.",
    "",
  ];
  writeFileSync(join(folder, "README.txt"), guide.join("\n"));
  const files = [
    "LICENSE",
    "README.txt",
    "near.glb",
    "far.glb",
    "front.png",
    "back.png",
    "manifest.json",
    "recipe.json",
  ];
  for (const name of files) stableFile(join(folder, name));
  bundle(folder, files, archive);
}

const script = process.argv[1];
if (script && existsSync(script) && import.meta.filename === realpathSync(script)) {
  assert(process.argv.length === 3, "Usage: pnpm skill:export NEW_DIRECTORY");
  const result = await assemble(resolve(process.argv[2]), (dir) =>
    packageSkill(process.cwd(), dir),
  );
  console.log(result.count, "Skill files. No model library included.");
}
