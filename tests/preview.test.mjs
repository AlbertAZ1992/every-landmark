import { expect, test, vi } from "vitest";
import { allowed, previewLookup, routes } from "#preview";
import { readFileSync } from "node:fs";
test("reject cross-site reads, arbitrary hosts and mutations", () => {
  const headers = { host: "127.0.0.1:3198" };
  const req = { headers, method: "GET" };
  expect(allowed(req, 3198)).toBe(true);
  expect(allowed({ ...req, method: "POST" }, 3198)).toBe(false);
  expect(allowed(req, 1234)).toBe(false);
  expect(allowed({ headers: { ...headers, origin: "null" }, method: "GET" }, 3198)).toBe(false);
  expect(
    allowed({ headers: { ...headers, "sec-fetch-site": "cross-site" }, method: "GET" }, 3198),
  ).toBe(false);
});
test("the export serves the two approved meshes per catalog entry", () => {
  const paths = Array.from(routes().keys());
  const entries = JSON.parse(readFileSync("site/out/catalog.json", "utf8"));
  const meshes = entries.flatMap(({ base }) =>
    ["near", "far"].map((t) => base.slice(1) + t + ".glb"),
  );
  expect(paths.filter((x) => x.endsWith(".glb")).sort()).toEqual(meshes.sort());
  expect(paths.filter((x) => x.startsWith("/local/"))).toEqual([]);
  expect(paths).not.toContain("/.private/root");
});
test("the preview serves the public packages even when a local index is requested", () => {
  const get = previewLookup("");
  expect(get("/local/library.json")).toBeUndefined();
  expect(get("/.private/library.json")).toBeUndefined();
  expect(get("/.env")).toBeUndefined();
  expect(get("/examples/elizabeth-tower/near.glb")).toMatch(/near.glb$/);
});
test("every served mesh belongs to the tracked model with the same ID", () => {
  const paths = routes();
  for (const item of JSON.parse(readFileSync("site/out/catalog.json"))) {
    for (const tier of ["near", "far"]) {
      const name = tier + ".glb";
      const source = readFileSync("models/" + item.id + "/" + name);
      expect(readFileSync(paths.get(item.base.slice(1) + name)).equals(source)).toBe(true);
    }
  }
});

test("document reloads pick up new asset names without exposing local files", () => {
  const beforeBuild = new Map([["/_next/static/old.css", "old.css"]]);
  const scan = vi.fn(routes).mockReturnValueOnce(beforeBuild);
  const get = previewLookup("/every-landmark", scan);
  const css = [...routes().keys()].find((path) => path.endsWith(".css"));
  expect(css).toBeDefined();
  expect(get("/every-landmark/_next/static/old.css")).toBe("old.css");
  expect(get("/every-landmark/docs/submit/?refresh")).toMatch(/submit\/index.html$/);
  expect(get("/every-landmark" + css)).toBe(routes().get(css));
  expect(get("/every-landmark/_next/static/old.css")).toBeUndefined();
  expect(get("/every-landmark/local/library.json")).toBeUndefined();
  expect(get("/every-landmark/../.private/root")).toBeUndefined();
  expect(get("/docs/submit/")).toBeUndefined();
  expect(scan).toHaveBeenCalledTimes(2);
});
