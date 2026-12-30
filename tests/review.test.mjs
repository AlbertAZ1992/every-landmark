import { afterAll, expect, test } from "vitest";
import { exportLibrary } from "#library";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  cpSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { preflight } from "#submission";
import { verifyRecipe } from "#review";
import { audit, compareRevisions, payload, record, review, scope, readModels } from "#review";

const temp = mkdtempSync(join(tmpdir(), "everylandmark-review-"));
afterAll(() => rmSync(temp, { recursive: true }));

const output = "site/out/examples/";
const first = {
  id: "one",
  name: "Beacon",
  revision: 1,
  authors: ["Sam"],
  keys: ["osm:way/31"],
  digest: "r1",
  license: "MIT",
  payloads: ["one-a", "one-b"],
  site: { lat: 12, lon: 9 },
};
const second = { ...first, id: "two", name: "Clock", keys: [], payloads: ["two-a", "two-b"] };
const updated = { ...first, revision: 2, digest: "r2" };
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");

test("the duplicate checks cover both tiers of every model", { timeout: 60000 }, () => {
  const catalog = JSON.parse(readFileSync("site/out/catalog.json"));
  for (const reference of readModels(process.cwd())) {
    const { id } = reference;
    const packageDir = mkdtempSync(join(temp, "study-"));
    const archive = join(output, id, id + ".zip");
    const access = catalog.find((row) => row.id === id).rights;
    if (access.access === "download") {
      execFileSync("unzip", ["-qo", archive, "-d", packageDir]);
      const notice = join(packageDir, "REUSE.txt");
      expect(readFileSync(notice, "utf8")).toContain(access.credit);
      rmSync(notice);
    } else {
      expect(existsSync(archive)).toBe(false);
      cpSync(join(output, id), packageDir, { recursive: true });
      rmSync(join(packageDir, "poster.webp"));
      rmSync(join(packageDir, "license.txt"));
    }
    const row = record(packageDir, id);
    expect(row.keys).toEqual(reference.keys);
    expect(row.payloads).toEqual(reference.payloads);
    const bytes = readFileSync(output + id + "/near.glb");
    bytes[20] ^= 1;
    expect(payload(bytes)).toBe(reference.payloads[0]);
    expect(() => audit([row, { ...row, id: "renamed", keys: [] }])).toThrow("Repeated GLB");
  }
});

test("an identifier collision blocks a new submission regardless of its name", () => {
  expect(() => audit([first, { ...second, keys: first.keys }])).toThrow("Shared identifier");
  expect(() => audit([first, { ...second, id: "one" }])).toThrow("duplicate ID");
  expect(() => audit([first, { ...second, payloads: ["one-b"] }])).toThrow("Repeated GLB");
});

test("nearby structures and normalized names go to human review", () => {
  expect(audit([first, { ...second, site: { lat: 12.0001, lon: 9 } }])[0]).toContain(
    "nearby anchor",
  );
  expect(audit([first, { ...second, name: "BÉA-CON" }])[0]).toContain("similar name");
  expect(audit([first, { ...second, site: { lat: 13, lon: 9 } }])).toEqual([]);
});
test("revision rules protect prior work", () => {
  compareRevisions([], [first]);
  compareRevisions([first], [updated]);
  expect(() => compareRevisions([first], [])).toThrow("Removal");
  expect(() => compareRevisions([], [updated])).toThrow("revision");
  expect(() => compareRevisions([first], [{ ...updated, revision: 1 }])).toThrow("revision");
  expect(() => compareRevisions([first], [{ ...updated, authors: ["Ada"] }])).toThrow("credits");
  expect(() => compareRevisions([first], [{ ...updated, keys: [] }])).toThrow("keys");
  expect(() => compareRevisions([first], [{ ...updated, license: "CC0-1.0" }])).toThrow("License");
});
test("a PR has one folder and no executable files", () => {
  scope(["models/foo/entry.json", "models/foo/near.glb"]);
  expect(() => scope(["models/foo/entry.json", "models/bar/LICENSE"])).toThrow();
  expect(() => scope(["models/foo/near.glb", "package.json"])).toThrow();
  expect(() => scope(["models/foo/data/run.mjs"])).toThrow();
});

