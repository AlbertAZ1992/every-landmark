"use client";
import { useEffect, useRef, useState } from "react";
import CircleChevronDown from "kubai-icons-react/duotone/icons/circle-chevron-down";
import MapPin from "kubai-icons-react/duotone/icons/map-pin";
import Search from "kubai-icons-react/duotone/icons/search";
import { cities } from "@/filter";
import type { Landmark } from "@/types";

type Props = { items: Landmark[]; city: string; setCity: (place: string) => void };

function fitMenu(panel: HTMLDetailsElement) {
  const { top, bottom } = panel.getBoundingClientRect();
  const viewport = window.visualViewport;
  const offset = viewport?.offsetTop ?? 0;
  const below = (viewport?.height ?? window.innerHeight) + offset - bottom;
  const above = top - offset;
  const up = below < 420 && above > below;
  panel.toggleAttribute("data-above", up);
  panel.style.setProperty("--menu-height", Math.max(110, (up ? above : below) - 20) + "px");
}

export function CityPicker({ items, city, setCity }: Props) {
  const menu = useRef<HTMLDetailsElement>(null);
  const [term, search] = useState("");
  const rows = cities(items, term);

  function close() {
    if (!menu.current) return;
    menu.current.open = false;
    menu.current.querySelector("summary")?.focus({ preventScroll: true });
  }
  function pick(id: string) {
    setCity(id);
    close();
  }

  useEffect(() => {
    const panel = menu.current;
    function fit() {
      if (panel?.open) fitMenu(panel);
    }
    function outside(event: PointerEvent) {
      if (panel?.open && event.target instanceof Node && !panel.contains(event.target)) {
        panel.open = false;
      }
    }
    document.addEventListener("pointerdown", outside);
    window.addEventListener("scroll", fit, { passive: true });
    window.addEventListener("resize", fit);
    window.visualViewport?.addEventListener("resize", fit);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("scroll", fit);
      window.removeEventListener("resize", fit);
      window.visualViewport?.removeEventListener("resize", fit);
    };
  }, []);

  return (
    <details
      className="cityPicker"
      ref={menu}
      onBlur={(e) => {
        const next = e.relatedTarget;
        if (next instanceof Node && !e.currentTarget.contains(next)) e.currentTarget.open = false;
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          close();
        }
      }}
      onToggle={(e) => {
        if (e.currentTarget.open) {
          fitMenu(e.currentTarget);
          e.currentTarget.querySelector("input")?.focus({ preventScroll: true });
        } else search("");
      }}
    >
      <summary className="city" title={city || "All cities"}>
        <MapPin size={17} />
        <span>{city.split(", ")[0] || "All cities"}</span>
        <CircleChevronDown size={14} />
      </summary>
      <div className="cityMenu">
        <label>
          <Search size={16} />
          <input
            type="search"
            aria-label="Find a city or country"
            placeholder="City or country"
            value={term}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && rows.length === 1) pick(rows[0]?.label ?? "");
            }}
          />
        </label>
        <div role="group" aria-label="Cities">
          {!term && (
            <button type="button" aria-pressed={!city} onClick={() => pick("")}>
              All cities <span>{items.length}</span>
            </button>
          )}
          {rows.map((row) => (
            <button
              type="button"
              key={row.label}
              aria-pressed={city === row.label}
              onClick={() => pick(row.label)}
            >
              <span>
                {row.city}
                {row.country !== row.city && <small>{row.country}</small>}
              </span>
              <span>{row.count}</span>
            </button>
          ))}
          {!rows.length && <p role="status">No cities found</p>}
        </div>
      </div>
    </details>
  );
}
