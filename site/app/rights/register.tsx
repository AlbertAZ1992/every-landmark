"use client";
import { Pager, usePages } from "@/pagination";
import { useEffect, useState } from "react";
import type { Landmark } from "@/types";
import { place, filter } from "@/filter";
import { repository } from "@/downloads.mjs";

const labels = {
  approved: "Downloadable",
  still: "Image only",
  download: "Pending model review",
  display: "Pending image review",
  replace: "Review promotions",
  research: "Find evidence",
} as const;
type Group = keyof typeof labels;
function group(item: Landmark): Group {
  if (item.rights.access === "download") return "approved";
  if (item.rights.access === "display") return "still";
  return item.rights.route;
}

function correction(item: Landmark, online: boolean) {
  if (!online) return "../docs/correction/?model=" + item.id;
  const params = new URLSearchParams({
    template: "correction.md",
    title: "[Evidence] " + [item.name, item.city, item.id, "r" + item.revision].join(" · "),
  });
  return repository + "/issues/new?" + params;
}

function Row({ item, online, outside }: { item: Landmark; online: boolean; outside: boolean }) {
  const { rights: r } = item;
  const label = r.access === "hold" ? "On hold" : labels[group(item)];
  return (
    <li id={item.id} data-outside={outside || undefined}>
      <a href={"../landmarks/" + item.id + "/"} className="subject">
        <img alt="" src={"../" + item.base + "poster.webp"} loading="lazy" width="72" height="72" />
        <div>
          <strong>{item.name}</strong>
          <small>
            {place(item)} · r{item.revision}
          </small>
        </div>
      </a>
      <div className="evidence">
        <strong>{r.access === "hold" ? labels[r.route] : label}</strong>
        <p>{r.access === "hold" ? r.note : r.reason}</p>
        {r.credit && <small>{r.credit}</small>}
        <small>
          {r.checked && "Evidence checked " + r.checked}
          {r.expires && " · Review expires " + r.expires}
        </small>
        {r.access === "hold" && r.reason !== "No maintainer decision for this revision." && (
          <p>{r.reason}</p>
        )}
        <nav aria-label={"Evidence for " + item.name}>
          {r.sources.map((source, i) => (
            <a href={source} key={source} target="_blank" rel="noreferrer">
              {i + 1}. {new URL(source).hostname.replace(/^www\./, "")} ↗
            </a>
          ))}
        </nav>
        <a className="correction" href={correction(item, online)}>
          {online ? "Send a source" : "Prepare a correction"} →
        </a>
      </div>
      {r.access === "download" && item.download ? (
        <a
          className="permission"
          data-access="download"
          href={item.download.replace(/^\.\//, "../")}
          download
          aria-label={"Download " + item.name + " ZIP"}
        >
          Download ZIP
        </a>
      ) : (
        <span className="permission" data-access={r.access}>
          {label}
        </span>
      )}
    </li>
  );
}

export function Register({ items, online }: { items: Landmark[]; online: boolean }) {
  const [query, search] = useState("");
  const [tab, select] = useState<Group | "all">("all");
  const groups = Object.keys(labels) as Group[];
  const available = items.filter((item) => item.rights.access === "download").length;
  const stills = items.filter((item) => item.rights.access === "display").length;
  const held = items.length - available - stills;
  const matches = filter(items, query, "");
  const list = matches.filter((item) => tab === "all" || tab === group(item));
  const pages = usePages(list.length, "reviews");
  const { reveal } = pages;
  useEffect(() => {
    function openRecord() {
      const id = location.hash.slice(1);
      const index = items.findIndex((item) => item.id === id);
      if (index < 0) return;
      search("");
      select("all");
      reveal(index);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
    }
    openRecord();
    window.addEventListener("hashchange", openRecord);
    return () => window.removeEventListener("hashchange", openRecord);
  }, [items, reveal]);
  function change(value: string, category: Group | "all") {
    const visible = filter(items, value, "").filter(
      (item) => category === "all" || category === group(item),
    );
    const url = new URL(window.location.href);
    url.hash = visible.length === 1 ? (visible[0]?.id ?? "") : "";
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
    reveal(0);
    search(value);
    select(category);
  }
  return (
    <section id="reviews">
      <h2>Model reviews</h2>
      <p>
        {available} for download · {stills} image only · {held} on hold
      </p>
      {held > 0 && <p>Only entries with a Download ZIP button are available as 3D models.</p>}
      <input
        className="findReview"
        type="search"
        aria-label="Search model reviews"
        placeholder="Find a landmark, city or ID"
        value={query}
        onChange={(e) => change(e.currentTarget.value, tab)}
      />
      <div className="reviewTabs" role="group" aria-label="Filter model reviews">
        <button aria-pressed={tab === "all"} onClick={() => change(query, "all")}>
          All {matches.length}
        </button>
        {groups.map((key) => {
          const count = matches.filter((item) => group(item) === key).length;
          return count > 0 || tab === key || key === "approved" ? (
            <button key={key} aria-pressed={tab === key} onClick={() => change(query, key)}>
              {labels[key]} {count}
            </button>
          ) : null;
        })}
      </div>
      {!list.length && (
        <p role="status">
          {tab === "approved" && available === 0
            ? "No real landmarks have cleared download review yet."
            : "No matches."}{" "}
          <button className="textLink" onClick={() => change("", "all")}>
            Clear filters
          </button>
        </p>
      )}
      <Pager pages={pages} />
      <ul aria-live="polite">
        {list.map((item, index) => (
          <Row
            item={item}
            key={item.id}
            online={online}
            outside={index < pages.range.start || index >= pages.range.end}
          />
        ))}
      </ul>
      <Pager pages={pages} bottom />
    </section>
  );
}