function fixture() {
  const dir = mkdtempSync(join(temp, "fixture-"));
  const from = output + "elizabeth-tower/";
  for (const name of ["LICENSE", "near.glb", "far.glb", "manifest.json", "entry.json"]) {
    copyFileSync(from + name, join(dir, name));
  }
  return dir;
}
function update(dir, file, change) {
  const path = join(dir, file + ".json");
  const data = JSON.parse(readFileSync(path));
  change(data);
  writeFileSync(path, JSON.stringify(data));
}
test("untrusted packages cannot redirect reads or add scripts", () => {
  const dir = fixture();
  symlinkSync("manifest.json", join(dir, "recipe.json"));
  expect(() => record(dir, "elizabeth-tower")).toThrow("Invalid file");
  writeFileSync(join(dir, "a.js"), "throw Error()");
  expect(() => record(dir, "elizabeth-tower")).toThrow("Unexpected file");
});
test("entity keys are recognized in sources, and bad keys fail", () => {
  const dir = fixture();
  update(dir, "manifest", (m) => {
    m.sources = ["https://www.openstreetmap.org/way/12", "https://www.wikidata.org/wiki/Q243"];
  });
  expect(record(dir, "elizabeth-tower").keys).toContain("wikidata:Q243");
  expect(record(dir, "elizabeth-tower").keys).toContain("osm:way/12");
  update(dir, "entry", (e) => {
    e.keys = ["osm:123"];
  });
  expect(() => record(dir, "elizabeth-tower")).toThrow("identifier");
});

function gitFixture(dir) {
  const git = (...args) =>
    execFileSync("git", [
      "-C",
      dir,
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@localhost",
      "-c",
      "commit.gpgsign=false",
      ...args,
    ]);
  git("init", "-q");
  git("commit", "-qm", "Base", "--allow-empty");
  git("add", "models");
  git("commit", "-qm", "Add one fixture");
  return git;
}
test("the CI entry point reads just the proposed model and refuses a mixed diff", () => {
  const root = mkdtempSync(join(temp, "pr-"));
  const dir = join(root, "models/fixture");
  mkdirSync(dir, { recursive: true });
  const source = fixture();
  for (const file of ["LICENSE", "entry.json", "manifest.json", "near.glb", "far.glb"]) {
    copyFileSync(join(source, file), join(dir, file));
  }
  update(dir, "entry", (e) => {
    e.id = "fixture";
    e.city = "Tokyo";
    e.country = "Japan";
    e.keys = [];
  });
  update(dir, "manifest", (m) => {
    m.name = "CI fixture";
    for (const tier of ["near", "far"]) {
      const path = join(dir, tier + ".glb");
      const b = readFileSync(path);
      b[b.length - 1] ^= 1;
      writeFileSync(path, b);
      m.models[tier].sha256 = digest(b);
    }
  });
  writeFileSync(
    join(dir, "rights.json"),
    JSON.stringify({
      origin: "Built from scratch",
      reuse: "No imported assets",
      subject: "Check the design",
      requested: "download",
      sources: ["https://example.org/history"],
    }),
  );
  const git = gitFixture(root);
  const base = mkdtempSync(join(temp, "base-"));
  expect(preflight(root, "HEAD^").id).toBe("fixture");
  expect(() => preflight(root)).toThrow("one model");
  expect(review(base, root).checked).toBe(1);
  const cli = execFileSync(process.execPath, [resolve("tools/review.mjs"), "--candidate", root], {
    cwd: base,
  });
  expect(cli.toString()).toContain("checked: 1");
  expect(cli.toString()).toContain("Rights review: hold");
  const claim = join(dir, "rights.json");
  const original = readFileSync(claim);
  rmSync(claim);
  expect(() => preflight(root, "HEAD^")).toThrow("rights.json");
  expect(() =>
    execFileSync(process.execPath, [resolve("tools/review.mjs"), "--candidate", root], {
      cwd: base,
      stdio: "pipe",
    }),
  ).toThrow();
  writeFileSync(claim, original);
  writeFileSync(join(root, "unsafe.js"), "throw Error()");
  git("add", "unsafe.js");
  git("commit", "-qm", "Mixed files");
  expect(() => review(base, root)).toThrow("only model files");
});

test("package camera and public labels must be valid when provided", () => {
  const path = fixture();
  update(path, "entry", (entry) => {
    entry.city = "Tokyo";
    entry.country = "Japan";
    entry.view = [-0.3, 0.4];
  });
  expect(record(path, "elizabeth-tower").city).toBe("Tokyo");
  update(path, "entry", (entry) => {
    entry.view[1] = 4;
  });
  expect(() => record(path, "elizabeth-tower")).toThrow("elevation");
  update(path, "entry", (entry) => {
    entry.country = " ";
  });
  expect(() => record(path, "elizabeth-tower")).toThrow("country");
});

