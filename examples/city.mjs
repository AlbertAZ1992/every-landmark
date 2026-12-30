import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const query = process.argv.slice(2).join(" ").trim();
const matches = [];
for (const id of readdirSync("models").sort()) {
  const folder = join("models", id);
  const entry = read(join(folder, "entry.json"));
  if (entry.city.localeCompare(query, "en", { sensitivity: "base" }) !== 0) continue;
  const { name, models } = read(join(folder, "manifest.json"));
  matches.push({
    name,
    id,
    revision: entry.revision,
    authors: entry.authors,
    license: entry.license,
    near: { file: folder + "/near.glb", bytes: models.near.bytes },
    far: { file: folder + "/far.glb", bytes: models.far.bytes },
  });
}
if (!query) {
  console.error("Usage: node examples/city.mjs <city name>");
  process.exitCode = 1;
} else {
  console.log(JSON.stringify(matches, null, 2));
}
