import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";

const read = (file) => readFileSync(file, "utf8");
const workflow = (name) => read(".github/workflows/" + name + ".yml");

test("the installable Skill matches the standalone ZIP and its file list", () => {
  const folder = "skills/everylandmark";
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => {
      expect(entry.isFile()).toBe(true);
      return entry.parentPath.slice("skills/".length) + "/" + entry.name;
    })
    .sort();
  const zip = "site/out/everylandmark.zip";
  expect(files).toEqual(read("tools/skill-files.txt").trim().split("\n").sort());
  expect(
    execFileSync("unzip", ["-Z1", zip], { encoding: "utf8" }).trim().split("\n").sort(),
  ).toEqual(files);
  for (const path of files) {
    const data = execFileSync("unzip", ["-p", zip, path]);
    expect(data.equals(readFileSync("skills/" + path)), path).toBe(true);
  }
});

test("the static site carries its runtime and upstream icon notices", () => {
  const credits = read("site/out/site-credits.txt");
  for (const file of [
    "next/license.md",
    "react/LICENSE",
    "react-dom/LICENSE",
    "three/LICENSE",
    "kubai-icons-react/THIRD-PARTY-NOTICES.txt",
  ]) {
    expect(credits, file).toContain(read("node_modules/" + file));
  }
});

test("only a manual public upstream release can publish after the audit", () => {
  const release = workflow("publish");
  expect(release).toContain("github.event.repository.private == false");
  expect(release).toContain("github.ref_name == github.event.repository.default_branch");
  expect(release).toContain("github.repository == 'AlbertAZ1992/every-landmark'");
  expect(release).toContain("workflow_dispatch:");
  expect(release).not.toMatch(/^  (push|pull_request|pull_request_target):/m);
  expect(release).toMatch(/pnpm audit .*\n[^]*pnpm stage-release[^]*gh release create/);
  expect(JSON.parse(read("package.json")).private).toBe(true);
  const review = workflow("models");
  expect(review).toContain("github.event.pull_request.base.sha");
  expect(review).not.toMatch(/pull_request_target|contents: write|secrets\./);
  for (const file of [review, release, workflow("library")]) {
    for (const [, action] of file.matchAll(/uses: (\S+)/g)) {
      expect(action).toMatch(/@[0-9a-f]{40}$/);
    }
  }
});
