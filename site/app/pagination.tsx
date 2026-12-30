"use client";
import { useCallback, useState } from "react";
import { pageSize, pageWindow } from "@/filter";
import "@/pagination.css";

export function usePages(total: number, section: string) {
  const [target, page] = useState(1);
  const [all, expand] = useState(false);
  const range = pageWindow(total, target, all);

  const reveal = useCallback((index: number) => {
    page(1 + Math.floor(Math.max(0, index) / pageSize));
  }, []);

  function move(next: number, showAll = all) {
    page(next);
    expand(showAll);
    if (section === "reviews" && location.hash) {
      const url = new URL(location.href);
      url.hash = "";
      history.replaceState(history.state, "", url);
    }
    requestAnimationFrame(() => {
      document.getElementById(section)?.scrollIntoView({ block: "start" });
    });
  }
  return { range, reveal, move, section };
}

type Props = { pages: ReturnType<typeof usePages>; bottom?: boolean };
export function Pager({ pages, bottom }: Props) {
  const { range, move, section } = pages;
  const { start, end, current, total, count, all } = range;
  if (count === 1) return null;
  return (
    <nav className="pager" aria-label={section + (bottom ? " bottom pages" : " pages")}>
      <span aria-live="polite">
        {start + 1}–{end} of {total}
      </span>
      <button className="mode" onClick={() => move(1, !all)}>
        {all ? "Paginate" : "Show all"}
      </button>
      {!all && (
        <div>
          <button
            disabled={current === 1}
            aria-label="Previous page"
            onClick={() => move(current - 1)}
          >
            ‹
          </button>
          <span>
            Page {current} of {count}
          </span>
          <button
            disabled={current === count}
            aria-label="Next page"
            onClick={() => move(current + 1)}
          >
            ›
          </button>
        </div>
      )}
    </nav>
  );
}
