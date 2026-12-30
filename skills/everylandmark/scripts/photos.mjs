import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { setTimeout as pause } from "node:timers/promises";
import { coordinates, local } from "#ranking";
import { userAgent } from "#wikimedia";

const [name, folder, lat, lon, ...args] = process.argv.slice(2);
const site = { name, lat: Number(lat), lon: Number(lon) };
assert(
  name?.trim() && folder && lat?.trim() && lon?.trim(),
  "Usage: node photos.mjs 'Building name' new-directory lat lon [--download]",
);
assert(!existsSync(folder), "Choose a new directory");
assert(name.length <= 140 && !/["|:\p{Cc}]/u.test(name), "Use a plain name");
coordinates(site);
const { values } = parseArgs({ args, options: { download: { type: "boolean" } } });
const headers = { "User-Agent": userAgent() };

function search(category) {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    ...(category
      ? {
          generator: "categorymembers",
          gcmtitle: "Category:" + name,
          gcmtype: "file",
          gcmlimit: "40",
        }
      : { generator: "search", gsrnamespace: "6", gsrsearch: name, gsrlimit: "40" }),
    prop: "imageinfo",
    iiprop: "url|extmetadata|sha1|mime|size",
    iiurlwidth: "500",
    iiurlheight: "500",
    iiextmetadatafilter:
      "GPSLatitude|GPSLongitude|LicenseShortName|LicenseUrl|Artist|Credit|Attribution",
  }).toString();
  return url;
}

async function request(url, limit, type) {
  const response = await fetch(url, {
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  });
  assert(response.ok, "Wikimedia HTTP " + response.status);
  assert(response.headers.get("content-type")?.split(";")[0] === type, "Unexpected media type");
  assert(response.body, "Missing data");
  const data = [];
  let total = 0;
  const reader = response.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) {
      await reader.cancel();
      throw Error("Response too large");
    }
    data.push(value);
  }
  return Buffer.concat(data);
}

function direction(meta) {
  const lat = meta.GPSLatitude?.value,
    lon = meta.GPSLongitude?.value;
  if (!String(lat ?? "").trim() || !String(lon ?? "").trim()) return {};
  const pin = { lat: Number(lat), lon: Number(lon) };
  if (!(Math.abs(pin.lat) <= 90 && Math.abs(pin.lon) <= 180)) return {};
  const [x, y] = local(site, pin.lon, pin.lat);
  const meters = Math.round(Math.hypot(x, y));
  if (meters < 20) return {};
  const azimuth = (Math.round((Math.atan2(x, y) * 180) / Math.PI) + 360) % 360;
  const sector = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(azimuth / 45) % 8];
  return { sector, azimuth, meters };
}

function thumbnail(info) {
  if (info?.mime !== "image/jpeg" || !URL.canParse(info.thumburl)) return null;
  const url = new URL(info.thumburl);
  if (!["https://upload.wikimedia.org", "https://thumb.wikimedia.org"].includes(url.origin))
    return null;
  if (url.username || url.password || !url.pathname.startsWith("/wikipedia/commons/thumb/"))
    return null;
  return url.href;
}

function candidate(page) {
  const info = page.imageinfo?.[0],
    url = thumbnail(info);
  if (!url || !info.sha1 || !Number.isSafeInteger(page.pageid)) return null;
  const meta = info.extmetadata ?? {};
  const license = meta.LicenseShortName?.value ?? "";
  if (!/^(?:CC0|Public domain|CC BY(?:-SA)? [1-4]\.0|CC BY(?:-SA)? 2\.5)$/iu.test(license))
    return null;
  const location = direction(meta);
  if ((location.meters ?? 0) > 8000) return null;
  const title = page.title;
  if (/\b(interior|inside|exhibition|painting|model|replica|drawing|selfie|logo)\b/i.test(title))
    return null;
  const hint = /\b(aerial|above|drone|roof|detail|entrance|facade|rear|side)\b/i.exec(title)?.[0];
  return {
    title,
    page: "https://commons.wikimedia.org/?curid=" + page.pageid,
    license,
    licenseUrl: meta.LicenseUrl?.value ?? null,
    author: meta.Artist?.value ?? null,
    attribution: meta.Attribution?.value ?? meta.Credit?.value ?? null,
    ...location,
    hint: hint?.toLowerCase(),
    url,
    sha1: info.sha1,
  };
}

function select(pages) {
  const eligible = new Map();
  for (const page of pages.toSorted((a, b) => a.index - b.index)) {
    const item = candidate(page);
    if (item && !eligible.has(item.sha1)) eligible.set(item.sha1, item);
  }
  const pool = [...eligible.values()];
  const primary = (item) => item.title.toLowerCase().includes(name.toLowerCase());
  pool.sort((a, b) => Number(primary(b)) - Number(primary(a)));
  const selected = [];
  const sectors = new Set();
  for (const item of pool) {
    if (!item.sector || sectors.has(item.sector)) continue;
    sectors.add(item.sector);
    selected.push(item);
  }
  const rest = pool.filter((item) => !selected.includes(item));
  return [...selected, ...rest.filter((x) => x.hint), ...rest.filter((x) => !x.hint)];
}

async function download(item, i) {
  await pause(1050);
  const bytes = await request(item.url, 600000, "image/jpeg");
  assert(bytes.readUInt16BE(0) === 0xffd8, "Invalid JPEG");
  const file = "view-" + (i + 1) + ".jpg";
  writeFileSync(join(folder, file), bytes, { flag: "wx" });
  return { file, bytes: bytes.length };
}

async function lookup(category) {
  const query = search(category);
  const metadata = await request(query, 2000000, "application/json");
  const result = JSON.parse(metadata.toString());
  return { query, bytes: metadata.length, result };
}
const first = await lookup(false);
const fallback =
  first.result.error?.code === "cirrussearch-too-busy-error" ||
  (first.result.batchcomplete === true && !first.result.query?.pages?.length);
if (fallback) await pause(1500);
const { query, bytes, result } = fallback ? await lookup(true) : first;
assert(
  !result.error && (Array.isArray(result.query?.pages) || result.batchcomplete === true),
  "Commons query failed " + (result.error?.code ?? "unexpected response"),
);
const pages = result.query?.pages ?? [];
const ranked = select(pages);
mkdirSync(folder);
const views = ranked.slice(0, 6);
if (values.download) {
  for (const [i, item] of views.entries()) {
    try {
      Object.assign(item, await download(item, i));
    } catch (error) {
      item.error = String(error);
      if (/HTTP (429|403|5\d\d)/.test(item.error)) break;
    }
  }
}
const report = {
  site,
  query: query.href,
  metadataBytes: bytes + (fallback ? first.bytes : 0),
  fallback,
  found: pages.length,
  eligible: ranked.length,
  views,
  alternates: ranked.slice(views.length),
};
writeFileSync(join(folder, "photos.json"), JSON.stringify(report, null, 2) + "\n", { flag: "wx" });
console.log(
  pages.length,
  "results,",
  ranked.length,
  "eligible,",
  views.length,
  "for visual review",
);
