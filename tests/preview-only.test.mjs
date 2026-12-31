import { expect, test } from "vitest";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exportLibrary } from "#library";
import { exportCleared } from "#cleared";
import { byAccess, filter } from "#filter";
import { ledger, screening, verifyPublishedReview } from "#rights";
import { readModels } from "#review";
import { listedUse } from "#ranking";
import { autoApprovePending } from "#rights-approve";

test("public preview needs an independent scope, never a still or automatic approval", async () => {
  const root = mkdtempSync(join(tmpdir(), "scope-"));
  try {
    const id = "tower-bridge";
    cpSync("models/" + id, join(root, "models", id), { recursive: true });
    mkdirSync(join(root, "rights"));
    const save = (name, value) =>
      writeFileSync(join(root, "rights", name + ".json"), JSON.stringify({ [id]: value }));
    const { evidence, decisions } = ledger(".");
    const rows = readModels(root);
    const review = () => screening(rows, root)[0];
    save("evidence", { ...evidence[id], route: "display" });
    const decision = {
      ...decisions[id],
      use: "preview",
      offerDownload: false,
      publicSource: true,
      interactive: true,
      fingerprint: review().fingerprint,
    };
    save("decisions", decision);
    expect(review().access).toBe("hold");
    save("evidence", { ...evidence[id], route: "preview" });
    expect(review().access).toBe("hold");
    decision.fingerprint = review().fingerprint;
    for (const override of [
      { publicSource: false },
      { interactive: false },
      { offerDownload: true },
    ]) {
      save("decisions", { ...decision, ...override });
      expect(review).toThrow();
    }
    save("decisions", decision);
    expect(review().access).toBe("preview");
    expect((await autoApprovePending(root, { sync: false })).approved).toEqual([]);
    expect(() => verifyPublishedReview({ offerDownload: true, rights: {} }, review())).toThrow();
    save("decisions", { ...decision, use: "download", offerDownload: true });
    expect(review().access).toBe("hold");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test(
  "switching off site downloads preserves both viewer meshes and removes stale packages",
  { timeout: 30000 },
  async () => {
    const root = mkdtempSync(join(tmpdir(), "preview-only-"));
    try {
      const id = "tower-bridge";
      const other = "elizabeth-tower";
      const { decisions, evidence } = ledger(".");
      const dest = join(root, "site");
      mkdirSync(join(root, "rights"));
      const write = (name, obj) =>
        writeFileSync(
          join(root, "rights", name + ".json"),
          JSON.stringify({ [id]: obj[id], [other]: obj[other] }),
        );
      for (const name of [id, other])
        cpSync(join("models", name), join(root, "models", name), { recursive: true });
      write("evidence", evidence);
      const approve = (path) => join(dest, path);
      const build = () => {
        write("decisions", decisions);
        const dir = mkdtempSync(join(root, "work-"));
        return exportLibrary({ root, dest, dir, approve });
      };
      await build();
      const file = (name) => approve("examples/" + id + "/" + name);
      expect(existsSync(file(id + ".zip"))).toBe(true);
      expect(existsSync(file("recipe.json"))).toBe(true);
      decisions[id].offerDownload = false;
      const list = await build();
      const item = list.find((row) => row.id === id);
      expect(item.rights.access).toBe("preview");
      expect(item.offerDownload).toBe(false);
      expect(item.download).toBeUndefined();
      expect(item.sha256).toBeUndefined();
      expect(listedUse(item)).toBe("preview");
      expect(filter(byAccess(list, "preview"), "bridge", "London")).toEqual([item]);
      expect(byAccess(list, "download").map((row) => row.id)).toEqual([other]);
      for (const name of ["near.glb", "far.glb", "LICENSE"]) {
        expect(readFileSync(file(name)).equals(readFileSync(join("models", id, name)))).toBe(true);
      }
      for (const name of [id + ".zip", "recipe.json"]) expect(existsSync(file(name))).toBe(false);
      const paths = execFileSync("unzip", ["-Z1", approve("models.zip")], { encoding: "utf8" });
      expect(paths).not.toContain(id + "/");
      expect(paths).toContain(other + "/near.glb");
      const kit = join(root, "kit");
      await exportCleared(root, kit);
      expect(existsSync(join(kit, id + ".zip"))).toBe(false);
      expect(
        readFileSync(join(kit, "all/models.zip")).equals(readFileSync(approve("models.zip"))),
      ).toBe(true);
      decisions[other].offerDownload = false;
      await build();
      expect(existsSync(approve("models.zip"))).toBe(false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  },
);
