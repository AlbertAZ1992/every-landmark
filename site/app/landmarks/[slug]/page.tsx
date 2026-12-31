import { readFileSync } from "node:fs";
import { ModelActions } from "@/model-actions";
import { Header } from "@/header";
import { SiteFooter } from "@/footer";
import { byline, link, place } from "@/filter";
import { modelAsset } from "@/downloads.mjs";
import { describe, StructuredData, siteUrl } from "@/seo";
import type { Landmark } from "@/types";
import Cube from "kubai-icons-react/duotone/icons/cube";
import "@/landmarks/landmark.css";

type Context = { params: Promise<{ slug: string }> };
type Notes = { signature: string; estimates: string[]; sources: string[] };
const entries: Landmark[] = JSON.parse(readFileSync("public/catalog.json", "utf8"));
const online = process.env["SITE_ISSUES"] === "1";
const root = "../../";
export const dynamicParams = false;
export const generateStaticParams = () => entries.map(({ id }) => ({ slug: id }));

async function details({ params }: Context) {
  const { slug } = await params;
  const item = entries.find((row) => row.id === slug);
  if (!item) throw Error("Unknown model");
  const files = "examples/" + item.id + "/";
  const notes: Notes = JSON.parse(readFileSync("public/" + files + "manifest.json", "utf8"));
  const path = "landmarks/" + item.id + "/";
  return { item, files, notes, path };
}

export async function generateMetadata(ctx: Context) {
  const { item, files, path } = await details(ctx);
  const nearTris = item.near.triangles.toLocaleString("en-US");
  const farTris = item.far.triangles.toLocaleString("en-US");
  const downloadable = item.rights.access === "download";
  return describe({
    title:
      item.name +
      (downloadable ? " 3D Model (Free Low-Poly GLB)" : " 3D Architectural Study") +
      " · " +
      item.city +
      " · EveryLandmark",
    description: downloadable
      ? `Download the free low-poly 3D model of ${item.name} in ${place(item)} as near (${nearTris} tris) ` +
        `and far (${farTris} tris) GLB files for Three.js, MapLibre and WebGL. ` +
        `${item.license} license with documented sources and rights review.`
      : `Explore the low-poly 3D architectural study of ${item.name} in ${place(item)} ` +
        `(${nearTris} / ${farTris} triangles). Check sources, ${item.license} license and reuse rights.`,
    path,
    image: files + "poster.webp",
    alt: item.name + " low-poly 3D model in " + item.city,
  });
}

function sources(notes: Notes) {
  return notes.sources.map((src, i) => {
    if (!/^https:\/\/[^\s]+$/i.test(src) || !URL.canParse(src)) return <li key={i}>{src}</li>;
    return (
      <li key={i}>
        <a href={src}>
          {new URL(src).host} · Reference {i + 1} ↗
        </a>
      </li>
    );
  });
}

function Meshes({ item }: { item: Landmark }) {
  return (
    <dl>
      {(["near", "far"] as const).map((tier) => {
        const asset = modelAsset(item.id, tier + ".glb", process.env["RELEASE_TAG"] ?? "");
        const href = asset.startsWith("./") ? root + asset.slice(2) : asset;
        return (
          <div key={tier}>
            <dt>
              {item.rights.access === "download" ? (
                <a href={href} download>
                  {tier === "near" ? "Close-up (near.glb)" : "Distant (far.glb)"} ↓
                </a>
              ) : (
                <span>{tier === "near" ? "Close-up (near.glb)" : "Distant (far.glb)"}</span>
              )}
            </dt>
            <dd>
              {item[tier].triangles.toLocaleString("en-US")} triangles ·{" "}
              {(item[tier].bytes / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })} kB
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export default async function Page(ctx: Context) {
  const { item, notes, files, path } = await details(ctx);
  const base = root + files;
  const image = "poster.webp";
  const viewer = root + link(item);
  return (
    <>
      <Header root={root} area="Library" online={online} />
      <StructuredData
        data={{
          "@type": "3DModel",
          name: item.name,
          url: siteUrl + path,
          image: siteUrl + files + image,
          description: notes.signature,
          license: siteUrl + files + "license.txt",
          creditText: item.authors?.join(", "),
          version: String(item.revision),
          encoding:
            item.rights.access !== "download"
              ? undefined
              : ["near", "far"].map((tier) => ({
                  "@type": "MediaObject",
                  name: tier,
                  encodingFormat: "model/gltf-binary",
                  contentUrl: siteUrl + files + tier + ".glb",
                })),
        }}
      />
      <main className="wrap landmarkPage">
        <a className="portrait" href={viewer}>
          <img
            width="600"
            height="600"
            src={base + image}
            alt={item.name + " model in " + item.city}
          />
          <span className="btn secondary">
            <Cube size={19} />
            View in 3D
          </span>
        </a>
        <article>
          <p>
            <a href="../../#library">Library</a> / {place(item)}
          </p>
          <h1>{item.name}</h1>
          <p>{notes.signature}</p>
          <p>
            {item.kind === "placed" ? "Placed model" : "Unplaced study"} · {item.height} m ·
            Revision {item.revision}
          </p>
          <Meshes item={item} />
          <ModelActions item={item} root={root} />
          <p>
            <strong>
              {item.rights.access === "preview"
                ? "Preview only on this site"
                : item.rights.access === "hold"
                  ? "On hold"
                  : item.rights.access === "display"
                    ? "Image only"
                    : "Download approved"}
            </strong>{" "}
            ·{" "}
            {item.rights.access === "preview"
              ? "The source is public on GitHub."
              : item.rights.access === "hold"
                ? item.rights.note
                : item.rights.reason}{" "}
            <a href={"../../rights/#" + item.id}>Rights review →</a>
          </p>
          <p>
            {byline(item)} · <a href={base + "license.txt"}>{item.license} license</a>
          </p>
          <details>
            <summary>Sources and estimates</summary>
            <ul>{sources(notes)}</ul>
            <ul>
              {notes.estimates.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
            <a href={base + "manifest.json"}>View manifest</a>
          </details>
          <a href={"../../docs/correction/?model=" + item.id}>Suggest a correction →</a>
        </article>
      </main>
      <SiteFooter root={root} online={online} />
    </>
  );
}
