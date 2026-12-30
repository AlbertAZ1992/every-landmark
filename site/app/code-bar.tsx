"use client";
import { useEffect, useRef, useState } from "react";
import Braces from "kubai-icons-react/duotone/icons/braces";
import CircleCheck from "kubai-icons-react/duotone/icons/circle-check";
import Copy from "kubai-icons-react/duotone/icons/copy";
import FileText from "kubai-icons-react/duotone/icons/file-text";
import Files from "kubai-icons-react/duotone/icons/files";
import Terminal from "kubai-icons-react/duotone/icons/terminal";

const tools = {
  sh: ["Terminal", Terminal],
  md: ["Markdown", FileText],
  json: ["JSON", Braces],
  text: ["Files", Files],
} as const;

export function CodeBar({ language, text }: { language: string; text: string }) {
  const [title, Icon] = tools[language as keyof typeof tools] ?? tools.text;
  const [message, set] = useState("");
  const timer = useRef<number>(undefined);
  const label = language === "md" ? "Copy template" : "Copy";
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      set("Copied");
    } catch {
      set("Select text to copy");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => set(""), 2200);
  }

  return (
    <div className="codeBar">
      <Icon size={16} />
      {title}
      <button onClick={copy} type="button" aria-live="polite">
        {message === "Copied" ? <CircleCheck size={16} /> : <Copy trigger="parent" size={16} />}
        {message || label}
      </button>
    </div>
  );
}
