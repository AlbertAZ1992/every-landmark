import { InstallCommand } from "@/code-bar";
import Shield from "kubai-icons-react/duotone/icons/shield";
import { archive } from "@/downloads.mjs";
import Download from "kubai-icons-react/duotone/icons/download";
import { byAccess, link, place } from "@/filter";
import type { Landmark } from "@/types";

const skyline = [
  "tower-bridge",
  "hall-of-prayer",
  "eiffel-tower",
  "elizabeth-tower",
  "us-capitol",
  "cologne-cathedral",
  "blue-mosque",
];

function Hint() {
  return (
    <span className="hint" aria-hidden="true">
      try me
      <svg
        viewBox="0 0 52 36"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M48 3 Q36 33 4 25 M12 18 L4 25 L13 32" />
      </svg>
    </span>
  );
}

export function Hero({ items }: { items: Landmark[] }) {
  const downloadable = byAccess(items, "download").length;
  return (
    <section className="hero">
      <nav className="skyline" aria-label="Featured landmarks">
        {skyline.map((id) => {
          const item = items.find((x) => x.id === id);
          if (!item) return null;
          return (
            <a
              key={id}
              data-place={id}
              href={link(item)}
              aria-label={"Open " + item.name}
              title={item.name + " · " + place(item)}
            >
              <span style={{ backgroundImage: "url(" + item.base + "poster.webp)" }} />
            </a>
          );
        })}
        <Hint />
      </nav>
      <h1>EveryLandmark</h1>
      <p className="headline">
        Name a city. <strong>Build its landmarks in 3D.</strong>
      </p>
      <p className="pitch">
        An open-source AI skill that finds and ranks landmarks, then builds editable GLB models.
      </p>
      <div className="actions">
        <a className="btn dark" href={archive("everylandmark")} download>
          <Download trigger="parent" size={21} />
          Get the Skill
        </a>
        <a className="btn secondary" href={archive("tideglass-light")} download>
          <Download trigger="parent" size={21} />
          Demo GLBs
        </a>
      </div>
      <InstallCommand />
      <a className="reviewLink" href="./rights/">
        <Shield trigger="parent" size={18} />
        <span>
          {downloadable} {downloadable === 1 ? "model" : "models"} available for download
          {" · "}Every landmark is rights-reviewed before release{" · "}View reviews →
        </span>
      </a>
    </section>
  );
}
