import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { readModels, audit } from "#review";
import { hasPublicMesh, digest, ledger, screening } from "#rights";
import { imageFor } from "#cleared";
import { syncCollection } from "#sync-collection";

const defaultReviewer = "Maintainer review (via EveryLandmark approval workflow)";

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function nextYearUtc(today) {
  const [y, m, d] = today.split("-").map(Number);
  const targetYear = y + 1;
  // Clamp Feb 29 -> Feb 28 on non-leap years
  const dt = new Date(Date.UTC(targetYear, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) return `${targetYear}-02-28`;
  return dt.toISOString().slice(0, 10);
}

function sortObject(obj) {
  return Object.fromEntries(Object.keys(obj).sort().map((k) => [k, obj[k]]));
}

function assertFilled(value, field, id) {
  assert(
    typeof value === "string" && value.trim().length >= 3 && !/\bTODO\b/.test(value),
    `Fill in "${field}" for ${id} (no TODO placeholders)`,
  );
}

function extractYears(text) {
  if (!text) return [];
  const matches = [...text.matchAll(/\b(1\d{3}|20[0-2]\d)\b/g)].map((m) => Number(m[1]));
  return [...new Set(matches)].slice(0, 2);
}

export function pendingDraft(root, { outPath } = {}) {
  const models = readModels(root);
  audit(models);
  const rows = screening(models, root);
  const pending = rows.filter((r) => !hasPublicMesh(r));
  const draft = {};
  const year = todayUtc().slice(0, 4);

  for (const row of pending) {
    const manifest = JSON.parse(readFileSync(join(root, "models", row.id, "manifest.json"), "utf8"));
    const sources = [...new Set([...(row.declaration?.sources ?? []), ...(manifest.sources ?? [])])];
    const [primary = "https://example.org/TODO", ...rest] = sources;
    const authorLabel = row.authors.join(", ");
    draft[row.id] = {
      _model: `${row.name} · ${row.city}, ${row.country} (rev ${row.revision}, by ${authorLabel}, ${row.license})`,
      _reason: row.reason,
      _submittedSubject: row.declaration?.subject ?? "",
      _submittedOrigin: row.declaration?.origin ?? "",
      _submittedReuse: row.declaration?.reuse ?? "",
      use: row.requested === "display" ? "display" : "download",
      basis: "TODO: 1-2 sentences explaining why this landmark revision is cleared for reuse.",
      note:
        row.declaration?.subject
          ? `${row.declaration.subject} Simplified solid-color model by ${authorLabel}.`
          : "TODO: concise summary of historic subject, omissions and original mesh provenance.",
      source: primary,
      additional: rest,
      credit: `Model © ${year} ${authorLabel} (${row.license}) · Historic design: TODO`,
      inception: [],
      opened: [],
      countries: [],
      architects: [],
    };
  }

  if (outPath && pending.length) {
    const dest = resolve(root, outPath);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, JSON.stringify(draft, null, 2) + "\n");
  }

  return { total: rows.length, pending: pending.map((r) => r.id), draft };
}

