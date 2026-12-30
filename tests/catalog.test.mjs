import { test, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { verify } from "#catalog";
const root = "site/public/";
const read = (path) => readFileSync(root + path);
const items = JSON.parse(read("catalog.json"));

test("the catalog contains exactly the accepted packages", { timeout: 30000 }, () => {
  expect(items.map((x) => x.id).sort()).toEqual(readdirSync("models").sort());
  for (const item of items) {
    expect(item.sample).toBe(true);
    for (const lod of ["near", "far"]) {
      const bytes = read(item.base + lod + ".glb");
      expect(verify(bytes, item[lod])).toEqual(item[lod]);
      expect(() => verify(bytes.subarray(1), item[lod])).toThrow();
    }
    expect(read(item.base + "poster.webp").length).toBeGreaterThan(800);
    expect(read(item.base + "LICENSE")).toEqual(readFileSync("models/" + item.id + "/LICENSE"));
    expect(read(item.base + "license.txt")).toEqual(read(item.base + "LICENSE"));
  }
  expect(existsSync(root + "local")).toBe(false);
});
test("individual downloads preserve credits, license text and the reference list", () => {
  for (const item of items) {
    const file = root + item.base + item.id + ".zip";
    if (item.rights.access !== "download") {
      expect(existsSync(file)).toBe(false);
      expect(item.sha256).toBeUndefined();
      continue;
    }
    for (const name of ["entry.json", "manifest.json", "LICENSE"]) {
      const actual = execFileSync("unzip", ["-p", file, name]);
      expect(actual.equals(readFileSync("models/" + item.id + "/" + name)), item.id).toBe(true);
    }
  }
});
test("a same-size modification is detected", () => {
  const model = items[0];
  const data = read(model.base + "near.glb");
  data[data.length - 1] ^= 2;
  expect(() => verify(data, model.near)).toThrow();
});
test("the downloadable skill has only the explicit file list", () => {
  const files = execFileSync("unzip", ["-Z1", root + "everylandmark.zip"], { encoding: "utf8" });
  expect(files).toBe(readFileSync("tools/skill-files.txt", "utf8"));
  expect(files).not.toMatch(/\.glb|\.env|\.private|\.work/);
});
