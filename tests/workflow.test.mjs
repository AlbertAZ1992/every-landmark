import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { expect, test } from "vitest";
import { renderDoc } from "#documents";
import { screening } from "#rights";
import { readModels } from "#review";
import { approveRights, autoApprovePending, pendingDraft } from "#rights-approve";
import { regionFor, renderGallery, syncCollection, updateReadme } from "#sync-collection";
import { prepareRelease } from "../tools/release.mjs";

function makeTempRepo() {
  const dir = mkdtempSync(join(tmpdir(), "everylandmark-workflow-"));
  for (const rel of [
    "models/stonehenge",
    "models/taj-mahal",
    "rights",
    "docs",
    "README.md",
    "LICENSE.md",
    "examples/palette.webp",
    "site/app/tower.webp",
    "skills/everylandmark/assets/lighthouse.png",
    "skills/everylandmark/LICENSE",
  ]) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    cpSync(rel, join(dir, rel), { recursive: true });
  }
  // Keep only the two copied models in the temp ledger so audit/screening stay self-contained
  for (const file of ["evidence.json", "decisions.json"]) {
    const path = join(dir, "rights", file);
    const data = JSON.parse(readFileSync(path, "utf8"));
    const slim = Object.fromEntries(
      Object.entries(data).filter(([k]) => k === "stonehenge" || k === "taj-mahal"),
    );
    writeFileSync(path, JSON.stringify(slim, null, 2) + "\n");
  }
  return dir;
}

test("regionFor maps countries consistently and falls back cleanly", () => {
  expect(regionFor("Türkiye")).toBe("Europe & Türkiye");
  expect(regionFor("Turkey")).toBe("Europe & Türkiye");
  expect(regionFor("Jordan")).toBe("Asia, Middle East & Oceania");
  expect(regionFor("Brazil")).toBe("South America");
  expect(regionFor("Egypt")).toBe("Africa");
  expect(regionFor("Antarctica")).toBe("Other regions");
});

test("renderGallery and updateReadme handle new regions without raw HTML", () => {
  const rows = [
    ...readModels(process.cwd()),
    {
      id: "christ-the-redeemer",
      name: "Christ the Redeemer",
      city: "Rio de Janeiro",
      country: "Brazil",
    },
  ];
  const expectedModels = rows.length;
  const expectedCities = new Set(rows.map((r) => r.city)).size;
  const expectedGlbs = expectedModels * 2;

  const gallery = renderGallery(rows);
  expect(gallery).toContain("## More in South America");
  expect(gallery).toContain("[![Christ the Redeemer](collection/christ-the-redeemer.webp)]");

  const readme = updateReadme(readFileSync("README.md", "utf8"), rows);
  expect(readme).toContain(`[${expectedModels} landmarks](#included-landmarks)`);
  expect(readme).toContain(
    `**[${expectedModels} models](docs/gallery.md)** · **${expectedCities} cities** · **${expectedGlbs} GLBs**`,
  );
  expect(readme).toContain("**South America (1)**");
  expect(readme).toContain("**Rio de Janeiro:** [Christ the Redeemer](models/christ-the-redeemer/)");
  expect(() => renderDoc("README.md", readme)).not.toThrow();
});

