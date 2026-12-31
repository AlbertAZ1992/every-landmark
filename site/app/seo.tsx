import type { Metadata } from "next";
import { repository } from "@/downloads.mjs";

export const siteUrl = process.env["SITE_URL"] ?? "";
type PageDetails = {
  title: string;
  description: string;
  path: string;
  image?: string;
  alt?: string;
  index?: boolean;
};

export function describe({
  title,
  description,
  path,
  image = "share.png",
  alt = "EveryLandmark free low-poly 3D landmark library and open-source AI skill",
  index = true,
}: PageDetails): Metadata {
  const base = { title, description, robots: { index: Boolean(siteUrl) && index, follow: true } };
  if (!siteUrl) return base;
  const url = siteUrl + path;
  const large = image === "share.png";
  const size = large ? { width: 1200, height: 630, type: "image/png" } : {};
  const images = [{ url: siteUrl + image, alt, ...size }];
  return {
    ...base,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: "EveryLandmark", title, description, url, images },
    twitter: {
      creator: "@Az1992Albert",
      card: large ? "summary_large_image" : "summary",
      title,
      description,
      images,
    },
  };
}

export function StructuredData({ data }: { data: Record<string, unknown> }) {
  if (!siteUrl) return null;
  const json = JSON.stringify({ "@context": "https://schema.org", ...data });
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }}
    />
  );
}

export const project = {
  "@type": "SoftwareSourceCode",
  name: "EveryLandmark",
  description:
    "Open-source MIT AI skill for Claude Code, Codex and Cursor plus a rights-reviewed library of free low-poly 3D city landmark GLBs.",
  image: siteUrl + "share.png",
  codeRepository: repository,
  url: siteUrl,
  programmingLanguage: "JavaScript",
  license: siteUrl + "license.txt",
  author: { "@type": "Person", name: "Albert Zhang", url: "https://albertaz.com" },
  publisher: { "@type": "Organization", name: "7ML Studio", url: "https://7mlstudio.com/" },
};
