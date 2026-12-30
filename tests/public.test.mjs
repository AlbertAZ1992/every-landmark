import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect } from "vitest";
import { makeKit, verifyKit } from "#public";

test("isolated downloads omit held assets and detect unlisted files and edits", async () => {
  const root = mkdtempSync(join(tmpdir(), "el-public-"));
  const out = join(root, "out");
  try {
    for (const path of ["models/tower-bridge", "tools/skill-files.txt", "skills/everylandmark"])
      cpSync(path, join(root, path), { recursive: true });
    writeFileSync(join(root, "skills/everylandmark/secret.md"), "private test marker");
    expect(await makeKit(root, out)).toBe(0);
    expect(readdirSync(out).sort()).toEqual([
      "SHA256SUMS",
      "everylandmark.zip",
      "index.html",
      "library",
      "license.txt",
      "lighthouse.png",
      "tideglass-light.zip",
    ]);
    expect(readdirSync(join(out, "library"))).toEqual(["index.json"]);
    expect(readFileSync(join(out, "index.html"), "utf8")).not.toContain("tower-bridge");
    for (const name of ["everylandmark.zip", "tideglass-light.zip"]) {
      expect(readFileSync(join(out, name)).equals(readFileSync(join("site/out", name)))).toBe(true);
    }
    expect(await verifyKit(root, out)).toBe(0);
    await expect(makeKit(root, out)).rejects.toThrow("fresh");
    const extra = join(out, ".private");
    mkdirSync(extra);
    await expect(verifyKit(root, out)).rejects.toThrow("Rebuild");
    rmSync(extra, { recursive: true });
    symlinkSync("index.html", extra);
    await expect(verifyKit(root, out)).rejects.toThrow("file type");
    rmSync(extra);
    writeFileSync(join(out, "index.html"), "replaced");
    await expect(verifyKit(root, out)).rejects.toThrow("Rebuild");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 20000);
