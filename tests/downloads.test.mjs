import { test, expect } from "vitest";
import { pullRequestUrl, archive, modelAsset, releaseBase } from "#downloads";

test("release links pin a version and keep the bulk archive separate from a model called models", () => {
  const tag = "v1.2.3";
  const url = "https://github.com/AlbertAZ1992/every-landmark/releases/download/v1.2.3/";
  expect(archive("models", "../../", tag)).toBe(url + "models.zip");
  expect(archive("everylandmark", "./", tag)).toBe(url + "everylandmark.zip");
  expect(modelAsset("models", "zip", tag)).toBe(url + "model-models.zip");
  for (const file of ["near.glb", "far.glb", "recipe.json"]) {
    expect(modelAsset("tower", file, tag)).toBe(url + "model-tower." + file);
    expect(modelAsset("tower", file, "")).toBe("./examples/tower/" + file);
  }
  expect(modelAsset("tower", "zip", "")).toBe("./examples/tower/tower.zip");
});
test("release staging rejects missing, floating or untrusted versions", () => {
  for (const bad of [
    undefined,
    "",
    "latest",
    "v01.2.3",
    "v1.2.3/../",
    "v1.2.3?draft",
    "v1.2.3\n",
  ]) {
    expect(() => releaseBase(bad)).toThrow();
  }
});

test("each contribution type prepares the right GitHub draft without submitting", () => {
  const prefix = "https://github.com/AlbertAZ1992/every-landmark/compare/community...";
  for (const type of ["new-model", "update-model", "project"]) {
    const query = "?quick_pull=1&template=" + type + ".md";
    expect(pullRequestUrl("a-builder", "model/bridge", type)).toBe(
      prefix + "a-builder:model/bridge" + query,
    );
    expect(pullRequestUrl("AlbertAZ1992", "docs", type)).toBe(prefix + "docs" + query);
  }
  for (const bad of ["", ".", "../other", "a//b", "a?title=x", "a.lock", "new.", "ref#2"])
    expect(pullRequestUrl("dev", bad, "project")).toBeNull();
  expect(pullRequestUrl("first:second", "docs", "project")).toBeNull();
  expect(pullRequestUrl("dev", "docs", "extra")).toBeNull();
});
