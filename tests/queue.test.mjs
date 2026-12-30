import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { checkDraft, writeQueue } from "#rights-queue";
import { digest, screening } from "#rights";
import { record } from "#review";
import { imageFor } from "#cleared";

test("the offline review form offers only eligible scopes and starts on hold", async () => {
  const dir = mkdtempSync(join(tmpdir(), "el-queue-"));
  try {
    const id = "tower-bridge";
    const folder = join("models", id);
    const [row] = screening([record(folder, id)], process.cwd());
    row.access = "hold";
    row.posterHash = digest(await imageFor(folder));
    row.name = "</h2><script>alert(42)</script>";
    row.requested = "display";
    const rows = [
      row,
      { ...row, route: "research" },
      { ...row, route: "replace" },
      { ...row, access: "download" },
      { ...row, evidence: null },
    ];
    expect(await writeQueue(process.cwd(), rows, dir)).toBe(1);
    const html = readFileSync(join(dir, "index.html"), "utf8");
    expect(html.match(/data:image\/webp/g)).toHaveLength(3);
    expect(html).not.toContain(row.name);
    expect(html).not.toContain('value="download"');
    expect(html).toContain("Keep on hold");
    expect(html).toContain("<fieldset disabled hidden>");
    expect(html).not.toContain(" checked");
    const draft = join(dir, "draft.json");
    const grant = {
      use: "display",
      reviewer: "Test only",
      reviewed: "2020-01-01",
      expires: "2099-01-01",
      basis: "Test only",
      credit: "Test only",
      source: "https://example.org/test",
      geometry: true,
      subject: true,
      references: true,
      poster: true,
      fingerprint: row.fingerprint,
      posterHash: row.posterHash,
    };
    const check = (patch) => {
      writeFileSync(draft, JSON.stringify({ [id]: { ...grant, ...patch } }));
      return checkDraft([row], draft);
    };
    expect(check({})).toEqual([id]);
    expect(() => check({ notes: "Private" })).toThrow("Unexpected decision field");
    expect(() => check({ geometry: false })).toThrow("geometry");
    expect(() => check({ posterHash: "b".repeat(64) })).toThrow("outdated");
    expect(() => check({ use: "download", editable: true, redistribution: true })).toThrow(
      "outdated",
    );
    expect(() => check({ fingerprint: "a".repeat(64) })).toThrow("outdated");
    expect(() => check({ expires: "2021-01-01" })).toThrow("outdated");
    expect(() => checkDraft([], draft)).toThrow("Unavailable");
    writeFileSync(draft, "{}");
    expect(() => checkDraft([row], draft)).toThrow("Empty");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 15000);
