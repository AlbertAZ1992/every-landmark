import { useEffect, useRef, useState } from "react";
import CircleArrowLeft from "kubai-icons-react/duotone/icons/circle-arrow-left";
import CircleArrowRight from "kubai-icons-react/duotone/icons/circle-arrow-right";
import CornerUpLeft from "kubai-icons-react/duotone/icons/corner-up-left";
import Download from "kubai-icons-react/duotone/icons/download";
import Expand from "kubai-icons-react/duotone/icons/expand";
import Maximize from "kubai-icons-react/duotone/icons/maximize";
import Minimize from "kubai-icons-react/duotone/icons/minimize";
import PanelRight from "kubai-icons-react/duotone/icons/panel-right";
import Pause from "kubai-icons-react/duotone/icons/pause";
import Play from "kubai-icons-react/duotone/icons/play";
import RotateCcw from "kubai-icons-react/duotone/icons/rotate-ccw";
import ZoomIn from "kubai-icons-react/duotone/icons/zoom-in";
import ZoomOut from "kubai-icons-react/duotone/icons/zoom-out";
import { byline, link, place } from "@/filter";
import type { Landmark, Detail } from "@/types";
import type { Stage } from "@/scene";

type Props = { item: Landmark; list: Landmark[]; present: boolean; onClose: () => void };
export function useStage(item: Landmark, lod: Detail, spin: boolean) {
  const [ready, set] = useState("loading");
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, assign] = useState<Stage>();
  useEffect(() => {
    let dead = false,
      live: Stage | undefined;
    import("@/scene")
      .then(({ stage }) => {
        if (!dead && canvas.current) {
          live = stage(canvas.current);
          assign(live);
        }
      })
      .catch(() => set("failed"));
    return () => {
      dead = true;
      live?.dispose();
    };
  }, []);
  useEffect(() => {
    if (!scene) return;
    set("loading");
    const ctl = new AbortController();
    scene
      .load(item, lod, ctl.signal)
      .then(() => {
        if (!ctl.signal.aborted) set("ready");
      })
      .catch(() => {
        if (!ctl.signal.aborted) set("failed");
      });
    return () => ctl.abort();
  }, [scene, item, lod]);
  useEffect(() => {
    scene?.spin(spin && ready === "ready");
  }, [scene, spin, ready]);
  return { scene, canvas, ready: scene || ready === "failed" ? ready : "loading" };
}

function Details({ item, lod, set }: { item: Landmark; lod: Detail; set: (v: Detail) => void }) {
  const data = item[lod];
  return (
    <aside>
      <h2>
        <a title="Sources, files and credits" href={"./landmarks/" + item.id + "/"}>
          {item.name}
        </a>
      </h2>
      <p>{place(item)}</p>
      <div className="switch" role="group" aria-label="Mesh level of detail">
        <button aria-pressed={lod === "near"} onClick={() => set("near")}>
          Close-up
        </button>
        <button aria-pressed={lod === "far"} onClick={() => set("far")}>
          Distant
        </button>
      </div>
      <dl>
        <dt>Height</dt>
        <dd>{item.height} m</dd>
        <dt>Triangles</dt>
        <dd>{data.triangles.toLocaleString("en-US")}</dd>
        <dt>GLB ({lod}.glb)</dt>
        <dd>{(data.bytes / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })} kB</dd>
      </dl>

      <div className="identity">
        <strong>
          {item.kind === "placed" ? "Placed model" : "Unplaced study"} · r{item.revision}
        </strong>
        <span>{byline(item)}</span>
      </div>
      {item.rights.access === "preview" ? (
        <small>Preview only on this site. The source is public on GitHub.</small>
      ) : item.rights.access === "download" ? (
        <a className="btn dark" download href={item.download}>
          <Download trigger="parent" size={17} />
          Download model
        </a>
      ) : (
        <a className="btn dark" href={"./rights/#" + item.id}>
          No download · View rights →
        </a>
      )}
      {(item.rights.access === "hold" || item.rights.access === "display") && (
        <small>{item.rights.note}</small>
      )}
      <small>
        Model files · <a href={item.base + "license.txt"}>{item.license} license</a>.{" "}
        <a href={"#format/" + item.id}>Model schema →</a>
      </small>
      <small>
        <a href={"./rights/#" + item.id}>Rights review →</a>
        {" · "}
        <a href={"./docs/correction/?model=" + item.id}>Suggest a correction →</a>
      </small>
    </aside>
  );
}

