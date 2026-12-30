import { expect, test } from "vitest";
import { renderDoc } from "#documents";

test("documentation rejects raw HTML, undeclared files and remote images", () => {
  for (const input of [
    "<iframe>",
    "[test](javascript:foo)",
    "[x](.private/list.json)",
    "![map](https://example.org/map.png)",
  ]) {
    expect(() => renderDoc("README.md", input)).toThrow();
  }
  const { html: example } = renderDoc("README.md", "Example `<script>`");
  expect(example).toContain("&lt;script&gt;");
});

test("repository links keep their sections and remain relative to the export", () => {
  const source = "## My model\n\n[Report a problem](../CONTRIBUTING.md#report-a-mistake)";
  const { html, sections } = renderDoc("docs/development.md", source);
  expect(sections).toEqual([{ id: "my-model", text: "My model" }]);
  expect(html).toContain('href="../../docs/contribute/#report-a-mistake"');
  expect(() => renderDoc("README.md", "## Same\n\n## Same")).toThrow();
});
