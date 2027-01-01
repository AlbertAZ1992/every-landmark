import { readFileSync } from "node:fs";
import { Header } from "@/header";
import { SiteFooter } from "@/footer";
import { describe } from "@/seo";
import { Register } from "@/rights/register";
import Shield from "kubai-icons-react/duotone/icons/shield";
import "@/rights/register.css";

export const metadata = describe({
  title: "Model rights and reuse · EveryLandmark",
  description:
    "Check the evidence for each landmark, see what you can share and learn how model rights are reviewed.",
  path: "rights/",
});

export default function Rights() {
  const online = process.env["SITE_ISSUES"] === "1";
  const items = JSON.parse(readFileSync("public/catalog.json", "utf8"));
  return (
    <>
      <Header root="../" area="Rights" online={online} />
      <main className="wrap register">
        <div className="reviewTitle">
          <a href="../#library">Library</a> / Rights review
          <h1>What can I share?</h1>
          <p>
            A model has more than one set of rights. A file license covers the creator’s own work,
            while the building design, reference photos and brand may carry separate terms. We
            publish landmarks only after sources and reuse rights are documented, and add new
            batches as models clear review.
          </p>
        </div>
        <div className="rules">
          <div>
            <strong>Download</strong>
            <p>Check the package license and credits before you reuse or edit the files.</p>
          </div>
          <div>
            <strong>3D preview only</strong>
            <p>
              Explore both meshes in the viewer. The source stays public on GitHub, outside the
              website download collection.
            </p>
          </div>
          <div>
            <strong>Image only</strong>
            <p>
              We can show the reviewed still. Ask before reposting it. The 3D files stay private.
            </p>
          </div>
          <div>
            <strong>On hold</strong>
            <p>Keep the model and images out of public projects while evidence is missing.</p>
          </div>
        </div>
        <aside>
          <Shield size={20} trigger="parent" />{" "}
          <span>
            Contributors remain responsible for confirming rights in their submissions. The project
            reviews files and sources before listing a download or 3D preview (including AI-assisted
            reviews) and reserves the right to restrict or remove any listing. A listing does not
            imply the building owner’s endorsement. Rights holders may request removal or correction
            via{" "}
            <a className="textLink" href="mailto:albertaz1992@gmail.com">
              albertaz1992@gmail.com
            </a>{" "}
            or our correction form.{" "}
            <a className="textLink" href="../review.html">
              See an example →
            </a>
          </span>
        </aside>
        <Register items={items} online={online} />
        <p className="learn">
          <a href="../docs/rights/" className="textLink">
            How rights review works →
          </a>
          {" · "}Have a better source?{" "}
          <a className="textLink" href="../docs/correction/">
            Send a correction →
          </a>
        </p>
      </main>
      <SiteFooter root="../" online={online} />
    </>
  );
}
