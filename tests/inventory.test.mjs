import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "vitest";
import { survey } from "#ranking";

const catalog = JSON.parse(readFileSync("site/out/catalog.json"));
const model = catalog.find((item) => item.id === "tower-bridge");
const city = { name: "London", lat: 51.5, lon: -0.12 };
const bridge = {
  ...city,
  name: "Tower Bridge",
  keys: ["wikidata:Q83125"],
  source: "Local test reference",
};
const run = (existing, row = bridge) => survey({ city, candidates: [row], existing });
const match = (row) => run([row]).decisions[0].matches[0].model;

test("the extracted Skill can add a catalog to an existing survey offline", () => {
  const dir = mkdtempSync(join(tmpdir(), "landmark-survey-"));
  try {
    execFileSync("unzip", ["-q", "site/out/everylandmark.zip", "-d", dir]);
    const existing = [{ ...bridge, name: "Nearby", keys: [] }];
    const input = { city, candidates: [bridge], existing };
    writeFileSync(join(dir, "survey.json"), JSON.stringify(input));
    const run = execFileSync(
      process.execPath,
      [
        "--no-experimental-fetch",
        "everylandmark/scripts/survey.mjs",
        "survey.json",
        "--inventory",
        resolve("site/out/catalog.json"),
      ],
      { cwd: dir, encoding: "utf8" },
    );
    const hits = JSON.parse(run).decisions[0].matches;
    expect(hits[0].reason).toBe("nearby anchor");
    expect(hits[1].model.id).toBe(model.id);
    expect(JSON.parse(readFileSync(join(dir, "survey.json")))).toEqual(input);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an unplaced catalog identifies a renamed landmark without guessing its location", () => {
  const result = run(catalog, { ...bridge, name: "Local bridge name" });
  expect(result.unplacedComparisons).toBe(catalog.length);
  expect(result.decisions[0]).toMatchObject({
    decision: "review-existing",
    matches: [
      {
        reason: "shared identifier",
        model: {
          id: model.id,
          revision: model.revision,
          listedAccess: model.rights.access,
        },
      },
    ],
  });
  const nameOnly = { ...bridge, keys: [] };
  expect(run([model], nameOnly).decisions[0].matches[0].reason).toContain("verify identity");
  expect(run([{ ...model, city: "Paris" }], nameOnly).decisions[0].decision).toBe("inspect");
});

test("mixed inventories retain proximity checks and do not guess permission", () => {
  const point = { ...bridge, name: "Neighbour", keys: [] };
  expect(run([model, point]).decisions[0].matches.map((m) => m.reason)).toEqual([
    "shared identifier",
    "nearby anchor",
  ]);
  const listing = {
    ...model,
    rights: { access: "download", expires: "2099-01-01" },
    download: "entry.zip",
  };
  expect(match(listing).listedAccess).toBe("download");
  expect(match({ ...listing, download: "" }).listedAccess).toBe("unknown");
  expect(
    match({ ...listing, rights: { access: "display", expires: "2099-01-01" } }).listedAccess,
  ).toBe("display");
  expect(
    match({ ...listing, rights: { access: "download", expires: "2000-01-01" } }).listedAccess,
  ).toBe("expired");
  expect(
    match({ ...listing, rights: { access: "download", expires: "2099-02-30" } }).listedAccess,
  ).toBe("unknown");
  expect(() => run([{ ...point, lat: undefined }])).toThrow("latitude");
});
