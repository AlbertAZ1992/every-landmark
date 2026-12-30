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
  image = "library.webp",
  alt = "Twelve low-poly landmarks from the EveryLandmark library",
  index = true,
}: PageDetails): Metadata {
  const base = { title, description, robots: { index: Boolean(siteUrl) && index, follow: true } };
  if (!siteUrl) return base;
  const url = siteUrl + path;
  const images = [{ url: siteUrl + image, alt }];
  return {
    ...base,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: "EveryLandmark", title, description, url, images },
    twitter: {
      card: image === "library.webp" ? "summary_large_image" : "summary",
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
  description: "An AI skill for finding city landmarks and building editable low-poly 3D models.",
  codeRepository: repository,
  url: siteUrl,
  programmingLanguage: "JavaScript",
  license: siteUrl + "license.txt",
  author: { "@type": "Person", name: "Albert Zhang", url: "https://albertaz.com" },
};
