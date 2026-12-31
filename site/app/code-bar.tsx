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

function useCopy(text: string) {
  const [message, set] = useState("");
  const timer = useRef<number>(undefined);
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

  return { copy, message };
}

export function InstallCommand() {
  const command = "npx skills add AlbertAZ1992/every-landmark --skill everylandmark";
  const { copy, message } = useCopy(command);
  return (
    <div className="installCommand">
      <Terminal size={16} />
      <code>{command}</code>
      <button
        type="button"
        onClick={copy}
        aria-label="Copy install command"
        title="Copy install command"
      >
        {message === "Copied" ? <CircleCheck size={17} /> : <Copy trigger="parent" size={17} />}
      </button>
      <span role="status">{message}</span>
    </div>
  );
}

export function CodeBar({ language, text }: { language: string; text: string }) {
  const [title, Icon] = tools[language as keyof typeof tools] ?? tools.text;
  const label = language === "md" ? "Copy template" : "Copy";
  const { copy, message } = useCopy(text);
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
