import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test, expect } from "vitest";

test("an extracted Skill lists only current downloads and verifies local bytes offline", () => {
  const dir = mkdtempSync(join(tmpdir(), "el-index-"));
  try {
    execFileSync("unzip", ["-q", "site/out/everylandmark.zip", "-d", dir]);
    const run = (...args) =>
      JSON.parse(
        execFileSync(
          process.execPath,
          ["--no-experimental-fetch", "everylandmark/scripts/library.mjs", ...args],
          { cwd: dir, stdio: "pipe" },
        ),
      );
    const list = readFileSync("site/out/catalog.json");
    const live = run(resolve("site/out/catalog.json"));
    expect(live.downloads.length + live.unavailable.length).toBe(JSON.parse(list).length);
    const zip = readFileSync("site/out/tideglass-light.zip");
    writeFileSync(join(dir, "local.zip"), zip);
    const row = {
      id: "demo",
      name: "Fixture",
      city: "Test",
      revision: 1,
      schema: "everylandmark-package/0.1",
      license: "MIT",
      credit: "Test fixture",
      file: "demo.zip",
      access: "download",
      expires: "2099-01-01",
      sha256: createHash("sha256").update(zip).digest("hex"),
    };
    const save = (records) => writeFileSync(join(dir, "index.json"), JSON.stringify(records));
    save([
      row,
      { ...row, id: "still", access: "display" },
      { ...row, id: "hold", access: "hold" },
      { ...row, id: "old", expires: "2020-01-01" },
      { ...row, id: "bad", file: "../bad.zip" },
      { ...row, id: "other", city: "Elsewhere", file: "other.zip" },
      {
        ...row,
        id: "catalog",
        download: "./examples/catalog/catalog.zip",
        rights: { access: "download", expires: row.expires, credit: row.credit },
      },
    ]);
    const report = run("index.json", "--city", "tEsT");
    expect(report.counts).toEqual({ download: 2, display: 1, hold: 1, expired: 1, unknown: 1 });
    expect(report.unavailable.every((item) => !item.file && !item.sha256)).toBe(true);
    const check = (id) => run("index.json", "--verify", id, "local.zip");
    expect(check("demo")).toMatchObject({ checksumMatches: true, credit: row.credit });
    expect(() => check("hold")).toThrow("No current download");
    writeFileSync(join(dir, "local.zip"), "changed");
    expect(() => check("demo")).toThrow("ZIP differs");
    save([row, row]);
    expect(() => run("index.json")).toThrow("Duplicate");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
