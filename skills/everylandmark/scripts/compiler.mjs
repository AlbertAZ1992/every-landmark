import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { makeScene } from "#geometry";
import { encode } from "#binary";
import { preview } from "#preview";

function check(recipe) {
  const { name, height, colors, signature, sources, estimates } = recipe;
  for (const text of [name, signature])
    assert(typeof text === "string" && text.trim(), "Name and signature required");
  assert(Number.isFinite(height) && height > 0 && height <= 10000, "Invalid height");
  evidence(sources, estimates);
  palette(colors);
}
function evidence(sources, estimates) {
  for (const list of [sources, estimates]) {
    assert(
      Array.isArray(list) && list.every((s) => typeof s === "string" && s.trim()),
      "Invalid evidence",
    );
  }
  assert(sources.length > 0, "Document the source or identify a fictional design");
}
function palette(colors) {
  for (const [slot, hex] of Object.entries(colors)) {
    assert(/^[a-zA-Z][\w.-]{0,50}$/.test(slot), "Invalid slot name");
    assert(typeof hex === "string" && /^#[a-f0-9]{6}$/i.test(hex), "Expected #RRGGBB");
  }
}

function location(site) {
  if (site === undefined) return null;
  const { lat, lon, heading } = site;
  assert(Number.isFinite(lat) && Math.abs(lat) <= 90, "Invalid latitude");
  assert(Number.isFinite(lon) && Math.abs(lon) <= 180, "Invalid longitude");
  assert(Number.isFinite(heading) && heading >= 0 && heading < 360, "Invalid heading");
  return { lat, lon, heading };
}

export function compile(recipe) {
  check(recipe);
  const { name, height, sources, signature, estimates } = recipe;
  const near = makeScene(recipe, false),
    far = makeScene(recipe, true);
  assert(far.faces.length < near.faces.length, "Far must simplify geometry");
  for (const edge of ["min", "max"])
    for (const axis of [0, 2]) {
      const span = near.max[axis] - near.min[axis];
      const error = Math.abs(far[edge][axis] - near[edge][axis]);
      assert(error <= span * 0.05 + 0.01, "Far footprint drift exceeds 5%");
    }
  const report = {
    schema: "everylandmark/1",
    name,
    height,
    signature,
    sources,
    estimates,
    site: location(recipe.site),
    axes: ["east", "up", "south"],
    units: "m",
    models: {},
  };
  const files = new Map();
  for (const [key, scene] of Object.entries({ near, far })) {
    const bytes = encode(scene, name);
    files.set(key + ".glb", bytes);
    report.models[key] = {
      triangles: scene.faces.length,
      bytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      min: scene.min,
      max: scene.max,
    };
  }
  return { files, report, near, far };
}

export function build(recipe, folder) {
  const { files, report, near, far } = compile(recipe);
  files.set("front.png", preview(near, far, 0.55));
  files.set("back.png", preview(near, far, 3.98));
  files.set("recipe.json", JSON.stringify(recipe, null, near.indexed ? undefined : 2) + "\n");
  files.set("manifest.json", JSON.stringify(report, null, 2) + "\n");
  mkdirSync(folder);
  for (const [file, data] of files) writeFileSync(join(folder, file), data, { flag: "wx" });
  return report;
}
