import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { packageSkill } from "#skill";

test("the Skill alone runs offline and reproduces the published fictional demo", () => {
  const work = mkdtempSync(join(tmpdir(), "skill-only-"));
  try {
    const { archive } = packageSkill(process.cwd(), work);
    expect(readFileSync(archive)).toEqual(readFileSync("site/out/everylandmark.zip"));
    const paths = execFileSync("unzip", ["-Z1", archive], { encoding: "utf8" });
    expect(paths).not.toMatch(/\.glb|\.webp|sydney|paris|tokyo|models\/|\.git\//i);
    const run = (file, ...args) =>
      execFileSync(
        process.execPath,
        ["--no-experimental-fetch", "everylandmark/scripts/" + file + ".mjs", ...args],
        { cwd: work, stdio: "pipe" },
      );
    run("demo", "first");
    run("build", "first/recipe.json", "next");
    const read = (key) => readFileSync(join(work, key));
    for (const name of ["near.glb", "far.glb", "front.png", "back.png", "manifest.json"]) {
      expect(read("first/" + name).equals(read("next/" + name))).toBe(true);
    }
    expect(read("first/front.png").equals(read("everylandmark/assets/lighthouse.png"))).toBe(true);
    expect(JSON.parse(read("first/manifest.json")).sources[0]).toContain("fictional");
    const demo = "site/out/tideglass-light.zip";
    execFileSync("unzip", ["-q", demo, "-d", join(work, "demo")]);
    for (const file of [
      "front.png",
      "back.png",
      "near.glb",
      "far.glb",
      "recipe.json",
      "manifest.json",
    ]) {
      expect(read("demo/" + file).equals(read("first/" + file))).toBe(true);
    }
    expect(read("demo/LICENSE")).toEqual(read("everylandmark/LICENSE"));
    expect(read("demo/README.txt").toString()).toContain("fictional");
    expect(() => run("demo", "first")).toThrow();
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
