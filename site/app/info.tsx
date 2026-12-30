import { modelAsset } from "@/downloads.mjs";
import type { Specimen } from "@/types";
import { useState } from "react";
import Download from "kubai-icons-react/duotone/icons/download";
import { CodeBar } from "@/code-bar";

function Snippet({ text, language }: { text: string; language: "json" | "sh" }) {
  return (
    <div className="snippet">
      <CodeBar language={language} text={text} />
      <pre>{text}</pre>
    </div>
  );
}

const fields = {
  entry: [
    ["schema", "Format", "everylandmark-package/0.1"],
    ["id", "String", "Keep this ID across revisions. Use lowercase letters, digits and hyphens."],
    ["revision", "Integer", "Start at 1. Increase for changes to geometry, placement or credits."],
    ["kind", "Enum", "study or placed for real sites. The format also supports fictional work."],
    ["authors", "String[]", "Credit at least one creator. Preserve earlier contributors."],
    ["keys", "String[] · optional", "Verified Wikidata or OSM identifiers help catch duplicates."],
    ["city · country", "Strings", "Search labels for the library, independent of placement."],
    ["view", "Pair · optional", "Initial camera yaw and elevation in radians."],
    ["license", "String", "Use one SPDX identifier and include the full text in LICENSE."],
  ],
  manifest: [
    ["schema", "Format", "everylandmark/1"],
    ["name · signature", "Strings", "Display name and the distinctive silhouette."],
    ["height · units", "Number · m", "Measure from the insertion plane to the highest point."],
    ["axes", "Array", "+X east, +Y up, +Z south. Keep the same origin in both files."],
    [
      "site",
      "Object | null",
      "Only placed models use WGS84 lat, lon and clockwise heading from north.",
    ],
    ["sources · estimates", "String[]", "Cite at least one source and label inferred dimensions."],
    ["models.near · far", "Objects", "Each level needs bytes, sha256, triangles, min and max."],
  ],
};

function FieldList({ file }: { file: keyof typeof fields }) {
  return (
    <div className="fields">
      {fields[file].map(([key, type, description]) => (
        <div key={key}>
          <code>{key}</code>
          <small>{type}</small>
          <p>{description}</p>
        </div>
      ))}
      <a className="textLink" href={"./" + file + ".schema.json"} download>
        <Download trigger="parent" size={16} /> {file}.schema.json
      </a>
    </div>
  );
}

export function Format({ files, selected }: { files: Specimen[]; selected: string }) {
  const [file, pick] = useState<keyof typeof fields>("entry");
  const current = files.find((f) => f.entry.id === selected) ?? files[0]!;
  const { entry, manifest } = current;
  const folder = "./examples/" + entry.id + "/";
  return (
    <section id="format" className="info format">
      <h1>
        Model schema <span>Draft 0.1</span>
      </h1>
      <p>
        Five files describe one model. Community submissions also need a rights.json declaration.
      </p>
      <div className="specimen">
        <img alt="" width={112} height={112} src={folder + "poster.webp"} />
        <div>
          <select
            aria-label="Example landmark"
            value={entry.id}
            onChange={(e) => {
              location.hash = "format/" + e.target.value;
            }}
          >
            {files.map((x) => (
              <option key={x.entry.id} value={x.entry.id}>
                {x.manifest.name}
              </option>
            ))}
          </select>
          <p>
            {entry.kind === "placed" ? "Placed" : "Study"} · Revision {entry.revision} ·{" "}
            <a href={folder + "license.txt"}>{entry.license}</a>
          </p>
        </div>
        {current.rights.access === "download" ? (
          <a className="btn dark" href={modelAsset(entry.id, "zip")} download>
            <Download trigger="parent" size={16} /> Example package
          </a>
        ) : (
          <a className="btn dark" href={"./rights/#" + entry.id}>
            View rights →
          </a>
        )}
      </div>
      <div className="fileTabs">
        {(["entry", "manifest"] as const).map((x) => (
          <button key={x} aria-pressed={x === file} onClick={() => pick(x)}>
            {x}.json
          </button>
        ))}
      </div>
      <div className="split schema">
        <FieldList file={file} />
        <Snippet key={file} text={JSON.stringify(current[file], null, 2)} language="json" />
      </div>
      <h2>Geometry and rights</h2>
      <div className="files">
        {current.rights.access === "download" &&
          (["near", "far"] as const).map((x) => {
            const data = manifest.models[x];
            return (
              <a key={x} href={modelAsset(entry.id, x + ".glb")} download>
                <code>{x}.glb</code>
                <span>{data.triangles.toLocaleString("en-US")} triangles</span>
                <span>{data.bytes.toLocaleString("en-US")} bytes</span>
                <Download trigger="parent" size={16} />
              </a>
            );
          })}
        <a href={folder + "license.txt"}>
          <code>LICENSE</code>
          <span>Required</span>
          <span>{entry.license} terms</span>↗
        </a>
        {current.hasRecipe && current.rights.access === "download" && (
          <a href={modelAsset(entry.id, "recipe.json")} download>
            <code>recipe.json</code>
            <span>Optional</span>
            <span>Editable source</span>
            <Download trigger="parent" size={16} />
          </a>
        )}
      </div>
      <h2>Check the package</h2>
      <p>Extract the Skill and the model side by side. Run this from their parent folder.</p>
      <Snippet text={"node everylandmark/scripts/check.mjs " + entry.id} language="sh" />
      <p>Check the silhouette, placement, evidence and permission to share separately.</p>
      <a href="./docs/package/" className="textLink">
        Full specification →
      </a>
    </section>
  );
}
