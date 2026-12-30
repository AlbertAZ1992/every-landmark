"use client";

import { useState } from "react";
import { pullRequestUrl, repository } from "@/downloads.mjs";

export function PullRequest({ online }: { online: boolean }) {
  const [kind, setKind] = useState("new-model");
  const [owner, setOwner] = useState("");
  const [branch, setBranch] = useState("");
  const url = pullRequestUrl(owner.trim(), branch.trim(), kind);
  const ready = Boolean(owner.trim() && branch.trim());

  return (
    <section className="pullForm" id="prepare" aria-label="Prepare a pull request">
      <h2>Prepare a pull request</h2>
      <p>
        {online
          ? "Check your files before pushing. Review the draft on GitHub before submitting."
          : "Local preview. Choose a template below. You can prepare a draft while public submissions are closed."}
      </p>
      <label>
        What changed?
        <select value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="new-model">New landmark</option>
          <option value="update-model">Updated landmark</option>
          <option value="project">Skill, website or docs</option>
        </select>
      </label>
      <div hidden={!online}>
        <label>
          Fork owner
          <input
            autoComplete="off"
            placeholder="GitHub username"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          />
        </label>
        <label>
          Branch
          <input
            autoComplete="off"
            placeholder="model/gateway-arch"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
          />
        </label>
      </div>
      <a className="textLink" href={"../pr-" + kind + "/"}>
        Preview the template →
      </a>
      <p aria-live="polite">
        {online && url && (
          <a className="btn dark" href={url}>
            Review on GitHub ↗
          </a>
        )}
        {online &&
          ready &&
          !url &&
          "Check the owner and branch. Use a branch name like model/gateway-arch."}
        {online && !ready && "Enter both fields to create a GitHub link."}
      </p>
      {online && (
        <a className="textLink" href={repository + "/compare"}>
          Choose branches on GitHub instead ↗
        </a>
      )}
    </section>
  );
}
