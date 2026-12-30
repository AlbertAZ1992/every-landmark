import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compareRevisions, record, review, scope } from "#review";

function git(root, ...args) {
  return execFileSync("git", ["-C", root, ...args], { maxBuffer: 12 * 1024 * 1024 });
}

function paths(root, ...args) {
  return git(root, ...args)
    .toString("utf8")
    .split("\0")
    .filter(Boolean);
}

function earlier(root, base, id) {
  const prefix = "models/" + id + "/";
  const files = paths(root, "ls-tree", "-r", "-z", "--name-only", base, "--", prefix);
  if (!files.length) return [];
  assert.equal(scope(files), id);
  const dir = mkdtempSync(join(tmpdir(), "submission-"));
  try {
    for (const file of files) {
      const bytes = git(root, "cat-file", "blob", base + ":" + file);
      writeFileSync(join(dir, file.slice(prefix.length)), bytes, { flag: "wx" });
    }
    return [record(dir, id)];
  } finally {
    rmSync(dir, { recursive: true });
  }
}

export function preflight(root, ref = "HEAD") {
  const base = git(root, "rev-parse", "--verify", "--end-of-options", ref + "^{commit}")
    .toString()
    .trim();
  const id = scope([
    ...paths(root, "diff", "--no-renames", "--no-ext-diff", "--name-only", "-z", base, "--"),
    ...paths(root, "ls-files", "-z", "--others", "--exclude-standard"),
  ]);
  const row = record(join(root, "models", id), id);
  assert(row.declaration, "Add rights.json before submitting");
  compareRevisions(earlier(root, base, id), [row], id);
  const report = review(root);
  return { id, revision: row.revision, warnings: report.warnings, base };
}

if (process.argv[1] && import.meta.filename === realpathSync(process.argv[1])) {
  const report = preflight(process.cwd(), process.argv[2]);
  console.log(report);
  console.log("Working files checked. Confirm your Git diff and permission before uploading.");
}
