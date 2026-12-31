import Cube from "kubai-icons-react/duotone/icons/cube";
import Download from "kubai-icons-react/duotone/icons/download";
import Shield from "kubai-icons-react/duotone/icons/shield";
import { link } from "@/filter";
import type { Landmark } from "@/types";

type Props = { item: Landmark; root: "./" | "../" | "../../" };

export function ModelActions({ item, root }: Props) {
  const view = root === "./" ? link(item) : root + link(item);
  const file = item.download?.replace(/^\.\//, root);
  const available = item.rights.access === "download" && file;
  const review =
    item.rights.access === "preview"
      ? "Preview only on this site"
      : item.rights.access === "display"
        ? "Image only"
        : "On hold";
  return (
    <div className="modelActions">
      <a href={view} title="View in 3D" aria-label={"View " + item.name + " in 3D"}>
        <Cube trigger="parent" size={18} aria-hidden="true" />
      </a>
      {available ? (
        <a
          href={file}
          download
          data-access="download"
          title="Download model (.zip)"
          aria-label={"Download " + item.name + " ZIP"}
        >
          <Download trigger="parent" size={18} aria-hidden="true" />
        </a>
      ) : (
        <a
          href={root + "rights/#" + item.id}
          data-access={item.rights.access}
          title={review + " · View rights"}
          aria-label={"No download. View rights for " + item.name}
        >
          <Shield size={18} trigger="parent" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
