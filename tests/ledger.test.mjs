import { execFileSync } from "node:child_process";
import {
  cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, expect, test } from "vitest";
import { ledger } from "#rights";

const root = mkdtempSync(join(tmpdir(), "review-ledger-"));
afterAll(() => rmSync(root, { recursive: true }));
const changes = join(root, "candidate");
const project = join(root, "trusted");
const check = () =>
  execFileSync(process.execPath, [resolve("tools/rights-report.mjs"), "--ledger", changes], {
    cwd: project,
    encoding: "utf8",
    stdio: "pipe",
  });

test("a changed poster pauses downloads in both reviewer reports", () => {
  const cwd = join(root, "poster");
  const id = "tower-bridge";
  const trusted = ledger(process.cwd());
  const grant = trusted.decisions[id];
  cpSync("models/" + id, join(cwd, "models", id), { recursive: true });
  mkdirSync(join(cwd, "rights"));
  const save = (key, row) =>
    writeFileSync(join(cwd, "rights", key + ".json"), JSON.stringify({ [id]: row }));
  const read = (name) => readFileSync(join(cwd, ".work/rights", name), "utf8");
  const run = () => execFileSync(process.execPath, [resolve("tools/rights-report.mjs")], { cwd });
  save("evidence", trusted.evidence[id]);
  save("decisions", grant);
  run();
  expect(read("review.md")).toContain("download | " + grant.reviewer + " | " + grant.expires);
  save("decisions", { ...grant, posterHash: "0".repeat(64) });
  run();
  expect(read("review.md")).toContain("hold | — | — | The poster changed");
  const [review] = JSON.parse(read("report.json"));
  expect(review.access).toBe("hold");
  expect(review.approval).toBeUndefined();
}, 20000);

test("review ledger changes as data against models from the base checkout", () => {
  const id = "tower-bridge";
  const trusted = ledger(process.cwd());
  cpSync("models/" + id, join(project, "models", id), { recursive: true });
  mkdirSync(join(changes, "rights"), { recursive: true });
  const save = (file, data) =>
    writeFileSync(join(changes, "rights", file + ".json"), JSON.stringify(data));
  save("evidence", { [id]: trusted.evidence[id] });
  expect(check()).toContain("Maintainer review still required");
  save("decisions", { phantom: {} });
  expect(check).toThrow(/Unknown model/);
  save("decisions", {});
  save("evidence", { [id]: { ...trusted.evidence[id], digest: "stale" } });
  expect(check).toThrow(/evidence digest/);
  rmSync(join(changes, "rights/decisions.json"));
  symlinkSync("evidence.json", join(changes, "rights/decisions.json"));
  expect(() => ledger(changes)).toThrow("Invalid ledger file");
}, 20000);