export async function approveRights(
  root,
  entries,
  { reviewer = defaultReviewer, reviewed = todayUtc(), expires, sync = true } = {},
) {
  const models = readModels(root);
  audit(models);
  const byId = new Map(models.map((m) => [m.id, m]));
  const ids = Object.keys(entries);
  assert(ids.length > 0, "Supply at least one model entry to approve");

  const expiry = expires ?? nextYearUtc(reviewed);
  const evidencePath = join(root, "rights", "evidence.json");
  const decisionsPath = join(root, "rights", "decisions.json");
  const { evidence, decisions } = ledger(root);

  const posterHashes = {};
  for (const id of ids) {
    const row = byId.get(id);
    assert(row, "Unknown model ID: " + id);
    const spec = entries[id];
    const use = spec.use ?? "download";
    assert(["download", "display", "preview"].includes(use), `Invalid use "${use}" for ${id}`);
    if (use === "preview") {
      assert(spec.publicSource === true && spec.interactive === true && spec.offerDownload === false,
        "A preview needs an explicit review of the public source and viewer");
    }
    if (spec.offerDownload !== undefined)
      assert(typeof spec.offerDownload === "boolean" && (!spec.offerDownload || use === "download"), "Invalid download setting");
    assertFilled(spec.basis, "basis", id);
    assertFilled(spec.credit, "credit", id);
    assertFilled(spec.source, "source", id);
    const note = (spec.note && !/\bTODO\b/.test(spec.note) ? spec.note : spec.basis).trim();
    assertFilled(note, "note", id);

    const additional = [...new Set((spec.additional ?? []).filter((u) => u && u !== spec.source))];
    const qid = row.keys.find((k) => k.startsWith("wikidata:"))?.slice(9);
    const facts = {
      name: spec.name ?? row.name,
      inception: spec.inception ?? [],
      opened: spec.opened ?? [],
      countries: spec.countries ?? [],
      architects: spec.architects ?? [],
    };
    evidence[id] = {
      digest: row.digest,
      ...(qid ? { qid } : {}),
      checked: reviewed,
      facts,
      route: use,
      note,
      source: spec.source.trim(),
      additional,
    };

    const bytes = await imageFor(join(root, "models", id));
    const collectionDir = join(root, "docs", "collection");
    mkdirSync(collectionDir, { recursive: true });
    writeFileSync(join(collectionDir, id + ".webp"), bytes);
    posterHashes[id] = digest(bytes);
  }

  writeFileSync(evidencePath, JSON.stringify(sortObject(evidence), null, 2) + "\n");

  // Re-run screening so fingerprints match the exact written evidence
  const screened = new Map(screening(models, root).map((r) => [r.id, r]));
  for (const id of ids) {
    const spec = entries[id];
    const use = spec.use ?? "download";
    const row = screened.get(id);
    assert(row?.evidence, "Evidence failed to bind for " + id);
    decisions[id] = {
      fingerprint: row.fingerprint,
      posterHash: posterHashes[id],
      use,
      reviewer: (spec.reviewer ?? reviewer).trim(),
      reviewed,
      expires: spec.expires ?? expiry,
      basis: spec.basis.trim(),
      source: spec.source.trim(),
      credit: spec.credit.trim(),
      subject: true,
      geometry: true,
      references: true,
      poster: true,
      ...(spec.offerDownload !== undefined ? { offerDownload: spec.offerDownload } : {}),
      ...(use === "preview" ? { publicSource: true, interactive: true } : {}),
      ...(use === "download" ? { redistribution: true, editable: true } : {}),
    };
  }

  writeFileSync(decisionsPath, JSON.stringify(sortObject(decisions), null, 2) + "\n");

  // Final verification against the full screening rules
  const verified = screening(models, root);
  for (const id of ids) {
    const row = verified.find((r) => r.id === id);
    const expectedUse = entries[id].use ?? "download";
    assert.equal(
      row?.approval?.use,
      expectedUse,
      `Approval for ${id} did not clear (${row?.access}: ${row?.reason})`,
    );
  }

  const syncResult = sync ? await syncCollection(root) : null;
  const remainingHold = verified.filter((r) => !hasPublicMesh(r)).map((r) => r.id);
  return { approved: ids, remainingHold, syncResult };
}

export async function autoApprovePending(
  root,
  { models: filterIds, basis, credit, use, reviewer = defaultReviewer, reviewed = todayUtc(), expires, sync = true } = {},
) {
  const models = readModels(root);
  audit(models);
  const rows = screening(models, root);
  assert(use !== "preview", "Interactive previews require a separate explicit review");
  const requestedIds = filterIds?.length ? new Set(filterIds) : null;
  const targets = rows.filter((r) => {
    if (r.access === "preview" || r.route === "preview") return false;
    if (requestedIds) return requestedIds.has(r.id);
    return !hasPublicMesh(r);
  });

  if (requestedIds) {
    for (const id of requestedIds) {
      assert(
        rows.some((r) => r.id === id),
        "Unknown model ID: " + id,
      );
    }
  }
  if (!targets.length) {
    return { approved: [], remainingHold: [], syncResult: null };
  }

  const year = reviewed.slice(0, 4);
  const entries = {};
  for (const row of targets) {
    const manifest = JSON.parse(readFileSync(join(root, "models", row.id, "manifest.json"), "utf8"));
    const sources = [...new Set([...(row.declaration?.sources ?? []), ...(manifest.sources ?? [])])];
    assert(sources.length > 0, `No HTTPS source URL found in ${row.id}/rights.json or manifest.json`);
    const [primary, ...rest] = sources;
    const authorLabel = row.authors.join(", ");
    const subject = row.declaration?.subject?.trim() || `${row.name} (${row.city}, ${row.country}).`;
    const originParts = [row.declaration?.origin?.trim(), row.declaration?.reuse?.trim()].filter(Boolean);
    const derivedBasis = basis?.trim()
      ? basis.trim()
      : `Maintainer-reviewed historic landmark package. ${subject} Simplified original exterior geometry only; no third-party scans, textures or protected marks.`;
    const derivedNote = [subject, ...originParts].join(" ");
    const derivedCredit = credit?.trim()
      ? credit.trim()
      : `Model © ${year} ${authorLabel} (${row.license})`;
    const years = extractYears(subject);

    entries[row.id] = {
      use: use ?? (row.requested === "display" ? "display" : "download"),
      basis: derivedBasis,
      note: derivedNote,
      source: primary,
      additional: rest,
      credit: derivedCredit,
      inception: years.length > 1 ? [years[0]] : [],
      opened: years.length ? [years[years.length - 1]] : [],
      countries: [],
      architects: [],
    };
  }

  return approveRights(root, entries, { reviewer, reviewed, expires, sync });
}

