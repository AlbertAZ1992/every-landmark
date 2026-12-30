import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect } from "vitest";
import { exportCleared, imageFor, reuseNotice } from "#cleared";
import { makeKit, verifyKit } from "#public";
import { survey } from "#ranking";
import { exportLibrary } from "#library";
import { readModels } from "#review";
import { screening, digest } from "#rights";

test("a contribution keeps its own license when the package is redistributed", () => {
  const text = reuseNotice({
    id: "fictional",
    access: "download",
    authors: ["Example team"],
    license: "CC-BY-4.0",
    approval: { credit: "Example team", basis: "Original work" },
  });
  expect(text).toContain("CC-BY-4.0");
  expect(text).not.toContain("MIT");
});

test(
  "an export only includes the approved revision and approved medium",
  { timeout: 20000 },
  async () => {
    const root = mkdtempSync(join(tmpdir(), "el-approval-"));
    const id = "tower-bridge";
    const dir = join(root, "models", id);
    const out = (key) => join(root, key);
    cpSync(join("models", id), dir, { recursive: true });
    mkdirSync(out("rights"));
    const save = (name, data) =>
      writeFileSync(out("rights/" + name + ".json"), JSON.stringify(data));
    const evidence = JSON.parse(readFileSync("rights/evidence.json"));
    save("evidence", { [id]: evidence[id] });
    const [report] = screening(readModels(root), root);
    const grant = {
      use: "display",
      fingerprint: report.fingerprint,
      poster: true,
      geometry: true,
      subject: true,
      references: true,
      credit: "Test credit",
      source: "https://example.org/grant",
      reviewer: "Fixture only",
      basis: "Test permit",
      reviewed: "2020-01-01",
      expires: "2099-01-01",
      posterHash: digest(await imageFor(dir)),
    };
    save("decisions", { [id]: grant });
    cpSync("skills/everylandmark", out("skills/everylandmark"), { recursive: true });
    cpSync("tools/skill-files.txt", out("tools/skill-files.txt"));
    expect(await makeKit(root, out("stills"))).toBe(1);
    const stills = readFileSync(out("stills/index.html"), "utf8");
    expect(stills).toContain("Image only");
    expect(stills).not.toContain(id + ".zip");
    expect(stills).not.toContain("all/models.zip");
    const [display] = await exportCleared(root, out("display"));
    function listedAccess(item) {
      const city = { name: "London", lat: 51.5, lon: -0.12 };
      const candidates = [
        { ...city, name: "Bridge", source: "Inventory", keys: ["wikidata:Q83125"] },
      ];
      const review = survey({ city, candidates, existing: [item] });
      return review.decisions[0].matches[0].model.listedAccess;
    }
    expect(listedAccess(display)).toBe("display");
    expect(display.credit).toBe("Test credit");
    expect(readdirSync(out("display")).sort()).toEqual(["index.json", id + ".webp"]);
    expect(display.file).toBeUndefined();
    expect(display.imageSha256).toBe(grant.posterHash);
    await expect(exportCleared(root, out("display"))).rejects.toThrow("fresh");
    save("decisions", { [id]: { ...grant, posterHash: "0".repeat(64) } });
    await expect(exportCleared(root, out("badPoster"))).rejects.toThrow("Poster changed");
    expect(existsSync(out("badPoster"))).toBe(false);
    save("decisions", {
      [id]: { ...grant, use: "download", editable: true, redistribution: true },
    });
    const [ready] = await exportCleared(root, out("ready"));
    expect(listedAccess(ready)).toBe("download");
    const zip = out("ready/" + ready.file);
    await expect(verifyKit(root, out("stills"))).rejects.toThrow("Rebuild");
    await makeKit(root, out("full"));
    expect(readFileSync(out("full/index.html"), "utf8")).toContain(id + ".zip");
    expect(ready.sha256).toBe(digest(readFileSync(zip)));
    const notice = (file, name = "REUSE.txt") =>
      execFileSync("unzip", ["-p", file, name], { encoding: "utf8" });
    const credit = notice(zip);
    for (const value of [id, grant.credit, grant.source, grant.reviewed, grant.expires]) {
      expect(credit).toContain(value);
    }
    expect(credit).not.toContain(grant.reviewer);
    const dest = out("site");
    const [local] = await exportLibrary({
      root,
      dir: out("temp"),
      dest,
      approve: (file) => join(dest, file),
    });
    expect(local.sha256).toBe(ready.sha256);
    expect(notice(join(dest, "models.zip"), id + "/REUSE.txt")).toBe(credit);
    expect(readFileSync(out("full/index.html"), "utf8")).toContain("library/all/models.zip");
    expect(
      readFileSync(out("full/library/all/models.zip")).equals(
        readFileSync(join(dest, "models.zip")),
      ),
    ).toBe(true);
    const [repeat] = await exportCleared(root, out("repeat"));
    expect(repeat.sha256).toBe(ready.sha256);
    for (const file of [
      "entry.json",
      "manifest.json",
      "near.glb",
      "far.glb",
      "LICENSE",
      "recipe.json",
    ]) {
      const data = execFileSync("unzip", ["-p", zip, file], { maxBuffer: 10 * 1024 * 1024 });
      expect(data.equals(readFileSync(join(dir, file)))).toBe(true);
    }
    writeFileSync(join(dir, "LICENSE"), "changed");
    expect(await exportCleared(root, out("stale"))).toEqual([]);
    expect(readdirSync(out("stale"))).toEqual(["index.json"]);
  },
);
