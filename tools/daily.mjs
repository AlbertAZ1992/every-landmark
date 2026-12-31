import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { digest, dueReviews, ledger } from "#rights";
import { regular } from "#skill-submission";

const root = "https://github.com/AlbertAZ1992/every-landmark";
const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const tagPattern = /^v\d+\.\d+\.\d+$/;

function baseline(tag) {
  assert(tagPattern.test(tag), "Expected a published version such as v1.0.1");
  const ref = "refs/tags/" + tag;
  git("merge-base", "--is-ancestor", ref, "HEAD");
  const ids = git("ls-tree", "-d", "--name-only", ref + ":models")
    .trim()
    .split("\n");
  const data = (key) => JSON.parse(git("show", ref + ":rights/" + key + ".json"));
  return { ids, evidence: data("evidence"), decisions: data("decisions") };
}

function reviewChanges(previous, current, id) {
  return ["evidence", "decisions"].some(
    (key) => !isDeepStrictEqual(previous[key][id], current[key][id]),
  );
}

function delta(row, previous, current, known) {
  if (!known.has(row.id)) return "New";
  if (row.digest !== previous.evidence[row.id]?.digest) return "Revised";
  if (reviewChanges(previous, current, row.id)) return "Review changed";
  return "";
}

export function compare(rows, previous, current, today) {
  const known = new Set(previous.ids);
  const incoming = new Set(rows.map((row) => row.id));
  const approved = [],
    blocked = [];
  assert(rows.length > 0 && rows.length === incoming.size, "Empty or duplicate model list");
  for (const row of rows) {
    assert(row.id && regular.test(row.id), "Invalid model ID");
    const change = delta(row, previous, current, known);
    if (row.access !== "download" || !row.posterHash || row.posterHash !== row.approval?.posterHash)
      blocked.push({ ...row, change });
    else if (change) approved.push({ ...row, change });
  }
  const removed = previous.ids.filter((id) => !incoming.has(id));
  assert(
    removed.every((id) => regular.test(id)),
    "Invalid earlier model ID",
  );
  const due = dueReviews(current.decisions, today);
  return { total: rows.length, approved, blocked, removed, due };
}

function checkState(check) {
  if (check.__typename === "StatusContext") return check.state;
  return check.conclusion || "PENDING";
}

export function nextStep(pr) {
  if (pr.isDraft) return "Draft";
  if (pr.mergeable === "CONFLICTING") return "Resolve conflicts";
  if (pr.reviewDecision === "CHANGES_REQUESTED") return "Changes requested";
  const states = pr.statusCheckRollup.map(checkState);
  const failed = [
    "FAILURE",
    "ERROR",
    "CANCELLED",
    "TIMED_OUT",
    "ACTION_REQUIRED",
    "STALE",
    "STARTUP_FAILURE",
  ];
  if (states.some((s) => failed.includes(s))) return "Check failed";
  if (!states.includes("SUCCESS")) return "Await checks";
  if (states.some((s) => !["SUCCESS", "SKIPPED", "NEUTRAL"].includes(s))) return "Await checks";
  return pr.reviewDecision === "APPROVED" ? "Approval recorded" : "Review needed";
}

function pull(pr) {
  assert(Number.isSafeInteger(pr.number) && pr.number > 0);
  const kinds = new Set();
  for (const { path } of pr.files) {
    const [dir, id] = path.split("/");
    if (dir === "models" && id && regular.test(id)) kinds.add("Model · " + id);
    if (dir === "rights") kinds.add("Rights");
  }
  const partial = pr.changedFiles > pr.files.length;
  const grouped = kinds.size > 4 && !kinds.has("Rights");
  const listed = grouped ? kinds.size + " models" : [...kinds].join(", ");
  const scope = partial ? "See all changed files in PR" : listed;
  const kind = (scope || "Project") + (pr.baseRefName === "community" ? "" : " (stacked)");
  const link = "[#" + pr.number + "](" + root + "/pull/" + pr.number + ")";
  return "- " + link + " · " + kind + " · " + nextStep(pr);
}

