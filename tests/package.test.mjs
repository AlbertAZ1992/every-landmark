import { afterAll, expect, test } from "vitest";
import { checkPackage } from "#check";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";

const root = "site/out";
const temp = mkdtempSync(join(tmpdir(), "everylandmark-format-"));
afterAll(() => rmSync(temp, { recursive: true }));
const unzip = (archive, dir) => execFileSync("unzip", ["-q", join(root, archive), "-d", dir]);
unzip("everylandmark.zip", temp);
const cli = join(temp, "everylandmark/scripts/check.mjs");

function model(id = "elizabeth-tower") {
  const dir = mkdtempSync(join(temp, id));
  cpSync(join("models", id), dir, { recursive: true });
  return dir;
}
function edit(dir, file, fn) {
  const path = join(dir, file + ".json");
  const data = JSON.parse(readFileSync(path));
  fn(data);
  writeFileSync(path, JSON.stringify(data));
}

test("the checker in the standalone ZIP can read every model offline", { timeout: 90000 }, () => {
  for (const row of JSON.parse(readFileSync(join(root, "catalog.json")))) {
    const dir = mkdtempSync(join(temp, row.id));
    if (row.rights.access === "download") unzip(row.base + row.id + ".zip", dir);
    else cpSync(join("models", row.id), dir, { recursive: true });
    const json = execFileSync(process.execPath, ["--no-experimental-fetch", cli, dir]);
    expect(JSON.parse(json)).toEqual({ id: row.id, kind: row.kind, revision: row.revision });
  }
});

test("a revision keeps its publisher notice separate from the working files", () => {
  const dir = join(mkdtempSync(join(temp, "rev-")), "tower-bridge");
  cpSync("models/tower-bridge", dir, { recursive: true });
  writeFileSync(join(dir, "REUSE.txt"), "Publisher credit");
  const run = () =>
    execFileSync(process.execPath, [join(temp, "everylandmark/scripts/submission.mjs"), dir], {
      stdio: "pipe",
    });
  expect(run).toThrow("Keep REUSE.txt with the original download");
  expect(readFileSync(join(dir, "REUSE.txt"), "utf8")).toBe("Publisher credit");
});

test("an aliased checker validates input and exits nonzero on malformed packages", () => {
  const link = join(temp, "linked-check.mjs");
  symlinkSync(cli, link);
  const folder = model();
  const run = () => execFileSync(process.execPath, [link, folder], { stdio: "pipe" });
  expect(JSON.parse(run()).id).toBe("elizabeth-tower");
  writeFileSync(join(folder, "LICENSE"), "");
  expect(run).toThrow("LICENSE is empty");
});

test.each([
  [
    "entry",
    (data) => {
      data.authors = [];
    },
    "authors",
  ],
  [
    "entry",
    (data) => {
      data.revision = 0;
    },
    "revision",
  ],
  [
    "entry",
    (data) => {
      delete data.license;
    },
    "license",
  ],
  [
    "entry",
    (data) => {
      data.kind = "placed";
    },
    "site",
  ],
  [
    "manifest",
    (data) => {
      data.site = { lat: 0, lon: 0, heading: 0 };
    },
    "site",
  ],
  [
    "manifest",
    (data) => {
      data.axes[1] = "south";
    },
    "axes",
  ],
  [
    "manifest",
    (data) => {
      data.models.far.min[1] = -10;
    },
    "ground",
  ],
  [
    "manifest",
    (data) => {
      data.models.far.triangles++;
    },
    "triangle",
  ],
  [
    "manifest",
    (data) => {
      data.models.near.sha256 = "0".repeat(64);
    },
    "sha256",
  ],
])("detects incorrect %s values in %s", (file, fn, reason) => {
  const dir = model();
  edit(dir, file, fn);
  expect(() => checkPackage(dir)).toThrow(reason);
});
test("georeferenced submissions must use degrees clockwise from true north", () => {
  const dir = model();
  edit(dir, "entry", (d) => {
    d.kind = "placed";
  });
  edit(dir, "manifest", (d) => {
    d.site = { lat: 1, lon: 2, heading: 359.99 };
  });
  expect(checkPackage(dir).kind).toBe("placed");
  edit(dir, "manifest", (d) => {
    d.site.heading = 360;
  });
  expect(() => checkPackage(dir)).toThrow("heading");
});
test("accepts a different GLB generator with matching file metadata", () => {
  const dir = model();
  const path = join(dir, "far.glb");
  const bytes = readFileSync(path);
  const index = bytes.indexOf("EveryLandmark");
  expect(index).toBeGreaterThan(0);
  bytes.write("OtherExporter", index);
  writeFileSync(path, bytes);
  expect(() => checkPackage(dir)).toThrow("sha256");
  edit(dir, "manifest", (d) => {
    d.models.far.sha256 = createHash("sha256").update(bytes).digest("hex");
  });
  expect(checkPackage(dir).id).toBe("elizabeth-tower");
});

test("the bulk ZIP contains precisely the reviewed package files", { timeout: 30000 }, () => {
  const dir = mkdtempSync(join(temp, "bulk-"));
  const catalog = JSON.parse(readFileSync(join(root, "catalog.json")));
  const entries = catalog.filter((row) => row.rights.access === "download");
  if (!entries.length) {
    expect(existsSync(join(root, "models.zip"))).toBe(false);
    return;
  }
  unzip("models.zip", dir);
  expect(readdirSync(dir).sort()).toEqual(entries.map((row) => row.id).sort());
  for (const entry of entries) {
    const folder = join(dir, entry.id);
    const accepted = join("models", entry.id);
    const files = readdirSync(accepted).sort();
    const contents = [...files];
    contents.push("REUSE.txt");
    const notice = readFileSync(join(folder, "REUSE.txt"), "utf8");
    expect(notice).toContain(entry.rights.credit);
    expect(notice).toContain(entry.rights.reason);
    expect(readdirSync(folder).sort()).toEqual(contents.sort());
    for (const file of files) {
      expect(readFileSync(join(folder, file)).equals(readFileSync(join(accepted, file)))).toBe(
        true,
      );
    }
    const archive = readFileSync(join(root, entry.base, entry.id + ".zip"));
    expect(createHash("sha256").update(archive).digest("hex")).toBe(entry.sha256);
    expect(files.includes("recipe.json")).toBe(entry.hasRecipe);
  }
});

test("standalone preflight checks the same files and declaration without a repository", () => {
  const dir = join(temp, "tower-bridge");
  cpSync("models/tower-bridge", dir, { recursive: true });
  const program = join(temp, "everylandmark/scripts/submission.mjs");
  const preflight = () =>
    execFileSync(process.execPath, ["--no-experimental-fetch", program, dir], {
      cwd: temp,
      stdio: "pipe",
      encoding: "utf8",
    });
  expect(JSON.parse(preflight())).toMatchObject({
    id: "tower-bridge",
    requested: "download",
    decision: "Unreviewed",
    replay: expect.stringContaining("byte for byte"),
  });
  edit(dir, "recipe", (recipe) => recipe.sources.push("Different source"));
  expect(preflight).toThrow("manifest differ");
  edit(dir, "rights", (rights) => (rights.approved = true));
  expect(preflight).toThrow("Unexpected rights field");
  rmSync(join(dir, "rights.json"));
  expect(preflight).toThrow("require rights.json");
});
