import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { readModels, audit, verifyRecipe } from "#review";
import { hasPublicMesh, screening, digest, dueReviews, signals, ledger } from "#rights";
import { lookup } from "#lookup";
import { imageFor } from "#cleared";
import { assemble } from "#artifacts";
import { writeQueue, checkDraft } from "#rights-queue";
import { checklist, material, verifyReview } from "#release-review";

const root = process.cwd();
const mode = process.argv[2];
const commands = ["--queue", "--draft", "--inspect", "--verify", "--ledger"];
const modes = ["--refresh", "--check", "--release", ...commands];
assert(!mode || modes.includes(mode), "Unknown mode");
if (commands.includes(mode)) {
  assert(process.argv.length === 4 && process.argv[3], "Supply one review path or code");
}
const models = readModels(root);
assert(models.length, "No models to review");
audit(models);
const proposal = mode === "--ledger";
const source = proposal ? resolve(process.argv[3]) : root;
const rows = screening(models, source);
const work = ".work/rights";
mkdirSync(work, { recursive: true });
const write = (file, data) => writeFileSync(join(work, file), JSON.stringify(data, null, 2) + "\n");

async function refresh() {
  const keys = models.flatMap((m) =>
    m.keys.filter((k) => k.startsWith("wikidata:")).map((k) => k.slice(9)),
  );
  const found = keys.length ? await lookup(keys) : {};
  const results = models.map((m) => {
    const subject = m.keys.find((k) => k.startsWith("wikidata:"))?.slice(9);
    const facts = found[subject] ?? null;
    return { id: m.id, subject, facts, flags: signals(facts) };
  });
  write("research.json", results);
  console.log("Research leads only. Verify against official sources before updating evidence.");
}

async function posters() {
  for (const row of rows) {
    const dir = join("models", row.id);
    row.replay = verifyRecipe(dir);
    row.posterHash = digest(await imageFor(dir));
    if (row.approval && row.approval.posterHash !== row.posterHash) {
      row.access = "hold";
      row.reason = "The poster changed. Inspect the new image and renew the decision.";
      delete row.approval;
    }
  }
}

if (mode === "--refresh") await refresh();
await posters();
if (mode === "--queue") {
  const count = await assemble(resolve(process.argv[3]), (dir) => writeQueue(root, rows, dir));
  console.log(count, "candidates in private index.html. No decisions recorded.");
}
if (mode === "--draft") {
  const ids = checkDraft(rows, resolve(process.argv[3]));
  console.log("Draft checked for", ids.join(", "), "Independent review still required.");
}
if (proposal) {
  const proposed = ledger(source);
  const before = ledger(root);
  const ids = new Set(rows.map((r) => r.id));
  for (const id of Object.keys({ ...proposed.evidence, ...proposed.decisions })) {
    assert(ids.has(id), "Unknown model in ledger");
  }
  for (const row of rows) {
    const grant = proposed.decisions[row.id];
    const changed =
      JSON.stringify(before.evidence[row.id]) !== JSON.stringify(proposed.evidence[row.id]);
    if (changed) assert(row.evidence, "Check the revised evidence digest for " + row.id);
    if (!Object.hasOwn(proposed.decisions, row.id)) continue;
    assert(
      grant && row.approval && grant.posterHash === row.posterHash,
      "Invalid, blocked or outdated approval for " + row.id,
    );
  }
  console.log("Ledger data checked against base models. Maintainer review still required.");
}
write("report.json", rows);
const groups = {};
for (const row of rows) {
  const group = row.access === "hold" ? row.route : row.access + "-approved";
  groups[group] = (groups[group] ?? 0) + 1;
}
const { decisions, evidence } = ledger(source);
const due = dueReviews(decisions);
const release = ["--release", "--inspect", "--verify"].includes(mode);
if (release || mode === "--check") {
  const ids = new Set(rows.map((r) => r.id));
  for (const id of Object.keys({ ...evidence, ...decisions })) {
    assert(ids.has(id), "Unknown model in ledger: " + id);
  }
}
function cell(value) {
  return String(value)
    .replaceAll("|", "&#124;")
    .replace(/[\r\n]+/g, " ");
}

const lines = rows.map((row) =>
  [
    row.name,
    row.access,
    row.approval?.reviewer ?? "—",
    row.approval?.expires ?? "—",
    row.reason,
    row.approval?.source ?? row.sources[0] ?? "—",
  ]
    .map(cell)
    .join(" | "),
);
writeFileSync(
  join(work, "review.md"),
  [
    "# Model rights review",
    "",
    "Access applies to this revision. A hold blocks both the poster and the model.",
    "Display covers the poster only. Download includes the model and its source if supplied.",
    "Check permissions independently before publishing. Local AI reviews are identified below.",
    "",
    "## Reviews due within 30 days",
    "",
    ...(due.length
      ? due.map((d) => "- " + d.id + " · " + d.expires + (d.expired ? " · expired" : ""))
      : ["No upcoming reviews."]),
    "",
    "## Models",
    "",
    "Model | Access | Reviewer | Expires (UTC) | Reason | Reference",
    "---|---|---|---|---|---",
    ...lines,
    "",
  ].join("\n"),
);
console.log(rows.length, "models. Local decisions and pending reviews:", groups);
console.log("Awaiting permission:", rows.filter((r) => r.access === "hold").length);
console.log("See .work/rights/review.md and .work/rights/report.json");
if (mode === "--check") {
  const missing = rows.filter((r) => !r.evidence && !r.declaration);
  assert(!missing.length, "Missing rights evidence: " + missing.map((r) => r.id).join(", "));
}
if (release) {
  const blocked = rows.filter((r) => !hasPublicMesh(r) || r.approval.posterHash !== r.posterHash);
  assert(
    !blocked.length,
    "Full site contains restricted files: " + blocked.map((r) => r.id).join(", "),
  );
}
if (mode === "--inspect") {
  const directory = resolve(process.argv[3]);
  const html = await checklist(root, rows, material(root));
  await assemble(directory, (dest) => writeFileSync(join(dest, "index.html"), html));
  console.log("Private release checklist:", join(directory, "index.html"));
}
if (mode === "--verify") {
  verifyReview(rows, material(root), process.argv[3]);
  console.log("Review code matches this edition. Confirm reviewer identity separately.");
}