function action(row) {
  if (row.access === "display") return "Poster only. Verify download permission.";
  if (!row.evidence) return "Verify sources and bind the evidence to this package.";
  if (row.route === "replace") return "Replace flagged material.";
  if (row.route === "research") return "Complete the evidence.";
  return "Check the decision, scope, expiry and poster.";
}

function heading({ blocked, removed, approved }) {
  if (blocked.length) return "Release on hold";
  if (removed.length) return "Check removed models";
  return approved.length ? "Ready for final review" : "No model changes";
}

function item(row, text, sha) {
  const base = root + "/blob/" + sha;
  const link = "[" + row.id + "](" + base + "/models/" + row.id + "/manifest.json)";
  return "- " + link + " · " + text;
}

export function summary(result, { tag, sha, pulls, posters }, max = 50) {
  assert(tagPattern.test(tag) && /^[a-f0-9]{40}$/.test(sha));
  const { total, blocked, removed, approved, due } = result;
  const lines = [
    "## " + heading(result),
    "",
    "**" +
      total +
      " merged · " +
      (total - blocked.length) +
      " eligible · " +
      blocked.length +
      " blocked**",
    "",
    "[Latest release " +
      tag +
      "](" +
      root +
      "/releases/tag/" +
      tag +
      ") · " +
      "[Community " +
      sha.slice(0, 7) +
      "](" +
      root +
      "/tree/" +
      sha +
      ")",
    "",
    "Eligibility covers the checked commit. Publishing still requires a separate review.",
  ];
  function section(title, values) {
    if (!values.length) return;
    lines.push("", "### " + title + " (" + values.length + ")", "", ...values.slice(0, max));
    if (values.length > max)
      lines.push("", "Showing the first 50. See the complete daily artifact.");
  }
  section(
    "Waiting for rights",
    blocked.map((r) => item(r, action(r), sha)),
  );
  section("Open pull requests", pulls.map(pull));
  if (pulls.length >= 200) lines.push("", "Showing at most 200 PRs. Check the full PR list.");
  section(
    "Eligible since " + tag,
    approved.map((r) => item(r, r.change, sha)),
  );
  section(
    "Missing since " + tag,
    removed.map((id) => "- " + id),
  );
  section(
    "Expires within 30 days or overdue",
    due.map((r) => "- " + r.id + " · " + r.expires),
  );
  for (const row of [...blocked, ...approved].filter((r) => posters.has(r.id)).slice(0, 6)) {
    lines.push(
      "",
      "![" + row.id + "](" + root + "/raw/" + sha + "/docs/collection/" + row.id + ".webp)",
    );
  }
  lines.push(
    "",
    "[Review PRs](" +
      root +
      "/pulls) · [Release checklist](" +
      root +
      "/blob/" +
      sha +
      "/MAINTAINERS.md#inspect-the-release)",
  );
  return lines.join("\n") + "\n";
}

function run() {
  const { RELEASE_BASE: tag, GITHUB_SHA: sha, GITHUB_STEP_SUMMARY: path } = process.env;
  const rows = read(".work/rights/report.json");
  const current = ledger(process.cwd());
  const pulls = read(".work/pulls.json");
  const result = compare(rows, baseline(tag), current);
  const posters = new Set(
    rows
      .filter((r) => r.access === "download")
      .filter((r) => {
        const img = "docs/collection/" + r.id + ".webp";
        return existsSync(img) && digest(readFileSync(img)) === r.posterHash;
      })
      .map((r) => r.id),
  );
  const data = { tag, sha, pulls, posters };
  appendFileSync(path, summary(result, data));
  writeFileSync(".work/daily.md", summary(result, data, Infinity));
}

if (process.argv[1] && import.meta.filename === realpathSync(process.argv[1])) run();
