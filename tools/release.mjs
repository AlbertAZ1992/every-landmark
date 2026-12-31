import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { releaseBase } from "#downloads";
import { review } from "#review";
import { hasPublicMesh, ledger } from "#rights";
import { material, reviewDigest, verifyReview } from "#release-review";
import { syncCollection } from "#sync-collection";

const repoUrl = "https://github.com/AlbertAZ1992/every-landmark";

function run(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: "utf8", ...opts }).trim();
}

function ghAuthenticated() {
  try {
    execFileSync("gh", ["auth", "status"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

export async function prepareRelease(root, version, { dryRun = false, skipGit = false } = {}) {
  assert(version, "Usage: pnpm release <vX.Y.Z> [--dry-run]");
  releaseBase(version);

  if (!skipGit) {
    const branch = run("git", ["-C", root, "rev-parse", "--abbrev-ref", "HEAD"]);
    assert.equal(branch, "community", `Switch to the community branch before releasing (on ${branch})`);
    const dirty = run("git", ["-C", root, "status", "--porcelain"]);
    assert(!dirty, "Commit or stash working tree changes before releasing:\n" + dirty);
  }

  // Verify every poster matches decisions.json and docs/gallery.md + README.md are in sync
  const sync = await syncCollection(root, { check: true });
  assert(
    sync.drift.length === 0,
    "Collection files out of sync (" + sync.drift.join(", ") + "). Run `pnpm sync:collection` first.",
  );

  // Run full model review + rights screening and verify zero models are on hold or orphaned
  const report = review(root);
  const known = new Set(report.rights.map((r) => r.id));
  const { evidence, decisions } = ledger(root);
  for (const id of Object.keys({ ...evidence, ...decisions })) {
    assert(known.has(id), "Unknown model in ledger: " + id);
  }
  const rows = report.rights.map((row) => ({
    ...row,
    posterHash: row.approval?.posterHash ?? null,
  }));
  const blocked = rows.filter((r) => !hasPublicMesh(r) || !r.posterHash);
  assert(
    blocked.length === 0,
    "Release blocked by unapproved models: " + blocked.map((r) => r.id).join(", "),
  );
  assert.equal(rows.length, sync.models, "Every model must have a cleared decision and poster");

  const assets = material(root);
  const code = reviewDigest(rows, assets);
  verifyReview(rows, assets, code);

  if (!dryRun && !skipGit) {
    run("git", ["-C", root, "fetch", "origin", "community", "--quiet"]);
    const localSha = run("git", ["-C", root, "rev-parse", "HEAD"]);
    const remoteSha = run("git", ["-C", root, "rev-parse", "origin/community"]);
    assert.equal(
      localSha,
      remoteSha,
      `Push your local commits to origin/community first (local ${localSha.slice(0, 7)} != remote ${remoteSha.slice(0, 7)}).`,
    );
  }

  return { version, code, models: sync.models, cities: sync.cities };
}

const script = process.argv[1];
if (script && existsSync(script) && import.meta.filename === realpathSync(script)) {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const skipGit = args.includes("--skip-git");
  const version = args.find((a) => !a.startsWith("--"));

  const result = await prepareRelease(process.cwd(), version, { dryRun, skipGit });
  const dispatchArgs = [
    "workflow",
    "run",
    "publish.yml",
    "--ref",
    "community",
    "-f",
    "reviewed=true",
    "-f",
    `review_code=${result.code}`,
    "-f",
    `version=${result.version}`,
  ];

  console.log("");
  console.log(
    `Release ready: ${result.version} (${result.models} models, ${result.cities} cities, ${result.models * 2} GLBs)`,
  );
  console.log(`REVIEW_CODE=${result.code}`);

  if (dryRun) {
    console.log("Dry run complete. Dispatch command:");
    console.log("  gh " + dispatchArgs.join(" "));
  } else if (ghAuthenticated()) {
    console.log("Dispatching Publish the library workflow via gh CLI...");
    execFileSync("gh", dispatchArgs, { stdio: "inherit" });
    console.log(`Dispatched! Watch progress at ${repoUrl}/actions/workflows/publish.yml`);
  } else {
    console.log("");
    console.log("GitHub CLI (`gh`) is not signed in yet, so the workflow was not dispatched automatically.");
    console.log(
      "Option A (recommended once): run `gh auth login`, then re-run `pnpm release " +
        result.version +
        "`.",
    );
    console.log(`Option B (web UI): open ${repoUrl}/actions/workflows/publish.yml and paste:`);
    console.log("  reviewed    = true");
    console.log(`  review_code = ${result.code}`);
    console.log(`  version     = ${result.version}`);
    process.exitCode = 1;
  }
}
