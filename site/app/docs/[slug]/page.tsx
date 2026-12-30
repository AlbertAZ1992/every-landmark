import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SiteFooter } from "@/footer";
import { Header, repository } from "@/header";
import type { Landmark } from "@/types";
import { CopyButtons } from "@/docs/copy";
import { PullRequest } from "@/docs/pull";
import { describe } from "@/seo";
import { Outline } from "@/docs/outline";
import BookOpen from "kubai-icons-react/duotone/icons/book-open";
import CircleChevronDown from "kubai-icons-react/duotone/icons/circle-chevron-down";
import ClipboardCheck from "kubai-icons-react/duotone/icons/clipboard-check";
import CircleChevronRight from "kubai-icons-react/duotone/icons/circle-chevron-right";
import Cube from "kubai-icons-react/duotone/icons/cube";
import FileCode from "kubai-icons-react/duotone/icons/file-code";
import Download from "kubai-icons-react/duotone/icons/download";
import FileText from "kubai-icons-react/duotone/icons/file-text";
import GitPullRequest from "kubai-icons-react/duotone/icons/git-pull-request";
import Home from "kubai-icons-react/duotone/icons/home";
import Image from "kubai-icons-react/duotone/icons/image";
import Layers from "kubai-icons-react/duotone/icons/layers";
import MapPin from "kubai-icons-react/duotone/icons/map-pin";
import MapPinPlus from "kubai-icons-react/duotone/icons/map-pin-plus";
import Menu from "kubai-icons-react/duotone/icons/menu";
import Pencil from "kubai-icons-react/duotone/icons/pencil";
import Upload from "kubai-icons-react/duotone/icons/upload";
import Users from "kubai-icons-react/duotone/icons/users";
import Wrench from "kubai-icons-react/duotone/icons/wrench";
import Zap from "kubai-icons-react/duotone/icons/zap";
import "@/docs/reading.css";

type Doc = {
  slug: string;
  label: string;
  raw: string;
  group: string;
  html: string;
  sections: { id: string; text: string }[];
};
type Context = { params: Promise<{ slug: string }> };
const pages: Doc[] = JSON.parse(
  readFileSync(resolve(process.cwd(), "../.work/handbook.json"), "utf8"),
);
const entries: (Landmark & { revision: number })[] = JSON.parse(
  readFileSync("public/catalog.json", "utf8"),
);
const subjects = entries.map(({ id, name, city, revision }) => ({ id, name, city, revision }));
const groups = [...new Set(pages.map((p) => p.group))];
const online = process.env["SITE_ISSUES"] === "1";

export function generateStaticParams() {
  return pages.map(({ slug }) => ({ slug }));
}

async function currentPage({ params }: Context) {
  const { slug } = await params;
  const doc = pages.find((p) => p.slug === slug);
  if (!doc) throw Error("Unknown guide");
  return doc;
}

export async function generateMetadata(ctx: Context) {
  const doc = await currentPage(ctx);
  const summary: Record<string, string> = {
    overview:
      "Discover landmarks by city and turn an architectural reference into a pair of low-poly GLB files.",
    install:
      "Install the EveryLandmark skill for Codex, Claude Code or Cursor with one command, or install it from a local folder.",
    guide: "Create your first 3D landmark with an AI agent and try the offline lighthouse demo.",
    examples: "Look up models by city and recolor Eiffel Tower with two working Node.js examples.",
    inside:
      "See how a simple frame becomes the Eiffel Tower, from the outer beams to the inner lattice.",
    city: "Find and rank city landmarks, compare silhouettes and avoid building duplicate models.",
    photos:
      "Collect reference views and compare architectural dimensions before you model a building.",
    construction:
      "Write an editable low-poly building recipe and generate close and distant meshes.",
    package:
      "Read model identities, material slots, placement, checksums and credits in a landmark package.",
    contribute:
      "Choose a landmark request, suggest a correction or start a model contribution on GitHub.",
    rights:
      "Check sources, distinguish stills from editable models and record a community rights declaration.",
    submit:
      "Package your model, check for duplicates and prepare a pull request for the 3D library.",
    development: "Build the static gallery, read its model catalog and test the exported site.",
    conduct: "Share sources respectfully, give credit and report a problem privately.",
    maintain: "Review model submissions, inspect both GLBs and prepare a versioned release.",
  };
  return describe({
    title: doc.label + " · EveryLandmark",
    path: "docs/" + doc.slug + "/",
    description: summary[doc.slug] ?? doc.label + " template for EveryLandmark contributors.",
    index: doc.group !== "Templates",
  });
}

