import { expect, test } from "vitest";
import { compare, nextStep, summary } from "#daily";

const previous = {
  ids: ["bridge"],
  decisions: { bridge: { expires: "2030-01-01" } },
  evidence: { bridge: { digest: "a" } },
};
const row = {
  id: "bridge",
  digest: "a",
  posterHash: "p",
  approval: { posterHash: "p" },
  access: "download",
};
const options = { tag: "v1.0.1", sha: "b".repeat(40), pulls: [], posters: new Set() };
const today = "2028-01-01";
const check = (rows, current = previous) => compare(rows, previous, current, today);

test("unchanged downloads need no action", () => {
  expect(summary(check([row]), options)).toContain("No model changes");
});
test("new packages await rights and only move to eligible with matching posters", () => {
  const other = { ...row, id: "gate" };
  const waiting = check([row, { ...other, access: "hold" }]);
  expect(summary(waiting, options)).toContain("2 merged · 1 eligible · 1 blocked");
  expect(check([row, { ...other, posterHash: "new" }]).blocked).toHaveLength(1);
  const ready = check([row, other]);
  expect(ready.approved.map((r) => r.id)).toEqual(["gate"]);
  expect(summary(ready, options)).toContain("Ready for final review");
});
test("renewals, changed geometry, removals and due dates are distinct", () => {
  const current = { ...previous, decisions: { bridge: { expires: "2028-01-12" } } };
  expect(check([row], current).approved[0].change).toBe("Review changed");
  expect(check([row], current).due).toEqual([
    { id: "bridge", expires: "2028-01-12", expired: false },
  ]);
  expect(check([{ ...row, digest: "new" }]).approved[0].change).toBe("Revised");
  expect(check([{ ...row, id: "other" }]).removed).toEqual(["bridge"]);
});
test("missing results, unsafe IDs and malformed release names cannot show a green result", () => {
  expect(() => check([])).toThrow();
  expect(() => check([row, row])).toThrow();
  expect(() => check([{ ...row, id: "a/b" }])).toThrow();
  expect(() => summary(check([row]), { ...options, tag: "-X" })).toThrow();
});
test("successful CI alone leaves human review open", () => {
  const pr = { statusCheckRollup: [{ conclusion: "SUCCESS" }] };
  expect(nextStep(pr)).toBe("Review needed");
  expect(nextStep({ ...pr, isDraft: true })).toBe("Draft");
  expect(nextStep({ ...pr, mergeable: "CONFLICTING" })).toBe("Resolve conflicts");
  expect(nextStep({ ...pr, reviewDecision: "APPROVED" })).toBe("Approval recorded");
  expect(nextStep({ statusCheckRollup: [] })).toBe("Await checks");
  expect(nextStep({ statusCheckRollup: [{ conclusion: "FAILURE" }] })).toBe("Check failed");
});
test("PR paths and titles cannot inject markdown or mentions", () => {
  const pr = {
    number: 5,
    files: [{ path: "models/@everyone/x" }],
    title: "@everyone",
    statusCheckRollup: [],
  };
  const text = summary(check([row]), { ...options, pulls: [pr] });
  expect(text).toContain("/pull/5");
  expect(text).not.toContain("@everyone");
});

test("a partial file listing never claims to count the whole batch", () => {
  const files = Array.from({ length: 5 }, (_, i) => ({
    path: "models/tower-" + i + "/entry.json",
  }));
  const pr = { number: 4, files, changedFiles: 133, statusCheckRollup: [] };
  const text = summary(check([row]), { ...options, pulls: [pr] });
  expect(text).toContain("See all changed files in PR");
  expect(text).not.toContain("5 models");
});

test.each(["STALE", "STARTUP_FAILURE"])("terminal check %s needs attention", (conclusion) => {
  expect(nextStep({ statusCheckRollup: [{ conclusion }] })).toBe("Check failed");
});
