import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { poster } from "#poster";

export function verify(bytes, info) {
  assert.equal(bytes.length, info.bytes);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), info.sha256);
  assert.equal(bytes.toString("ascii", 0, 4), "glTF");
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
  assert.equal(gltf.asset.version, "2.0");
  assert.equal(gltf.buffers.length, 1);
  assert(!gltf.buffers[0].uri && !gltf.images?.length && !gltf.extensionsUsed?.length);
  const { sha256, triangles } = info;
  return { sha256, triangles, bytes: bytes.length };
}

export async function makeEntry(row, source, dest) {
  const [id, name, city, country, yaw = 0.5, pitch = 0.27] = row;
  assert(/^[a-z0-9-]+$/.test(id));
  const read = (file) => readFileSync(join(source, id, file));
  const { models, height, schema } = JSON.parse(read("manifest.json"));
  assert.equal(schema, "everylandmark/1");
  const glb = read("near.glb");
  const near = verify(glb, models.near);
  const far = verify(read("far.glb"), models.far);
  mkdirSync(join(dest, id), { recursive: true });
  const image = await poster(glb, yaw, pitch);
  writeFileSync(join(dest, id, "poster.webp"), image);
  const base = "./examples/" + id + "/";
  return { id, name, city, country, height, yaw, pitch, near, far, base, sample: true };
}
