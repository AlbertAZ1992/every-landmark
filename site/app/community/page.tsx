import { readFileSync } from "node:fs";
import Wand from "kubai-icons-react/duotone/icons/wand";
import CirclePlus from "kubai-icons-react/duotone/icons/circle-plus";
import Cube from "kubai-icons-react/duotone/icons/cube";
import Pencil from "kubai-icons-react/duotone/icons/pencil";
import ClipboardCheck from "kubai-icons-react/duotone/icons/clipboard-check";
import { Header, repository } from "@/header";
import { SiteFooter } from "@/footer";
import { link, modelAuthors } from "@/filter";
import type { Landmark } from "@/types";
import "@/community/community.css";

import { describe } from "@/seo";
export const metadata = describe({
  title: "Contribute a 3D landmark · EveryLandmark",
  description: "Request a landmark, correct a model or submit a GLB. See how a model is reviewed.",
  path: "community/",
});
const online = process.env["SITE_ISSUES"] === "1";
const catalog: Landmark[] = JSON.parse(readFileSync("public/catalog.json", "utf8"));

const authors = modelAuthors(catalog);
const paths = [
  [
    CirclePlus,
    "Request a landmark",
    "Tell us the name, city and one feature a model should capture.",
    "request",
  ],
  [
    Wand,
    "Build with the Skill",
    "Give your AI agent a city or building. It creates a detailed model and a lighter version.",
    "install",
  ],
  [
    Cube,
    "Submit a model",
    "Check the two GLBs, include your rights declaration and submit one folder for review.",
    "submit",
  ],
  [
    Pencil,
    "Report a mistake",
    "Link to the model and show what needs fixing, from a roofline to a missing credit.",
    "correction",
  ],
] as const;

function Opportunities() {
  return (
    <nav className="ways" aria-label="Ways to contribute">
      {paths.map(([Icon, title, detail, slug]) => (
        <a href={"../docs/" + slug + "/"} key={slug}>
          <Icon size={26} trigger="parent" />
          <div>
            <strong>{title}</strong>
            <p>{detail}</p>
          </div>
          <span aria-hidden="true">→</span>
        </a>
      ))}
    </nav>
  );
}

function Activity() {
  return (
    <nav aria-label="Community activity" className="activity">
      {online && (
        <>
          <a href={repository + "/issues?q=is%3Aissue+is%3Aopen+in%3Atitle+Request"}>
            Open requests ↗
          </a>
          <a href={repository + "/pulls"}>Open pull requests ↗</a>
        </>
      )}
      {authors.size > 0 && <a href="#contributors">Model authors ↓</a>}
      {online && <a href={repository + "/graphs/contributors"}>Code contributors on GitHub ↗</a>}
      <a href="../rights/">Model rights →</a>
      <a href="../docs/contribute/">Contribution guide →</a>
    </nav>
  );
}

function EvidenceRequests() {
  const requests = catalog
    .filter(({ rights }) => rights.access === "hold" && rights.route === "research")
    .slice(0, 3);
  if (!requests.length) return null;
  return (
    <section className="requests" aria-labelledby="evidence-title">
      <h2 id="evidence-title">Help verify a landmark</h2>
      <p>
        A local history, a designer’s credit or the right license can resolve an open question.
        Share a public link and what it confirms. Keep restricted files private.
      </p>
      {requests.map((model) => (
        <a key={model.id} href={"../rights/#" + model.id}>
          <img alt="" width="66" height="66" src={"../" + model.base + "poster.webp"} />
          <span>
            <strong>{model.name}</strong>
            <small>{model.city}</small>
          </span>
          <span>{model.rights.note}</span>
          <span aria-hidden="true">↗</span>
        </a>
      ))}
      <a className="textLink" href="../rights/">
        See all reviews →
      </a>
    </section>
  );
}

function Contributors() {
  if (!authors.size) return null;
  return (
    <section id="contributors" className="creditsList">
      <h2>Model authors</h2>
      <p>Select a person or team to see the models they contributed.</p>
      {[...authors].map(([credit, models]) => (
        <details key={credit}>
          <summary>
            {credit}{" "}
            <span>
              {models.length} {models.length === 1 ? "model" : "models"}
            </span>
          </summary>
          <div>
            {models.map((model) => (
              <a key={model.id} href={"../" + link(model)}>
                {model.name}
              </a>
            ))}
          </div>
        </details>
      ))}
    </section>
  );
}

export default function Community() {
  const example = catalog.find((m) => m.id === "tower-bridge") ?? catalog[0]!;
  return (
    <>
      <Header root="../" area="Community" online={online} />
      <main className="wrap community">
        <div className="invitation">
          <h1>Help build the library.</h1>
          <p>
            New landmarks ship in batches after automated checks and rights review. Suggest a
            landmark, contribute a model or help verify a source.
          </p>
          <Activity />
        </div>
        <div className="join">
          <Opportunities />
          <article>
            <a href={"../" + link(example)} aria-label={"Explore " + example.name + " in 3D"}>
              <img
                alt={example.name}
                src={"../" + example.base + "poster.webp"}
                width="260"
                height="148"
              />
            </a>
            <h2>How review works</h2>
            <p>
              Follow Tower Bridge from two 3D files to a review. See what the checks can prove and
              what a maintainer still needs to verify.
            </p>
            <a className="btn" href="../review.html">
              <ClipboardCheck size={18} trigger="parent" />
              View a sample review
            </a>
          </article>
        </div>
        <div className="nextSteps">
          <p>
            Only reviewed uses and credits enter the next{" "}
            <a className="textLink" href="../#library">
              library release
            </a>
            .
          </p>
          <a className="textLink" href="../docs/maintain/">
            Maintainer guide →
          </a>
        </div>
        <EvidenceRequests />
        <Contributors />
        <p className="communityNote">
          {!online &&
            "Local preview. You can prepare a submission here. Public submissions are closed. "}
          <a className="textLink" href="../docs/conduct/">
            Community guidelines
          </a>
          {" · "}
          <a className="textLink" href="../docs/rights/#report-a-concern">
            Report a rights concern
          </a>
        </p>
      </main>
      <SiteFooter root="../" online={online} />
    </>
  );
}
