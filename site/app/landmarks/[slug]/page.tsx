import { readFileSync } from "node:fs";
import { Header } from "@/header";
import { SiteFooter } from "@/footer";
import { byline, link, place } from "@/filter";
import { modelAsset } from "@/downloads.mjs";
import { describe, StructuredData, siteUrl } from "@/seo";
import type { Landmark } from "@/types";
import Download from "kubai-icons-react/duotone/icons/download";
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
  return describe({
    title: item.name + " 3D model · " + item.city + " · EveryLandmark",
    description:
      "Explore " +
      item.name +
      " in " +
      place(item) +
      ". Explore both levels of detail and check the sources, file license and reuse status.",
    path,
    image: files + "poster.webp",
    alt: item.name + " in 3D",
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
                  {tier === "near" ? "Near" : "Far"} GLB ↓
                </a>
              ) : (
                <span>{tier === "near" ? "Near" : "Far"} GLB</span>
              )}
            </dt>
            <dd>
              {item[tier].triangles.toLocaleString("en-US")} triangles ·{" "}
              {Math.ceil(item[tier].bytes / 1024)} KiB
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
  const zip = item.download?.startsWith("./") ? root + item.download.slice(2) : item.download;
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
          {item.rights.access === "download" ? (
            <a className="btn dark" href={zip} download>
              <Download size={18} />
              Download ZIP
            </a>
          ) : (
            <a className="btn dark" href={"../../rights/#" + item.id}>
              No download · View rights →
            </a>
          )}
          <p>
            <strong>
              {item.rights.access === "hold"
                ? "On hold"
                : item.rights.access === "display"
                  ? "Image only"
                  : "Download approved"}
            </strong>{" "}
            · {item.rights.access === "hold" ? item.rights.note : item.rights.reason}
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
