import assert from "node:assert/strict";
import { coordinates } from "#ranking";
import { types } from "#types";

export const pageSize = 400;
const maxPages = 3;

export function point(wkt) {
  const match = /^Point\(([-+\d.eE]+)\s+([-+\d.eE]+)\)$/.exec(wkt);
  assert(match, "Unrecognized coordinate");
  const location = { lon: Number(match[1]), lat: Number(match[2]) };
  coordinates(location);
  return location;
}

function landmarks({ lat, lon }, { km, language }, offset) {
  const local =
    language === "en"
      ? ""
      : `OPTIONAL { ?id rdfs:label ?native FILTER(lang(?native)="${language}") }`;
  const label = local ? "?native " : "";
  return `SELECT ?id ?p ?n ?kind ?caption ${label}?height WHERE {
    SERVICE wikibase:around {
      ?id wdt:P625 ?p .
      bd:serviceParam wikibase:center "Point(${lon} ${lat})"^^geo:wktLiteral .
      bd:serviceParam wikibase:radius "${km}" .
    }
    ?id wikibase:sitelinks ?n ; wdt:P31 ?kind .
    FILTER (?kind IN (${types.map((id) => "wd:" + id).join(",")}))
    FILTER NOT EXISTS { ?id wdt:P576 ?closed }
    OPTIONAL { ?id rdfs:label ?caption FILTER(lang(?caption)="en") }
    ${local}
    OPTIONAL { ?id p:P2048 ?s . ?s a wikibase:BestRank ; psn:P2048 ?heightNode .
      ?heightNode wikibase:quantityAmount ?height ; wikibase:quantityUnit wd:Q11573 . }
  } ORDER BY DESC(?n) ?id ?p ?kind ?height LIMIT ${pageSize} OFFSET ${offset}`;
}

function merge(item, row) {
  const height = Number(row.height?.value);
  if (height > 0 && !item.heights.includes(height)) item.heights.push(height);
  if (!item.kinds.includes(row.kind.value)) item.kinds.push(row.kind.value);
  if (!item.positions.includes(row.p.value)) item.positions.push(row.p.value);
  const local = row.native?.value;
  if (local && local !== item.name && !item.aliases.includes(local)) item.aliases.push(local);
}

export function collect(rows) {
  const items = new Map();
  for (const row of rows) {
    const key = row.id.value.split("/").pop();
    const item = items.get(key) ?? {
      ...point(row.p.value),
      name: row.caption?.value ?? row.native?.value ?? key,
      keys: ["wikidata:" + key],
      links: Number(row.n.value),
      source: row.id.value,
      kinds: [],
      heights: [],
      positions: [],
      aliases: [],
    };
    merge(item, row);
    items.set(key, item);
  }
  return [...items.values()].map((item) => ({
    ...item,
    ...(item.heights.length === 1 ? { height: item.heights[0] } : {}),
  }));
}

export async function discover(query, city, settings) {
  const rows = [];
  for (let page = 0; page < maxPages; page++) {
    let batch;
    try {
      batch = await query(landmarks(city, settings, page * pageSize));
    } catch (error) {
      if (!page) throw error;
      const message = error instanceof Error ? error.message : "Lookup failed";
      return { rows, possiblyTruncated: true, warning: message };
    }
    rows.push(...batch);
    if (batch.length < pageSize) return { rows, possiblyTruncated: false };
  }
  return { rows, possiblyTruncated: true, warning: "Discovery page limit reached" };
}
