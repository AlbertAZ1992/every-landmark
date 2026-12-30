import assert from "node:assert/strict";
import { existsSync, realpathSync } from "node:fs";
import { userAgent } from "#wikimedia";

const values = (entity, property) =>
  (entity.claims?.[property] ?? [])
    .filter((statement) => statement.rank !== "deprecated")
    .map((statement) => statement.mainsnak.datavalue?.value)
    .filter(Boolean);

export function facts(entity) {
  const ids = (property) =>
    values(entity, property)
      .map((item) => item.id)
      .filter(Boolean);
  const dates = (property) => [
    ...new Set(
      values(entity, property)
        .filter((value) => value.precision >= 9 && value.time.startsWith("+"))
        .map((value) => Number(value.time.split("-")[0]))
        .filter(Number.isSafeInteger),
    ),
  ];
  return {
    name: entity.labels?.en?.value ?? null,
    inception: dates("P571"),
    opened: dates("P1619"),
    countries: ids("P17"),
    architects: [...new Set([...ids("P84"), ...ids("P170")])],
    websites: values(entity, "P856").filter((url) => url.startsWith("https://")),
  };
}

async function batch(ids) {
  const url = new URL("https://www.wikidata.org/w/api.php");
  url.search = new URLSearchParams({
    action: "wbgetentities",
    format: "json",
    props: "labels|claims",
    languages: "en",
    ids: ids.join("|"),
  });
  const response = await fetch(url, {
    headers: { "User-Agent": userAgent() },
    signal: AbortSignal.timeout(30000),
    redirect: "error",
  });
  assert(response.ok, "Wikidata returned " + response.status);
  const { entities } = await response.json();
  assert(entities, "Missing Wikidata response");
  return entities;
}

async function collect(ids) {
  const result = {};
  for (let i = 0; i < ids.length; i += 20) {
    const group = ids.slice(i, i + 20);
    const entities = await batch(group);
    for (const id of group) result[id] = entities[id] ?? {};
  }
  return result;
}

export async function lookup(ids) {
  assert(ids.length && ids.every((id) => /^Q[1-9]\d*$/.test(id)), "Supply Wikidata Q IDs");
  const subjects = await collect([...new Set(ids)]);
  const records = Object.fromEntries(Object.entries(subjects).map(([id, e]) => [id, facts(e)]));
  const people = await collect([...new Set(Object.values(records).flatMap((r) => r.architects))]);
  for (const entry of Object.values(records)) {
    entry.architects = entry.architects.map((id) => ({
      id,
      name: people[id].labels?.en?.value ?? null,
      human: values(people[id], "P31").some((v) => v.id === "Q5"),
      died: [
        ...new Set(
          values(people[id], "P570")
            .filter((v) => v.precision >= 9 && v.time.startsWith("+"))
            .map((v) => Number(v.time.split("-")[0])),
        ),
      ],
    }));
  }
  return records;
}

const script = process.argv[1];
if (script && existsSync(script) && import.meta.filename === realpathSync(script)) {
  console.log(JSON.stringify(await lookup(process.argv.slice(2)), null, 2));
}
