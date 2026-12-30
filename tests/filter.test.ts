import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { pageWindow, byAccess, cities, byline, filter, link, modelAuthors, place } from "#filter";
const items = JSON.parse(readFileSync("site/public/catalog.json", "utf8"));
test("matches city, landmark and country in any order", () => {
  expect(filter(items, " france   EIFFEL", "")).toHaveLength(1);
  expect(filter(items, "páris", "New York")).toHaveLength(0);
  expect(filter(items, "", "London").map((i) => i.id)).toEqual(
    expect.arrayContaining(["tower-bridge", "elizabeth-tower", "white-tower"]),
  );
  expect(filter(items, "", "Fictional")).toHaveLength(0);
  expect(filter(items, "no match", "")).toEqual([]);
});
test("finds an existing study by folder or normalized entity key", () => {
  for (const query of ["Q83125", "wikidata:Q83125", "tower-bridge"]) {
    expect(filter(items, query, "").map((r) => r.id)).toEqual(["tower-bridge"]);
  }
});
test("separates sample and local identifiers", () => {
  expect(link(items[0])).toBe("#view/sample/eiffel-tower");
  expect(link({ ...items[0], sample: false }, true)).toBe("#present/model/eiffel-tower");
  expect(place(items[0])).toBe("Paris, France");
});

test("group work by public author, excluding collective seed credits without changing them", () => {
  const seed = "EveryLandmark contributors";
  const first = { ...items[0], authors: [seed] };
  const edit = { ...items[1], authors: [seed, "Ada", "Sky Studio"] };
  const second = { ...items[2], authors: ["Ada", "Ada"] };
  expect(modelAuthors([first]).size).toBe(0);
  expect([...modelAuthors([first, edit, second])]).toEqual([
    ["Ada", [edit, second]],
    ["Sky Studio", [edit]],
  ]);
  expect(byline(edit)).toBe("EveryLandmark collection, Ada, Sky Studio");
  expect(edit.authors).toEqual([seed, "Ada", "Sky Studio"]);
});

test("city and reuse filters distinguish namesakes, display permission and downloads", () => {
  const demo = (country: string, access: string) => ({
    ...items[0],
    city: "Port",
    country,
    rights: { ...items[0].rights, access },
  });
  const rows = [demo("Portugal", "display"), demo("Canada", "download"), demo("Canada", "hold")];
  const results = filter(rows, "", "Port, Canada");
  expect(cities(rows, "cánada")).toEqual([
    { label: "Port, Canada", city: "Port", country: "Canada", count: 2 },
  ]);
  expect(byAccess(results, "download")).toEqual([rows[1]]);
  expect(byAccess(results, "display")).toEqual([]);
  expect(byAccess(rows, "all")).toHaveLength(3);
  expect(byAccess(rows, "hold")).toEqual([rows[2]]);
});

test("page ranges cover every filtered model once and can expand into one view", () => {
  const list = Array.from({ length: 43 }, (_, index) => index);
  const result = [1, 2, 3].flatMap((n) => {
    const page = pageWindow(list.length, n);
    return list.slice(page.start, page.end);
  });
  expect(result).toEqual(list);
  expect(pageWindow(43, 2, true)).toMatchObject({ start: 0, end: 43 });
  expect(pageWindow(3, 8)).toMatchObject({ current: 1, start: 0, end: 3 });
  expect(pageWindow(0, 1)).toMatchObject({ start: 0, end: 0 });
});
