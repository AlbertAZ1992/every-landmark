import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { digest, dueReviews, verifyPublishedReview } from "#rights";

test("remind the maintainer in the last 30 days and distinguish expired reviews", () => {
  const approvals = {
    later: { expires: "2028-03-31" },
    today: { expires: "2028-02-29" },
    upcoming: { expires: "2028-03-30" },
    overdue: { expires: "2028-02-28" },
  };
  const result = dueReviews(approvals, "2028-02-29");
  expect(result.map((r) => [r.id, r.expired])).toEqual([
    ["overdue", true],
    ["today", true],
    ["upcoming", false],
  ]);
});

test("release preflight refuses old credits even if the GLBs and evidence match", () => {
  const grant = {
    credit: "Artist",
    expires: "2029-01-01",
    basis: "Original work",
    source: "https://example.org/terms",
  };
  const row = { id: "sample", approval: grant, access: "download", fingerprint: "original" };
  const rights = {
    access: row.access,
    fingerprint: row.fingerprint,
    credit: grant.credit,
    expires: grant.expires,
    sources: [grant.source],
    reason: grant.basis,
    decisionHash: digest(JSON.stringify(grant)),
  };
  expect(() => verifyPublishedReview({ rights }, row)).not.toThrow();
  for (const key of ["credit", "expires", "basis", "source", "reviewed"]) {
    const approval = { ...grant, [key]: "changed" };
    expect(() => verifyPublishedReview({ rights }, { ...row, approval })).toThrow("Rebuild");
  }
  const edited = { ...rights, credit: "Other artist" };
  expect(() => verifyPublishedReview({ rights: edited }, row)).toThrow("Rebuild");
});

test("all downloadable entries match their current decision", () => {
  const decisions = JSON.parse(readFileSync("rights/decisions.json"));
  const catalog = JSON.parse(readFileSync("site/out/catalog.json"));
  for (const item of catalog.filter((m) => m.download)) {
    const { fingerprint, access } = item.rights;
    const row = { id: item.id, approval: decisions[item.id], fingerprint, access };
    verifyPublishedReview(item, row);
  }
});
