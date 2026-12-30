"use client";
import { useEffect, useState } from "react";

type Section = { id: string; text: string };

export function Outline({ sections }: { sections: Section[] }) {
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    const headings = Array.from(document.querySelectorAll(".prose h2[id]"));
    if (!headings.length) return;
    function update() {
      const end = window.scrollY + window.innerHeight >= document.body.scrollHeight - 2;
      const current = headings.filter((h) => h.getBoundingClientRect().top <= 100);
      const target = end ? headings.at(-1) : current.at(-1);
      setActive((target ?? headings[0])?.id);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [sections]);

  if (!sections.length) return null;
  return (
    <nav className="outline" aria-label="On this page">
      <strong>On this page</strong>
      {sections.map(({ id, text }) => (
        <a key={id} href={"#" + id} aria-current={id === active ? "location" : undefined}>
          {text}
        </a>
      ))}
    </nav>
  );
}