function renderReport(base, proposed) {
  const script = resolve("tools/report.mjs");
  execFileSync(process.execPath, [script, "--candidate", proposed], { cwd: base });
  return readFileSync(join(base, ".work/review.html"), "utf8");
}

async function publishFixture(root) {
  const dir = mkdtempSync(join(temp, "export-"));
  const dest = join(dir, "public");
  const stale = join(dest, "examples/elizabeth-tower/elizabeth-tower.zip");
  mkdirSync(join(dest, "examples/elizabeth-tower"), { recursive: true });
  writeFileSync(stale, "previous revision");
  await exportLibrary({ root, dir, dest, approve: (file) => join(dest, file) });
  const [item] = JSON.parse(readFileSync(join(dest, "catalog.json")));
  expect(item.download).toBeUndefined();
  expect(item.sha256).toBeUndefined();
  expect(existsSync(stale)).toBe(false);
  expect(readFileSync(join(dest, item.base, "poster.webp")).length).toBeGreaterThan(800);
  expect(existsSync(join(dest, "models.zip"))).toBe(false);
  expect(existsSync(join(dest, item.base, "near.glb"))).toBe(true);
  expect(existsSync(join(dest, item.base, "recipe.json"))).toBe(false);
  expect(item.hasRecipe).toBe(false);
  return item;
}

test(
  "unapproved contributions and revisions have a review preview and no ZIP",
  { timeout: 60000 },
  async () => {
    const base = mkdtempSync(join(temp, "before-"));
    const root = mkdtempSync(join(temp, "proposal-"));
    const folder = join(root, "models/elizabeth-tower");
    cpSync(fixture(), folder, { recursive: true });
    update(folder, "entry", (entry) => {
      entry.revision = 1;
    });
    const git = gitFixture(root);
    expect(() => review(base, root)).toThrow("require rights.json");
    writeFileSync(
      join(folder, "rights.json"),
      JSON.stringify({
        origin: "Original geometry",
        reuse: "No borrowed assets",
        subject: "Review the tower",
        requested: "display",
        sources: ["https://example.org/source"],
      }),
    );
    git("add", "models");
    git("commit", "-qm", "Add missing rights");
    const fresh = renderReport(base, root);
    expect(fresh).toContain("Proposed · Revision 1");
    expect(fresh).toContain("Rights review · hold");
    expect(fresh).toContain("Original geometry");
    expect(fresh).toContain("Rights checks to follow up");
    expect(fresh).toContain("Offline review");
    expect(fresh).toContain("No recipe supplied");
    expect(fresh.match(/data:image\/webp;base64/g)).toHaveLength(4);
    const firstExport = await publishFixture(root);
    cpSync(folder, join(base, "models/elizabeth-tower"), { recursive: true });
    update(folder, "entry", (entry) => {
      entry.revision = 2;
      entry.authors.push("Contributor <b>Two</b>");
    });
    git("add", "models");
    git("commit", "-qm", "Update credits");
    expect(preflight(root, "HEAD^").revision).toBe(2);
    const updateReport = renderReport(base, root);
    expect(updateReport).toContain("Before · Revision 1");
    expect(updateReport).toContain("Proposed · Revision 2");
    expect(updateReport).toContain("Contributor &lt;b&gt;Two&lt;/b&gt;");
    expect(updateReport.match(/data:image\/webp;base64/g)).toHaveLength(8);
    const revised = await publishFixture(root);
    expect(revised.revision).toBe(2);
    expect(revised.rights.fingerprint).not.toBe(firstExport.rights.fingerprint);
    expect(revised.near.sha256).toBe(firstExport.near.sha256);
    expect((await publishFixture(root)).rights.fingerprint).toBe(revised.rights.fingerprint);
  },
);

test("a valid file hash cannot hide a changed recipe or a mismatched source", () => {
  const dir = mkdtempSync(join(temp, "replay-"));
  cpSync("models/eiffel-tower", dir, { recursive: true });
  expect(verifyRecipe(dir)).toContain("byte for byte");
  update(dir, "recipe", (r) => r.sources.push("An extra reference"));
  expect(() => verifyRecipe(dir)).toThrow("manifest differ");
  update(dir, "recipe", (r) => {
    r.sources.pop();
    r.colors[r.parts[0].slot] = "#00ffab";
  });
  expect(() => verifyRecipe(dir)).toThrow("cannot reproduce");
  rmSync(join(dir, "recipe.json"));
  expect(verifyRecipe(dir)).toContain("manually");
});
