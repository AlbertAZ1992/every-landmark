import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "#compiler";

const [id, slot, color, output] = process.argv.slice(2);
assert(output, "Usage: node examples/recolor.mjs <id> <slot> <#rrggbb> <new-folder>");
assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id), "Choose a model ID");
assert(/^#[\da-f]{6}$/i.test(color), "Use a six-digit hex color");
const recipe = JSON.parse(readFileSync(join("models", id, "recipe.json"), "utf8"));
const palette = recipe.colors;
assert(Object.hasOwn(palette, slot), "Choose a slot from " + Object.keys(palette).join(", "));
palette[slot] = color;
recipe.estimates.push("Color study. The " + slot + " material uses " + color + ".");
const { models } = build(recipe, output);
console.log("Open", join(output, "front.png"));
console.log("Triangles:", models.near.triangles, "near and", models.far.triangles, "far");