function useKeys(
  next: (step: number) => void,
  toggle: React.Dispatch<React.SetStateAction<boolean>>,
) {
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next(1);
      if (e.key === "ArrowLeft") next(-1);
      if (e.key === " " && e.target instanceof HTMLCanvasElement) {
        e.preventDefault();
        toggle((v) => !v);
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
}
function Fullscreen() {
  const [full, set] = useState(false);
  const [available, enable] = useState(false);
  useEffect(() => {
    enable(document.fullscreenEnabled);
    const change = () => set(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  async function flip() {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }
  return (
    available && (
      <button
        title={full ? "Exit full screen" : "Full screen"}
        onClick={() => flip().catch(() => enable(false))}
      >
        {full ? <Minimize /> : <Maximize />}
      </button>
    )
  );
}

export function Viewer({ item, list, present, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [lod, change] = useState<Detail>("near");
  const [spin, toggle] = useState(present);
  const [wide, expand] = useState(present);
  const { scene, canvas, ready } = useStage(item, lod, spin);
  function next(step: number) {
    const i = list.indexOf(item),
      other = list[(i + step + list.length) % list.length];
    if (other) location.replace(link(other, present));
  }
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => {
      el.close();
      if (document.fullscreenElement) void document.exitFullscreen();
    };
  }, []);
  useKeys(next, toggle);
  return (
    <dialog
      aria-label={item.name}
      ref={dialog}
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="stage">
        <canvas
          ref={canvas}
          tabIndex={0}
          aria-label={"Orbit " + item.name}
          onPointerDown={() => toggle(false)}
          style={{ visibility: ready === "ready" ? "visible" : "hidden" }}
        />
        {ready !== "ready" && (
          <div className="poster">
            <img src={item.base + "poster.webp"} alt={item.name} />
            <span>{ready === "failed" ? "Showing still preview" : "Loading…"}</span>
          </div>
        )}
        <div className="viewerTop">
          <button onClick={onClose}>
            <CornerUpLeft trigger="parent" size={18} />
            Library
          </button>
          {wide && <strong>{item.name}</strong>}
          <button title={wide ? "Show details" : "Expand view"} onClick={() => expand(!wide)}>
            {wide ? (
              <PanelRight trigger="parent" size={19} />
            ) : (
              <Expand trigger="parent" size={19} />
            )}
          </button>
        </div>
        <div className="controls">
          <button title="Previous" onClick={() => next(-1)}>
            <CircleArrowLeft trigger="parent" />
          </button>
          <button
            title={spin ? "Pause" : "Rotate"}
            onClick={() => toggle(!spin)}
            disabled={ready !== "ready"}
          >
            {spin ? <Pause trigger="parent" /> : <Play trigger="parent" />}
          </button>
          <button title="Next" onClick={() => next(1)}>
            <CircleArrowRight trigger="parent" />
          </button>
          <i />
          <button title="Zoom out" onClick={() => scene?.zoom(0.8)}>
            <ZoomOut trigger="parent" />
          </button>
          <button title="Zoom in" onClick={() => scene?.zoom(1.25)}>
            <ZoomIn trigger="parent" />
          </button>
          <button
            title="Reset"
            onClick={() => {
              toggle(false);
              scene?.reset();
            }}
          >
            <RotateCcw trigger="parent" />
          </button>
          <Fullscreen />
        </div>
      </div>
      {!wide && <Details item={item} lod={lod} set={change} />}
    </dialog>
  );
}
