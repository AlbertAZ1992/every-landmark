import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { publicLink } from "#skill-submission";

export const digest = (data) => createHash("sha256").update(data).digest("hex");
export { declaration } from "#skill-submission";
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const text = (value) => typeof value === "string" && value.trim().length >= 3;
const routes = ["download", "preview", "display", "replace", "research"];
const uses = ["display", "preview", "download"];
const day = () => new Date().toISOString().slice(0, 10);
const validDate = (date) =>
  /^\d{4}-\d\d-\d\d$/.test(date) &&
  Number.isFinite(Date.parse(date)) &&
  new Date(date).toISOString().startsWith(date);

export function dueReviews(decisions, today = day()) {
  const end = Date.parse(today) + 30 * 86400000;
  return Object.entries(decisions)
    .filter(([, grant]) => Date.parse(grant.expires) <= end)
    .map(([id, grant]) => ({ id, expires: grant.expires, expired: grant.expires <= today }))
    .sort((a, b) => a.expires.localeCompare(b.expires));
}

// Screening is the only place that can promote a decision to a public mesh.
export function hasPublicMesh(row) {
  return row.access === "download" || row.access === "preview";
}

export function verifyPublishedReview(item, row) {
  const grant = row.approval;
  const message = "Rebuild the catalog after a review change: " + row.id;
  assert(hasPublicMesh(row) && grant, message);
  if (row.access === "preview") {
    assert(item.offerDownload === false && !item.download && !item.sha256, message);
  }
  assert.equal(item.rights.access, row.access, message);
  assert.equal(item.rights.fingerprint, row.fingerprint, message);
  assert.equal(item.rights.decisionHash, digest(JSON.stringify(grant)), message);
  assert.equal(item.rights.credit, grant.credit, message);
  assert.equal(item.rights.reason, grant.basis, message);
  assert.equal(item.rights.expires, grant.expires, message);
  assert.equal(item.rights.sources[0], grant.source, message);
}

export function ledger(root) {
  const file = (name) => join(root, "rights", name + ".json");
  const directory = join(root, "rights");
  if (existsSync(directory)) assert(lstatSync(directory).isDirectory(), "Unsafe rights folder");
  function load(name) {
    const path = file(name);
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (!stat) return {};
    assert(stat.isFile() && stat.size <= 8 * 1024 * 1024, "Invalid ledger file");
    const value = read(path);
    assert(value && typeof value === "object" && !Array.isArray(value), "Invalid ledger");
    return value;
  }
  return { evidence: load("evidence"), decisions: load("decisions") };
}

const decisionKeys = new Set([
  "fingerprint",
  "use",
  "reviewer",
  "reviewed",
  "expires",
  "basis",
  "source",
  "credit",
  "geometry",
  "subject",
  "references",
  "poster",
  "posterHash",
  "redistribution",
  "editable",
  "offerDownload",
  "publicSource",
  "interactive",
]);

function validateDecision(grant) {
  assert(
    Object.keys(grant).every((key) => decisionKeys.has(key)),
    "Unexpected decision field",
  );
  assert(uses.includes(grant.use) && text(grant.reviewer), "Name the reviewer and scope");
  assert(
    validDate(grant.reviewed) && validDate(grant.expires) && grant.expires > grant.reviewed,
    "Invalid review period",
  );
  assert(
    publicLink(grant.source) && text(grant.basis) && text(grant.credit),
    "Record the source, rights basis and credit",
  );
  for (const key of ["geometry", "subject", "references", "poster"]) {
    assert(grant[key] === true, "Missing clearance for " + key);
  }
  assert(/^[a-f0-9]{64}$/.test(grant.posterHash), "Pin the reviewed poster");
  if (Object.hasOwn(grant, "offerDownload")) {
    assert(typeof grant.offerDownload === "boolean", "Invalid download setting");
    assert(!grant.offerDownload || grant.use === "download", "Download requires package approval");
  }
  if (grant.use === "preview") {
    assert(
      grant.publicSource === true && grant.interactive === true && grant.offerDownload === false,
      "Confirm public source, interactive preview and disabled downloads",
    );
  }
  if (grant.use === "download") {
    assert(
      grant.redistribution === true && grant.editable === true,
      "Confirm redistribution and editable source",
    );
  }
}

