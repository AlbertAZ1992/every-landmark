import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Landmark } from "@/types";
import { SiteFooter } from "@/footer";
import Library from "@/library";
import { describe, project, StructuredData } from "@/seo";

export const metadata = describe({
  title: "EveryLandmark · AI skill and low-poly 3D landmark library",
  description:
    "Find landmarks by city, build 3D models with an AI agent and check the sources and reuse rights for each revision.",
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
      <Library online={online} gallery={examples} files={files} />
      <SiteFooter root="./" online={online} />
    </>
  );
}
