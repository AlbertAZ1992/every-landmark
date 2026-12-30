"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CodeBar } from "@/code-bar";
import { correctionText } from "@/filter";
import type { Landmark } from "@/types";

type Subject = Pick<Landmark, "id" | "name" | "city" | "revision">;
function attach(pre: HTMLPreElement, subjects: Subject[] | null) {
  const host = document.createElement("div");
  host.className = "codeHeading";
  pre.before(host);
  const code = pre.querySelector("code");
  const language = code?.className.replace("language-", "") ?? "text";
  const original = pre.textContent.trimEnd();
  if (subjects && code && language === "md") {
    const id = new URLSearchParams(window.location.search).get("model");
    code.textContent = correctionText(original, subjects, id);
  }
  function detach() {
    host.remove();
    if (subjects && code) code.textContent = original;
  }
  return { host, language, text: pre.textContent.trimEnd(), detach };
}

export function CopyButtons({ subjects }: { subjects: Subject[] | null }) {
  const [blocks, setBlocks] = useState<ReturnType<typeof attach>[]>([]);
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLPreElement>(".prose pre");
    const mounted = Array.from(nodes, (node) => attach(node, subjects));
    setBlocks(mounted);
    return () => mounted.forEach(({ detach }) => detach());
  }, [subjects]);
  return blocks.map(({ host, language, text }, index) =>
    createPortal(<CodeBar language={language} text={text} />, host, String(index)),
  );
}
