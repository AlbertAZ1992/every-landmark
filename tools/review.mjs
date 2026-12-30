import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { screening } from "#rights";
import { record, regular, sizes, verifyRecipe } from "#skill-submission";
import { conflict } from "#ranking";
export { record, payload, verifyRecipe } from "#skill-submission";

export function readModels(root) {
  const dir = join(root, "models");
  const info = lstatSync(dir, { throwIfNoEntry: false });
  if (!info) return [];
  assert(info.isDirectory(), "Expected a real models directory");
  const rows = [];
  for (const id of readdirSync(dir).sort()) {
    assert(regular.test(id), "Invalid model folder");
    const row = record(join(dir, id), id);
    assert(row.city && row.country, "Include city and country in entry.json: " + id);
    rows.push(row);
  }
  return rows;
}

const fold = (text) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]/gu, "");

function compare(a, b) {
  const label = a.id + " and " + b.id;
  assert(a.id !== b.id, "Reserved or duplicate ID: " + label);
  assert(!a.keys.some((key) => b.keys.includes(key)), "Shared identifier: " + label);
  assert(!a.payloads.some((key) => b.payloads.includes(key)), "Repeated GLB payload: " + label);
  if (fold(a.name) === fold(b.name)) return "similar name";
  if (a.site && b.site) {
    return conflict({ ...a, ...a.site }, { ...b, ...b.site });
  }
}

export function audit(rows) {
  const known = [];
  const warnings = [];
  for (const row of rows) {
    for (const other of known) {
      const reason = compare(row, other);
      if (reason) warnings.push(row.id + " and " + other.id + " — " + reason);
    }
    known.push(row);
  }
  return warnings;
}

export function compareRevisions(before, after, expected) {
  const old = new Map(before.map((row) => [row.id, row]));
  const changed = after.filter((row) => row.digest !== old.get(row.id)?.digest);
  for (const id of old.keys())
    assert(
      after.some((row) => row.id === id),
      "Removal or rename: " + id,
    );
  assert.equal(changed.length, 1, "Change one model per pull request");
  const row = changed[0];
  if (expected) assert.equal(row.id, expected, "Diff does not match model");
  const prior = old.get(row.id);
  assert.equal(row.revision, (prior?.revision ?? 0) + 1, "Expected next revision");
  if (!prior) return;
  assert(
    prior.authors.every((author) => row.authors.includes(author)),
    "Preserve earlier credits",
  );
  assert(
    prior.keys.every((key) => row.keys.includes(key)),
    "Preserve subject keys",
  );
  assert.equal(row.license, prior.license, "License changes need separate review");
}

export function scope(paths) {
  const ids = new Set();
  for (const path of paths) {
    const [root, id, file, ...more] = path.split("/");
    assert(
      root === "models" && regular.test(id) && sizes.has(file) && !more.length,
      "Submit only model files in a model pull request",
    );
    ids.add(id);
  }
  assert.equal(ids.size, 1, "Change one model per pull request");
  return ids.values().next().value;
}

function checkDiff(root) {
  const args = [
    "-C",
    root,
    "diff",
    "--no-renames",
    "--no-ext-diff",
    "--no-textconv",
    "--name-only",
    "-z",
    "HEAD^1",
    "HEAD",
  ];
  const files = execFileSync("git", args, { encoding: "utf8" }).split("\0").filter(Boolean);
  return scope(files);
}

export function review(root, candidate) {
  const id = candidate ? checkDiff(candidate) : undefined;
  const rows = readModels(candidate ?? root);
  if (candidate) compareRevisions(readModels(root), rows, id);
  const rights = screening(rows, root);
  const warnings = audit(rows);
  for (const item of rights) {
    if (id && item.id !== id) continue;
    if (candidate) assert(item.declaration, "New models and revisions require rights.json");
    item.replay = verifyRecipe(join(candidate ?? root, "models", item.id));
  }
  return { checked: rows.length, warnings, id, rights };
}

const script = process.argv[1];
if (script && existsSync(script) && import.meta.filename === realpathSync(script)) {
  try {
    const target = process.argv[2];
    assert(
      !target || (target === "--candidate" && process.argv[3]),
      "Usage: review.mjs [--candidate DIR]",
    );
    const report = review(process.cwd(), target ? resolve(process.argv[3]) : undefined);
    console.log("Community packages checked:", report.checked);
    for (const warning of report.warnings) console.log("Manual review:", warning);
    if (report.id) {
      const changed = report.rights.find((row) => row.id === report.id);
      console.log("Rights review:", changed.access, changed.reason);
      console.log(changed.replay);
    }
    console.log("A maintainer must still check the shape, permissions, sources and attribution.");
  } catch (error) {
    const message = String(error.message)
      .replace(/\p{Cc}/gu, " ")
      .slice(0, 200);
    console.error("Review failed:", message);
    process.exitCode = 1;
  }
}
