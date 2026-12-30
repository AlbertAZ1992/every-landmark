import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  utimesSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";

export function stableFile(path) {
  chmodSync(path, 0o644);
  utimesSync(path, 946684800, 946684800);
}

export function bundle(dir, files, output) {
  assert(!lstatSync(output, { throwIfNoEntry: false }), "Choose a fresh archive");
  execFileSync("zip", ["-Xq", resolve(output), "-@"], {
    cwd: dir,
    env: { ...process.env, TZ: "UTC", ZIPOPT: "" },
    input: files.join("\n") + "\n",
  });
}

export async function assemble(out, prepare) {
  const parent = dirname(resolve(out));
  const vacant = () => !lstatSync(out, { throwIfNoEntry: false });
  assert(vacant(), "Choose a fresh output directory");
  mkdirSync(parent, { recursive: true });
  const temp = mkdtempSync(join(parent, ".everylandmark-"));
  try {
    const dest = join(temp, "output");
    mkdirSync(dest);
    const result = await prepare(dest, temp);
    assert(vacant(), "Output appeared during preparation");
    renameSync(dest, out);
    return result;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