const icons: Record<string, typeof BookOpen> = {
  overview: Home,
  install: Download,
  guide: Zap,
  examples: Cube,
  inside: Layers,
  city: MapPin,
  photos: Image,
  construction: Cube,
  package: FileCode,
  rights: ClipboardCheck,
  contribute: Users,
  submit: Upload,
  development: Wrench,
  maintain: ClipboardCheck,
  request: MapPinPlus,
  correction: Pencil,
  "pull-request": GitPullRequest,
};

function DocLink({ doc, current }: { doc: Doc; current: boolean }) {
  const Icon = icons[doc.slug] ?? BookOpen;
  return (
    <a href={"../" + doc.slug + "/"} aria-current={current ? "page" : undefined}>
      <Icon size={17} trigger="parent" />
      {doc.label}
    </a>
  );
}

function Contents({ page }: { page: Doc }) {
  return (
    <nav className="contents" aria-label="Documentation">
      {groups.map((group) => (
        <div key={group}>
          <strong>{group}</strong>
          {pages
            .filter((p) => p.group === group)
            .map((p) => (
              <DocLink key={p.slug} doc={p} current={p === page} />
            ))}
        </div>
      ))}
    </nav>
  );
}

function IssueLink({ slug }: { slug: string }) {
  if (slug === "submit" || slug === "pull-request") return <PullRequest online={online} />;
  if (!online || (slug !== "request" && slug !== "correction" && slug !== "bug")) return null;
  const name = slug === "request" ? "landmark" : slug;
  return (
    <a className="textLink" href={repository + "/issues/new?template=" + name + ".md"}>
      Open on GitHub ↗
    </a>
  );
}

function Illustration({ group }: { group: string }) {
  if (group === "Start here") return null;
  const gallery: Record<string, string> = {
    Community: "belem-tower",
    Modeling: "hall-of-prayer",
    Templates: "tower-bridge",
  };
  const id = gallery[group];
  if (!id) return null;
  return (
    <a href={"../../#view/sample/" + id} className="docArt" aria-label={"Preview " + id}>
      <img width={170} height={170} alt="" src={"../../examples/" + id + "/poster.webp"} />
    </a>
  );
}

export default async function Page(ctx: Context) {
  const page = await currentPage(ctx);
  const community = page.group === "Templates" || page.group === "Community";
  return (
    <>
      <Header root="../../" area={community ? "Community" : "Docs"} online={online} />
      <main className="wrap handbook">
        <Contents page={page} />
        <details className="mobileDocs">
          <summary>
            <Menu size={17} />
            Documentation
            <CircleChevronDown size={17} />
          </summary>
          <Contents page={page} />
        </details>
        <div className="reader">
          <div className="trail">
            <a href="../overview/">
              <BookOpen trigger="parent" size={18} /> Docs
            </a>
            <CircleChevronRight size={16} />
            {page.group}
          </div>
          <Illustration group={page.group} />
          <article className="prose" dangerouslySetInnerHTML={{ __html: page.html }} />
          <CopyButtons subjects={page.slug === "correction" ? subjects : null} />
          <IssueLink slug={page.slug} />
          {community && (
            <nav className="source" aria-label="Community resources">
              <a className="textLink" href="../../community/">
                Community hub →
              </a>
              <a className="textLink" href="../../review.html">
                Sample review →
              </a>
            </nav>
          )}
          <div className="source">
            <a href={"../../" + page.raw}>
              <FileText trigger="parent" size={18} /> View Markdown
            </a>
            <a href="../../#library">
              <Layers trigger="parent" size={17} /> Browse landmarks
            </a>
          </div>
        </div>
        <Outline sections={page.sections} />
      </main>
      <SiteFooter root="../../" online={online} />
    </>
  );
}
