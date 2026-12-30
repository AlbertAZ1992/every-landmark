"use client";
import Shield from "kubai-icons-react/duotone/icons/shield";
import { archive } from "@/downloads.mjs";
import { useEffect, useState } from "react";
import { CityPicker } from "@/city-picker";
import CirclePlus from "kubai-icons-react/duotone/icons/circle-plus";
import Download from "kubai-icons-react/duotone/icons/download";
import Upload from "kubai-icons-react/duotone/icons/upload";
import Grid3x3 from "kubai-icons-react/duotone/icons/grid-3x3";
import LayoutGrid from "kubai-icons-react/duotone/icons/layout-grid";
import Play from "kubai-icons-react/duotone/icons/play";
import Search from "kubai-icons-react/duotone/icons/search";
import { byAccess, cities, filter, link, place, type Access } from "@/filter";
import { Format } from "@/info";
import { Pager, usePages } from "@/pagination";
import { Hero } from "@/hero";
import { Header } from "@/header";
import { Viewer } from "@/viewer";
import type { Landmark, Specimen } from "@/types";

type CardsProps = { items: Landmark[]; density: number; range: { start: number; end: number } };
function Cards({ items, density, range }: CardsProps) {
  return (
    <div
      className="grid"
      style={
        {
          "--cols": density,
          "--phone": Math.ceil(density / 3),
          "--tablet": Math.ceil(density * 0.67),
        } as React.CSSProperties
      }
    >
      {items.map((item, i) => (
        <div
          className="tile"
          key={item.id}
          data-outside={i < range.start || i >= range.end || undefined}
        >
          <a
            href={link(item)}
            className="explore"
            aria-label={"Explore " + item.name}
            title={place(item) + " · 3D model"}
          >
            <div className="plate">
              <img
                alt={item.name + " in " + item.city}
                loading={i < 8 ? "eager" : "lazy"}
                src={item.base + "poster.webp"}
                width="600"
                height="600"
              />
            </div>
          </a>
          <a className="caption" href={"./landmarks/" + item.id + "/"}>
            <strong>{item.name}</strong>
            <small>{item.city}</small>
          </a>
          {item.rights.access === "download" ? (
            <a
              className="getModel available"
              download
              href={item.download}
              aria-label={"Download " + item.name + " ZIP"}
            >
              <Download trigger="parent" size={16} aria-hidden="true" />
              <span>Download ZIP</span>
            </a>
          ) : (
            <a
              className="getModel restricted"
              href={"./rights/#" + item.id}
              aria-label={"No download. View rights for " + item.name}
            >
              <Shield size={16} trigger="parent" />
              <span>{item.rights.access === "display" ? "Image only" : "No download"}</span>
            </a>
          )}
        </div>
      ))}
    </div>
  );
}

function Density({ amount, set }: { amount: number; set: (n: number) => void }) {
  return (
    <div className="density">
      <button title="Larger thumbnails" disabled={amount === 1} onClick={() => set(amount - 1)}>
        <LayoutGrid size={20} />
      </button>
      <input
        type="range"
        aria-label="Grid density"
        min="1"
        max="10"
        value={amount}
        style={{ "--filled": ((amount - 1) / 9) * 100 + "%" } as React.CSSProperties}
        onChange={(e) => set(Number(e.target.value))}
      />
      <button title="Smaller thumbnails" disabled={amount === 10} onClick={() => set(amount + 1)}>
        <Grid3x3 size={21} />
      </button>
    </div>
  );
}

function useLibrary() {
  const [route, go] = useState("library");
  useEffect(() => {
    const read = () => {
      const page = location.hash.slice(1);
      if (page === "guide" || page === "contribute") {
        location.replace("./docs/" + page + "/");
        return;
      }
      go(page || "library");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("hashchange", read);
    };
  }, []);
  function closeViewer() {
    history.replaceState(history.state, "", "#library");
    go("library");
  }
  return { route, closeViewer };
}

function SearchBar({
  items,
  text,
  city,
  setCity,
  setText,
}: {
  items: Landmark[];
  text: string;
  city: string;
  setCity: (c: string) => void;
  setText: (t: string) => void;
}) {
  return (
    <div className="searchbar">
      <CityPicker items={items} city={city} setCity={setCity} />
      <label className="search">
        <Search size={18} />
        <input
          type="search"
          aria-label="Search landmarks or cities"
          placeholder="Search landmarks or cities"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
    </div>
  );
}

const permissions = [
  ["all", "All models"],
  ["download", "Downloadable"],
  ["display", "Image only"],
  ["hold", "On hold"],
] as const;

