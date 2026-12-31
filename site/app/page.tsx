import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Landmark } from "@/types";
import { SiteFooter } from "@/footer";
import Library from "@/library";
import { describe, project, siteUrl, StructuredData } from "@/seo";

export const metadata = describe({
  title: "EveryLandmark · AI skill and low-poly 3D landmark library",
  description:
    "Discover landmarks by city with an open-source AI skill. Browse 3D models, download " +
    "detailed and lightweight GLBs, and check sources and reuse rights.",
  path: "",
});

export default function Page() {
  const read = (name: string) =>
    JSON.parse(readFileSync(resolve(process.cwd(), "public", name + ".json"), "utf8"));
  const examples: Landmark[] = read("catalog");
  const files = examples.map(({ id, hasRecipe, rights }) => ({
    rights,
    hasRecipe: hasRecipe ?? false,
    entry: read("examples/" + id + "/entry"),
    manifest: read("examples/" + id + "/manifest"),
  }));
  const online = process.env["SITE_ISSUES"] === "1";
  return (
    <>
      <StructuredData data={project} />
      <StructuredData
        data={{
          "@type": "ItemList",
          name: "EveryLandmark 3D library",
          numberOfItems: examples.length,
          itemListElement: examples.map(({ id, name }, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name,
            url: siteUrl + "landmarks/" + id + "/",
          })),
        }}
      />
      <Library online={online} gallery={examples} files={files} />
      <SiteFooter root="./" online={online} />
    </>
  );
}
