import { test, expect } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";

const run = (...args) => execFileSync(process.execPath, args, { encoding: "utf8", stdio: "pipe" });
const json = (path) => JSON.parse(readFileSync(path, "utf8"));

test("city example resolves real files, multi-word cities and no results", () => {
  const results = JSON.parse(run("examples/city.mjs", "london"));
  expect(results.map((row) => row.id)).toEqual(
    expect.arrayContaining(["white-tower", "elizabeth-tower", "tower-bridge"]),
  );
  for (const { near, far } of results) {
    for (const level of [near, far]) expect(readFileSync(level.file).length).toBe(level.bytes);
  }
  expect(
    JSON.parse(run("examples/city.mjs", "New York")).some((row) => row.id === "flatiron"),
  ).toBe(true);
  expect(JSON.parse(run("examples/city.mjs", "Missing city"))).toEqual([]);
});

test("changing one material rebuilds both meshes without overwriting files", () => {
  const tmp = mkdtempSync(join(tmpdir(), "everylandmark-palette-"));
  try {
    const original = "models/eiffel-tower/";
    const source = json(original + "recipe.json");
    const before = json(original + "manifest.json");
    const folder = join(tmp, "jade");
    const recolor = (slot, color) =>
      run("examples/recolor.mjs", "eiffel-tower", slot, color, folder);
    expect(() => recolor("invalid", "#123456")).toThrow("Choose a slot");
    expect(() => recolor("iron", "red")).toThrow("hex color");
    recolor("iron", "#218575");
    expect(json(original + "recipe.json")).toEqual(source);
    const after = json(join(folder, "manifest.json"));
    for (const tier of ["near", "far"]) {
      const { triangles, min, max, sha256 } = before.models[tier];
      expect(after.models[tier]).toMatchObject({ triangles, min, max });
      expect(after.models[tier].sha256).not.toBe(sha256);
    }
    expect(() => recolor("iron", "#3856AD")).toThrow();
    expect(json(join(folder, "recipe.json")).colors).toEqual({
      ...source.colors,
      iron: "#218575",
    });
  } finally {
    rmSync(tmp, { recursive: true });
  }
});