test("pendingDraft -> approveRights -> syncCollection automates ledger, poster, gallery, and README", async () => {
  const dir = makeTempRepo();
  try {
    // Remove stonehenge from evidence & decisions to simulate a freshly merged PR
    for (const file of ["evidence.json", "decisions.json"]) {
      const path = join(dir, "rights", file);
      const data = JSON.parse(readFileSync(path, "utf8"));
      delete data.stonehenge;
      writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
    }

    const draftPath = join(dir, ".work", "pending.json");
    const pending = pendingDraft(dir, { outPath: draftPath });
    expect(pending.pending).toEqual(["stonehenge"]);
    expect(pending.draft.stonehenge.basis).toContain("TODO");

    // Rejects unfinished TODO placeholders
    await expect(approveRights(dir, pending.draft)).rejects.toThrow(/TODO/);

    // Fill in only the human judgment fields (zero hashes/fingerprints!)
    pending.draft.stonehenge.basis =
      "The prehistoric stone circle predates UK copyright by millennia; simplified exterior facets only.";
    pending.draft.stonehenge.credit = "Model © 2026 hpppxl (MIT) · Historic design: Prehistoric builders";
    pending.draft.stonehenge.inception = [-2500];
    pending.draft.stonehenge.countries = ["Q145"];

    const res = await approveRights(dir, pending.draft, {
      reviewer: "Test Maintainer",
      reviewed: "2026-12-31",
    });
    expect(res.approved).toEqual(["stonehenge"]);
    expect(res.remainingHold).toEqual([]);

    const rows = screening(readModels(dir), dir);
    const stonehenge = rows.find((r) => r.id === "stonehenge");
    expect(stonehenge?.access).toBe("download");
    expect(stonehenge?.approval?.expires).toBe("2027-12-31");

    const check = await syncCollection(dir, { check: true });
    expect(check.drift).toEqual([]);
    expect(check.models).toBe(2);
    expect(readFileSync(join(dir, "docs/gallery.md"), "utf8")).toContain("Stonehenge");
    expect(readFileSync(join(dir, "README.md"), "utf8")).toContain("2 models](docs/gallery.md)");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("prepareRelease validates version, blocks held models, and computes a verified 64-char review code", async () => {
  const dir = makeTempRepo();
  try {
    await syncCollection(dir);
    await expect(prepareRelease(dir, "bad-tag", { dryRun: true, skipGit: true })).rejects.toThrow();
    const ready = await prepareRelease(dir, "v9.9.9", { dryRun: true, skipGit: true });
    expect(ready.version).toBe("v9.9.9");
    expect(ready.code).toMatch(/^[a-f0-9]{64}$/);
    expect(ready.models).toBe(2);

    // Removing one decision must block release readiness
    const decisionsPath = join(dir, "rights/decisions.json");
    const decisions = JSON.parse(readFileSync(decisionsPath, "utf8"));
    delete decisions.stonehenge;
    writeFileSync(decisionsPath, JSON.stringify(decisions, null, 2) + "\n");
    await syncCollection(dir);
    await expect(prepareRelease(dir, "v9.9.9", { dryRun: true, skipGit: true })).rejects.toThrow(
      /blocked/i,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("autoApprovePending derives rights ledger entries from submitted rights.json with zero manual JSON", async () => {
  const dir = makeTempRepo();
  try {
    for (const file of ["evidence.json", "decisions.json"]) {
      const path = join(dir, "rights", file);
      const data = JSON.parse(readFileSync(path, "utf8"));
      delete data["taj-mahal"];
      writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
    }

    const res = await autoApprovePending(dir, {
      models: ["taj-mahal"],
      reviewer: "AlbertAZ1992 (GitHub Actions PR #7)",
      reviewed: "2026-12-31",
    });
    expect(res.approved).toEqual(["taj-mahal"]);
    expect(res.remainingHold).toEqual([]);

    const rows = screening(readModels(dir), dir);
    const taj = rows.find((r) => r.id === "taj-mahal");
    expect(taj?.access).toBe("download");
    expect(taj?.approval?.basis).toContain("1648");
    expect(taj?.approval?.credit).toContain("hpppxl (MIT)");

    const check = await syncCollection(dir, { check: true });
    expect(check.drift).toEqual([]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("approve-rights workflow is owner-only, checks out community, and pins all actions", () => {
  const yml = readFileSync(".github/workflows/approve-rights.yml", "utf8");
  expect(yml).toContain("github.actor == 'AlbertAZ1992'");
  expect(yml).toContain("github.event.comment.author_association == 'OWNER'");
  expect(yml).toContain("ref: community");
  expect(yml).not.toContain("pull_request_target");
  for (const [, action] of yml.matchAll(/uses: (\S+)/g)) {
    expect(action).toMatch(/@[0-9a-f]{40}$/);
  }
});
