import { userAgent } from "#wikimedia";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { collect, discover, point } from "#discovery";
import { coordinates, survey } from "#ranking";

const [title, folder, ...rest] = process.argv.slice(2);
assert(title?.trim() && folder, "Usage: node city.mjs City new-directory [latitude longitude]");
assert(!existsSync(folder), "Choose a new directory");
const pinned = rest.length > 0 && !rest[0].startsWith("--");
const [lat, lon] = pinned ? rest.splice(0, 2) : [];
const { values } = parseArgs({
  args: rest,
  options: {
    language: { type: "string", default: "en" },
    "radius-km": { type: "string", default: "12" },
    limit: { type: "string", default: "20" },
    inventory: { type: "string" },
  },
});
const language = values.language.toLowerCase();
const km = Number(values["radius-km"]);
const limit = Number(values.limit);
assert(/^[a-z]{2,3}(-[a-z]+)*$/.test(language), "Invalid article language");
assert(km >= 1 && km <= 40, "Choose a radius from 1 to 40 km");
assert(Number.isInteger(limit) && limit >= 1 && limit <= 100, "Choose 1 to 100 review rows");
const inventory = values.inventory ? JSON.parse(readFileSync(values.inventory, "utf8")) : undefined;
assert(inventory === undefined || Array.isArray(inventory), "Supply an inventory array");
const agent = userAgent();
const requests = [];
async function query(text) {
  const url = new URL("https://query.wikidata.org/sparql");
  url.searchParams.set("format", "json");
  url.searchParams.set("query", text);
  const response = await fetch(url, {
    headers: {
      "User-Agent": agent,
      Accept: "application/sparql-results+json",
    },
    redirect: "error",
    signal: AbortSignal.timeout(35000),
  });
  const wait = response.headers.get("retry-after");
  if (!response.ok)
    throw Error("Discovery HTTP " + response.status + (wait ? " Retry-After " + wait : ""));
  const bytes = await response.arrayBuffer();
  requests.push({ url: url.href, decodedBytes: bytes.byteLength, time: new Date().toISOString() });
  const data = JSON.parse(new TextDecoder().decode(bytes));
  assert(Array.isArray(data.results?.bindings), "Unexpected discovery response");
  return data.results.bindings;
}
async function locate() {
  if (lat !== undefined) {
    assert(lat.trim() && lon?.trim(), "Supply both latitude and longitude");
    const pin = { name: title, lat: Number(lat), lon: Number(lon) };
    coordinates(pin);
    return pin;
  }
  const article = title.trim().normalize("NFC").replaceAll(" ", "_");
  assert(!/[\p{Cc}\s<>"{}|^\x60\\?#%]/u.test(article), "Use a plain article title");
  const rows = await query(`SELECT DISTINCT ?city ?origin ?label WHERE {
    <https://${language}.wikipedia.org/wiki/${article}> schema:about ?city.
    ?city wdt:P625 ?origin ; wdt:P17 ?country ; rdfs:label ?label .
    FILTER(lang(?label)="${language}")
    FILTER NOT EXISTS { ?city wdt:P31 wd:Q4167410 }
  } ORDER BY ?origin LIMIT 8`);
  const keys = new Set(rows.map((r) => r.city.value));
  assert(keys.size === 1, "Use the exact city article title or provide a verified center");
  const first = rows[0];
  const centers = [...new Set(rows.map((r) => r.origin.value))].map(point);
  assert(centers.length === 1, "Multiple centers. Supply verified latitude and longitude");
  return {
    name: first.label.value,
    source: first.city.value,
    ...centers[0],
  };
}
const city = await locate();
const { rows, ...coverage } = await discover(query, city, { language, km });
const candidates = collect(rows);
assert(candidates.length, "No matching records here. Check the center or supply local research");
const data = {
  city,
  candidates,
  requests,
  radius: km * 1000,
  limit,
  language,
  rowCount: rows.length,
  ...coverage,
};
if (inventory !== undefined) Object.assign(data, { existing: inventory });
const review = survey(data);
mkdirSync(folder);
function save(name, value) {
  writeFileSync(join(folder, name + ".json"), JSON.stringify(value, null, 2) + "\n", {
    flag: "wx",
  });
}
save("city", data);
save("review", review);
const inspect = review.decisions.filter((r) => r.decision === "inspect");
console.log(
  JSON.stringify({
    city,
    count: candidates.length,
    ...coverage,
    inspect: inspect.map((r) => r.name),
  }),
);
