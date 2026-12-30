import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { researchSubject, assess, declaration, publication, signals } from "#rights";
import { facts } from "#lookup";

const record = {
  id: "arch",
  name: "Arch",
  keys: ["wikidata:Q1"],
  digest: "abc",
  revision: 1,
  declaration: {
    origin: "Self modeled",
    reuse: "None",
    subject: "Original records",
    sources: ["https://example.org/history"],
    requested: "display",
  },
};
const evidence = {
  arch: {
    digest: "abc",
    qid: "Q1",
    checked: "2026-01-01",
    route: "display",
    source: "https://example.org/history",
    note: "Historic profile",
  },
};
const fixture = assess(record, { evidence, decisions: {} });
const approval = {
  fingerprint: fixture.fingerprint,
  use: "display",
  reviewer: "Editor",
  reviewed: "2026-01-01",
  expires: "2027-01-01",
  subject: true,
  geometry: true,
  references: true,
  poster: true,
  posterHash: "0".repeat(64),
  credit: "A Studio",
  basis: "Written display permission",
  source: "https://example.org/terms",
};
const check = (grant) => publication(fixture, grant, "2026-07-01");

describe("permission boundaries", () => {
  test("a claim is never its own approval", () => {
    expect(declaration(record.declaration)).toEqual(record.declaration);
    expect(fixture.access).toBe("hold");
    expect(() => declaration({ ...record.declaration, approved: true })).toThrow();
    for (const url of ["file:///secret", "http://invalid.test", "https://example.org/?token=x"])
      expect(() => declaration({ ...record.declaration, sources: [url] })).toThrow();
  });
  test("fresh, scoped approval requires unchanged evidence and content", () => {
    expect(check(approval).access).toBe("display");
    expect(check({ ...approval, expires: "2026-07-01" }).access).toBe("hold");
    expect(check({ ...approval, reviewed: "2026-07-02" }).access).toBe("hold");
    expect(check({ ...approval, fingerprint: "changed" }).access).toBe("hold");
    const edited = assess(
      { ...record, digest: "new" },
      { evidence, decisions: { arch: approval } },
    );
    expect(edited.access).toBe("hold");
    expect(edited.evidence).toBeNull();
    expect(() => check({ ...approval, subject: false })).toThrow();
    expect(() => check({ ...approval, use: "download" })).toThrow();
    const full = { ...approval, use: "download", redistribution: true, editable: true };
    expect(check(full).access).toBe("hold");
    const download = { ...fixture, requested: "download", route: "download" };
    expect(publication(download, full, "2026-05-01").access).toBe("download");
    for (const route of ["research", "display"]) {
      expect(publication({ ...download, route }, full, "2026-05-01").access).toBe("hold");
    }
    expect(publication({ ...fixture, route: "replace" }, approval, "2026-05-01").access).toBe(
      "hold",
    );
  });
  test("lookups retain uncertainty and never infer a legal term", () => {
    const year = (time, precision = 9) => ({
      mainsnak: { datavalue: { value: { time, precision } } },
    });
    const data = facts({
      claims: { P571: [year("-0500-00"), year("+1986-00"), year("+1986-00"), year("+1700-00", 7)] },
    });
    expect(data.inception).toEqual([1986]);
    expect(signals(data)).toContain("Verify the designer or historical origin.");
    expect(signals({ ...data, architects: [{ human: false }] }).join()).toContain("unexpected");
  });
  test("seed assessments stay distinct from publishable decisions", () => {
    const cases = JSON.parse(readFileSync("rights/evidence.json"));
    for (const route of ["research", "display", "replace", "download"]) {
      const arch = { ...evidence.arch, route };
      const report = assess(record, { evidence: { arch }, decisions: {} });
      expect(report.route).toBe(route);
      expect(report.access).toBe("hold");
    }
    expect(cases["tower-bridge"].route).toBe("download");
  });
});

test("every review links back to the model and its evidence", () => {
  const html = readFileSync("site/out/rights/index.html", "utf8");
  const items = JSON.parse(readFileSync("site/out/catalog.json"));
  expect(html).toContain("What can I share?");
  for (const item of items) {
    expect(html).toContain('id="' + item.id + '"');
    expect(html).toContain('href="../landmarks/' + item.id + '/"');
    expect(html).toContain('data-access="' + item.rights.access + '"');
    const detail = readFileSync("site/out/landmarks/" + item.id + "/index.html", "utf8");
    if (item.rights.access !== "download") {
      expect(detail).toContain('href="../../rights/#' + item.id + '"');
      expect(detail).not.toContain("Download ZIP");
    }
  }
});

test("the reviewer looks up only a subject ID and keeps ambiguous results on hold", async () => {
  const untrusted = { ...fixture, sources: ["https://example.org/source"] };
  const leads = await researchSubject(untrusted, async (ids) => {
    expect(ids).toEqual(["Q1"]);
    return { Q1: { name: "A different title", opened: [1880], inception: [], architects: [] } };
  });
  expect(leads.join()).toContain("Name differs");
  expect(untrusted.access).toBe("hold");
  const offline = await researchSubject(untrusted, async () => {
    throw Error("Offline");
  });
  expect(offline.join()).toContain("Lookup unavailable");
});
test("the handbook sends readers to a checked model page instead of a raw mesh", () => {
  const body = readFileSync("site/out/docs/overview/index.html", "utf8");
  for (const id of ["eiffel-tower", "hall-of-prayer", "tower-bridge"]) {
    expect(body).toContain(`href="../../landmarks/${id}/"`);
  }
  expect(body).not.toMatch(/href="[^"]+\.glb"/);
});