function parseArgs(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--pending" || arg === "--no-sync" || arg === "--auto") {
      flags[arg.slice(2)] = true;
    } else if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const val = argv[++i];
      assert(val !== undefined, "Missing value for --" + key);
      if (key === "additional" || key === "opened" || key === "inception" || key === "country") {
        flags[key] = [...(flags[key] ?? []), val];
      } else {
        flags[key] = val;
      }
    } else {
      positional.push(arg);
    }
  }
  return { flags, positional };
}

const script = process.argv[1];
if (script && existsSync(script) && import.meta.filename === realpathSync(script)) {
  const root = process.cwd();
  const { flags, positional } = parseArgs(process.argv.slice(2));

  if (flags.pending) {
    const outPath = positional[0] ?? ".work/rights/pending-draft.json";
    const result = pendingDraft(root, { outPath });
    if (!result.pending.length) {
      console.log(`All ${result.total} models are already cleared for download.`);
    } else {
      console.log(`Found ${result.pending.length} pending model(s): ${result.pending.join(", ")}`);
      console.log(`Draft template written to ${outPath}`);
      console.log("Fill in the basis/credit lines, then run:");
      console.log(`  pnpm rights:approve --from ${outPath}`);
    }
  } else if (flags.auto) {
    const modelIds = flags.models
      ? flags.models
          .split(/[,\s]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;
    const result = await autoApprovePending(root, {
      models: modelIds,
      basis: flags.basis,
      credit: flags.credit,
      use: flags.use,
      reviewer: flags.reviewer,
      expires: flags.expires,
      sync: !flags["no-sync"],
    });
    if (!result.approved.length) {
      console.log("No pending models to approve.");
    } else {
      console.log(`Approved ${result.approved.length} model(s): ${result.approved.join(", ")}`);
      if (result.syncResult?.written.length) {
        console.log("Auto-synced:", result.syncResult.written.join(", "));
      }
      console.log(
        result.remainingHold.length
          ? `Still on hold (${result.remainingHold.length}): ${result.remainingHold.join(", ")}`
          : "All models cleared! Ready to publish.",
      );
    }
  } else if (flags.from) {
    const draftPath = resolve(root, flags.from);
    const entries = JSON.parse(readFileSync(draftPath, "utf8"));
    const result = await approveRights(root, entries, {
      reviewer: flags.reviewer,
      expires: flags.expires,
      sync: !flags["no-sync"],
    });
    console.log(`Approved ${result.approved.length} model(s): ${result.approved.join(", ")}`);
    if (result.syncResult?.written.length) {
      console.log("Auto-synced:", result.syncResult.written.join(", "));
    }
    console.log(
      result.remainingHold.length
        ? `Still on hold (${result.remainingHold.length}): ${result.remainingHold.join(", ")}`
        : "All models cleared! Ready for `pnpm release vX.Y.Z`.",
    );
  } else {
    const id = positional[0];
    assert(
      id,
      "Usage:\n" +
        "  pnpm rights:pending [draft.json]\n" +
        "  pnpm rights:approve --auto [--models id1,id2] [--basis '...'] [--credit '...']\n" +
        "  pnpm rights:approve --from <draft.json> [--reviewer '...'] [--expires YYYY-MM-DD]\n" +
        "  pnpm rights:approve <id> --basis '...' --credit '...' [--source https://...] [--note '...'] [--opened 1648]",
    );
    const manifest = JSON.parse(readFileSync(join(root, "models", id, "manifest.json"), "utf8"));
    const rightsPath = join(root, "models", id, "rights.json");
    const submitted = existsSync(rightsPath) ? JSON.parse(readFileSync(rightsPath, "utf8")) : null;
    const defaultSources = [...new Set([...(submitted?.sources ?? []), ...(manifest.sources ?? [])])];
    const entry = {
      use: flags.use ?? "download",
      basis: flags.basis,
      note: flags.note ?? flags.basis,
      credit: flags.credit,
      source: flags.source ?? defaultSources[0],
      additional: flags.additional ?? defaultSources.slice(1),
      inception: (flags.inception ?? []).map(Number),
      opened: (flags.opened ?? []).map(Number),
      countries: flags.country ?? [],
    };
    const result = await approveRights(root, { [id]: entry }, {
      reviewer: flags.reviewer,
      expires: flags.expires,
      sync: !flags["no-sync"],
    });
    console.log(`Approved ${id}.`);
    if (result.syncResult?.written.length) {
      console.log("Auto-synced:", result.syncResult.written.join(", "));
    }
    console.log(
      result.remainingHold.length
        ? `Still on hold (${result.remainingHold.length}): ${result.remainingHold.join(", ")}`
        : "All models cleared! Ready for `pnpm release vX.Y.Z`.",
    );
  }
}
