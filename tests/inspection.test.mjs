import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { digest, screening } from "#rights";
import { record } from "#review";
import { imageFor } from "#cleared";
import { checklist, material, reviewDigest, verifyReview } from "#release-review";

const folder = "models/tower-bridge";
const [bridge] = screening([record(folder, "tower-bridge")], process.cwd());
const row = { ...bridge, posterHash: bridge.approval.posterHash };
const art = material(process.cwd());

test("only the exact current download set can pass a release review", () => {
  const rows = [row, { ...row, id: "second" }];
  const stamp = reviewDigest(rows, art);
  expect(() => verifyReview(rows.toReversed(), art, stamp)).not.toThrow();
  for (const changed of [
    { ...row, digest: "changed" },
    { ...row, approval: { ...row.approval, credit: "A new author" } },
    { ...row, access: "hold" },
    { ...row, access: "display" },
    { ...row, posterHash: "new" },
    { ...row, fingerprint: "new" },
    { ...row, approval: undefined },
  ]) {
    expect(() => verifyReview([changed, rows[1]], art, stamp)).toThrow();
  }
  expect(() => verifyReview([row], art, stamp)).toThrow();
  expect(() => verifyReview(rows, art.slice(1), stamp)).toThrow();
  expect(() => verifyReview(rows, art, "")).toThrow();
  expect(() => verifyReview([], art, stamp)).toThrow();
});

test("private checklists show the evidence and license without preselection", async () => {
  expect(digest(await imageFor(folder))).toBe(row.posterHash);
  const name = "<script>unexpected</script>";
  const html = await checklist(process.cwd(), [{ ...row, name }], art);
  expect(html).not.toContain(name);
  expect(html).toContain("&lt;script&gt;unexpected");
  expect(html).toContain("Exact poster");
  expect(html).toContain("Far model");
  expect(html).toContain("Reverse");
  expect(html).toContain(row.approval.credit);
  expect(html).toContain(row.approval.source);
  expect(html).toContain(readFileSync(folder + "/LICENSE", "utf8").split("\n")[0]);
  expect(html).toContain("docs/landmarks.webp");
  expect(html).not.toContain(" checked");
  expect(html).toContain('id="result" hidden');
  expect(html).toContain('id="show" disabled');
  expect(html).not.toMatch(/<img[^>]+ src="https?:/);
});
