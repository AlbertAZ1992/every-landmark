import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { survey } from "#ranking";

const { positionals, values } = parseArgs({
  options: { inventory: { type: "string" } },
  allowPositionals: true,
});
assert(positionals.length === 1, "Usage: node survey.mjs city.json [--inventory catalog.json]");
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const data = read(positionals[0]);
if (values.inventory !== undefined) {
  const extra = read(values.inventory);
  assert(Array.isArray(extra), "Supply an inventory array");
  const previous = data.existing ?? [];
  assert(Array.isArray(previous), "Invalid existing inventory");
  data.existing = [...previous, ...extra];
}
console.log(JSON.stringify(survey(data), null, 2));