function useFilters(items: Landmark[]) {
  const [city, setCity] = useState("");
  const [text, setText] = useState("");
  const [access, select] = useState<Access>("all");
  const [density, setDensity] = useState(5);
  const matched = filter(items, text, city);
  const list = byAccess(matched, access);
  const pages = usePages(list.length, "library");
  const tabs = (
    <div className="accessTabs" role="group" aria-label="Filter models by rights">
      {permissions.map(([key, label]) => {
        const count = byAccess(matched, key).length;
        if ((key === "display" || key === "hold") && !count && key !== access) return null;
        return (
          <button
            key={key}
            aria-pressed={key === access}
            onClick={() => {
              select(key);
              pages.reveal(0);
            }}
          >
            {label} <span>{count}</span>
          </button>
        );
      })}
    </div>
  );
  const first = list[pages.range.start];
  const toolbar = (
    <div className="toolbar">
      <SearchBar
        items={items}
        text={text}
        city={city}
        setText={(t) => {
          setText(t);
          pages.reveal(0);
        }}
        setCity={(c) => {
          setCity(c);
          pages.reveal(0);
        }}
      />
      <div className="filters">
        <Density amount={density} set={setDensity} />
        {first && (
          <a aria-label="Present collection" className="present" href={link(first, true)}>
            <Play size={15} trigger="parent" /> <span>Present</span>
          </a>
        )}
      </div>
    </div>
  );
  const clear = () => {
    setText("");
    setCity("");
    select("all");
    pages.reveal(0);
  };
  return { toolbar, tabs, access, clear, list, density, pages };
}

function Intro({ items }: { items: Landmark[] }) {
  const count = byAccess(items, "download").length;
  return (
    <div className="intro" id="library">
      <div>
        <h2>Model library</h2>
        <p>
          {items.length.toLocaleString("en-US")} models · {cities(items, "").length} cities
        </p>
      </div>
      <nav className="libraryActions" aria-label="Model library actions">
        <a className="request" href="./docs/request/">
          <CirclePlus trigger="parent" size={16} />
          Request a landmark
        </a>
        <a className="request" href="./docs/submit/">
          <Upload trigger="parent" size={16} />
          Submit a model
        </a>
        {count > 0 ? (
          <a
            className="btn dark"
            download
            href={archive("models")}
            title="All downloadable models, including their licenses and credits"
          >
            <Download trigger="parent" size={17} /> Download {count}{" "}
            {count === 1 ? "model" : "models"}
          </a>
        ) : (
          <a className="btn dark" href="./rights/">
            <Shield size={17} trigger="parent" />
            Rights review
          </a>
        )}
      </nav>
    </div>
  );
}

export default function Library({
  gallery,
  files,
  online,
}: {
  gallery: Landmark[];
  files: Specimen[];
  online: boolean;
}) {
  const { route, closeViewer } = useLibrary();
  const items = gallery;
  const { toolbar, tabs, access, clear, list, density, pages } = useFilters(items);
  const [path, kind, id] = route.split("/");
  const schema = path === "format";
  const selection = items.find((x) => x.id === id && (kind === "sample" || kind === "model"));
  const show = selection && (path === "view" || path === "present");
  useEffect(() => {
    const anchor = location.hash.slice(1);
    if (anchor === "library" || anchor === "footer")
      document.getElementById(anchor)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [schema]);
  return (
    <>
      <Header area={schema ? "Schema" : "Library"} root="./" online={online} />
      <main className="wrap">
        {schema ? (
          <Format files={files} selected={kind ?? ""} />
        ) : (
          <>
            <Hero items={gallery} />
            <Intro items={items} />
            {tabs}
            {toolbar}
            <p aria-live="polite" className="srOnly">
              {list.length} results
            </p>
            {list.length ? (
              <>
                <Pager pages={pages} />
                <Cards items={list} density={density} range={pages.range} />
                <Pager pages={pages} bottom />
              </>
            ) : (
              <div className="empty">
                {access === "download" && !byAccess(items, "download").length ? (
                  <>
                    <p>No real landmarks have cleared review for download yet.</p>
                    <a href={archive("tideglass-light")} download>
                      Download the fictional lighthouse demo
                    </a>
                  </>
                ) : (
                  <p>No models match these filters.</p>
                )}
                <button onClick={clear}>Show all models</button>
                <a href="./docs/request/">Request a landmark →</a>
              </div>
            )}
          </>
        )}
      </main>
      {show && (
        <Viewer
          item={selection}
          present={path === "present"}
          list={list.includes(selection) ? list : items}
          onClose={() => {
            if (list.includes(selection)) pages.reveal(list.indexOf(selection));
            closeViewer();
          }}
        />
      )}
    </>
  );
}