export function publication(report, grant, today = day()) {
  const hold = (reason) => ({ access: "hold", reason });
  if (!grant) return hold("No maintainer decision for this revision.");
  validateDecision(grant);
  if (grant.fingerprint !== report.fingerprint) return hold("The model or evidence changed.");
  if (grant.reviewed > today || grant.expires <= today)
    return hold("Review outside its valid dates.");
  if (report.route === "replace") return hold("Resolve the flagged use before approval.");
  if (!report.evidence) return hold("Missing a verified evidence record.");
  if (report.route === "research") return hold("Resolve missing evidence first.");
  if (grant.use === "preview" && report.route !== "preview")
    return hold("A separate public source and interactive preview review is required.");
  if (grant.use === "download" && report.route !== "download")
    return hold("Resolve the image-only review before approving a download.");
  if (grant.use === "download" && report.requested !== "download")
    return hold("Display request only.");
  // Website packaging can narrow a reviewed scope, never broaden it.
  const access = grant.use === "download" && grant.offerDownload === false ? "preview" : grant.use;
  return { access, reason: grant.basis, approval: grant };
}

export function signals(facts) {
  const flags = [];
  const authors = facts?.architects ?? [];
  if (!facts?.opened?.length && !facts?.inception?.length) flags.push("Check construction dates.");
  if (!authors.length) flags.push("Verify the designer or historical origin.");
  if (authors.some((a) => !a.human))
    flags.push("Check organizations or unexpected creator identities.");
  if (authors.some((a) => a.human && !a.died.length))
    flags.push("Check the authors and relevant terms.");
  if (!facts?.countries?.length) flags.push("Confirm the jurisdiction.");
  return flags;
}

export function assess(row, records) {
  const notes = Object.hasOwn(records.evidence, row.id) ? records.evidence[row.id] : null;
  const matched = notes && notes.digest === row.digest;
  const evidence = matched ? notes : null;
  const request = row.declaration;
  const route = evidence?.route ?? "research";
  assert(routes.includes(route), "Unknown review path");
  if (evidence) {
    assert(
      validDate(evidence.checked) && publicLink(evidence.source) && text(evidence.note),
      "Invalid assessment",
    );
    if (evidence.qid)
      assert(row.keys.includes("wikidata:" + evidence.qid), "Evidence subject mismatch");
    assert((evidence.additional ?? []).every(publicLink), "Invalid evidence link");
  }
  const fingerprint = digest(JSON.stringify([row.digest, evidence]));
  const flags = signals(evidence?.facts);
  if (notes && !matched) flags.push("Evidence belongs to a different package.");
  if (!request && !matched) flags.push("Supply a contributor declaration.");
  if (row.photoCount)
    flags.push("Verify photo use and credits for " + row.photoCount + " references.");
  const report = {
    id: row.id,
    name: row.name,
    city: row.city,
    country: row.country,
    revision: row.revision,
    license: row.license,
    authors: row.authors,
    qid: row.keys.find((k) => k.startsWith("wikidata:"))?.slice(9) ?? null,
    digest: row.digest,
    fingerprint,
    evidence,
    route,
    flags,
    requested: request?.requested ?? (matched ? "download" : null),
    note: evidence?.note ?? "Verify the submitted rights evidence before sharing.",
    sources: evidence
      ? [evidence.source, ...(evidence.additional ?? [])]
      : (request?.sources ?? []),
    declaration: request ?? null,
  };
  const grant = Object.hasOwn(records.decisions, row.id) ? records.decisions[row.id] : null;
  return { ...report, ...publication(report, grant) };
}

export async function researchSubject(review, query) {
  if (!review.qid) return ["No verified Wikidata ID. Check the identity manually."];
  try {
    const result = await query([review.qid]);
    const facts = result[review.qid];
    if (!facts?.name) return ["No matching Wikidata label. Confirm the subject manually."];
    const labels = [
      "Wikidata " + review.qid + " · " + facts.name + ". Verify these leads independently.",
      "Reported opening years: " + (facts.opened.join(", ") || "unknown"),
      "Reported inception years: " + (facts.inception.join(", ") || "unknown"),
      ...facts.architects.map((a) => "Creator candidate: " + (a.name || a.id) + " (" + a.id + ")"),
      ...signals(facts),
    ];
    if (facts.name.toLowerCase() !== review.name.toLowerCase())
      labels.push("Name differs. Check the local name and aliases.");
    return labels;
  } catch {
    return ["Lookup unavailable. Review manually before publishing."];
  }
}

export async function researchBatch(rows, query) {
  const qids = [...new Set(rows.map((row) => row.qid).filter(Boolean))];
  const result = qids.length ? Promise.resolve().then(() => query(qids)) : null;
  return Promise.all(rows.map((row) => researchSubject(row, () => result)));
}

export function screening(rows, root) {
  const records = ledger(root);
  return rows.map((row) => assess(row, records));
}
