import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "#compiler";

const [input, folder] = process.argv.slice(2);
assert(input && folder, "Usage: node build.mjs recipe.json new-directory");
const recipe = JSON.parse(readFileSync(input, "utf8"));
console.log(JSON.stringify(build(recipe, folder)));
