import { researchBatch } from "#rights";
import { expect, test } from "vitest";
import { checkAdditions, modelScope, ownerBatch } from "#review";

const repo = { full_name: "AlbertAZ1992/every-landmark", owner: { id: 101 } };
const request = (id, head = repo, ref = "models/batch-summer") => ({
  repository: repo,
  pull_request: { user: { id }, head: { repo: head, ref } },
});
const files = ["models/arch/near.glb", "models/tower/entry.json"];
const arch = { id: "arch", revision: 1, digest: "one" };
const tower = { id: "tower", revision: 1, digest: "two" };

test("only an owner's same-repository batch branch selects the batch path", () => {
  expect(ownerBatch(request(101))).toBe(true);
  expect(ownerBatch(request(102))).toBe(false);
  expect(ownerBatch(request(101, null))).toBe(false);
  expect(ownerBatch(request(101, { full_name: "fork/project" }))).toBe(false);
  expect(ownerBatch(request(101, repo, "models/tower"))).toBe(false);
  expect(ownerBatch({})).toBe(false);
});

test("ordinary submissions stay single and batches remain model-only and bounded", () => {
  expect(() => modelScope(files, false)).toThrow("one model");
  expect(modelScope(files, true)).toEqual(["arch", "tower"]);
  for (const path of ["tools/run.mjs", "models/a/b/x.glb", "rights/decisions.json"]) {
    expect(() => modelScope([...files, path], true)).toThrow();
  }
  const large = Array.from({ length: 21 }, (_, i) => "models/arch-" + i + "/entry.json");
  expect(() => modelScope(large, true)).toThrow("20");
});

test("a batch can only add first revisions and must match every changed path", () => {
  checkAdditions([], [tower, arch], ["arch", "tower"]);
  expect(() => checkAdditions([], [tower, arch], ["tower"])).toThrow();
  expect(() => checkAdditions([arch], [tower], ["tower"])).toThrow();
  expect(() => checkAdditions([arch], [{ ...arch, digest: "new" }, tower], ["tower"])).toThrow();
  expect(() => checkAdditions([arch], [arch, { ...tower, revision: 2 }], ["tower"])).toThrow();
});

test("an offline lookup falls back to manual review once per batch", async () => {
  const calls = [];
  const rows = [{ qid: "Q1" }, { qid: "Q1" }, { qid: "Q2" }, {}];
  const leads = await researchBatch(rows, async (ids) => {
    calls.push(ids);
    throw new Error("offline");
  });
  expect(calls).toEqual([["Q1", "Q2"]]);
  for (const lines of leads.slice(0, 3)) expect(lines[0]).toContain("Lookup unavailable");
  expect(leads.at(-1)[0]).toContain("No verified");
});
