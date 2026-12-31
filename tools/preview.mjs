import { createServer } from "node:http";
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";

const mime = new Map(
  Object.entries({
    ".md": "text/plain; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript",
    ".css": "text/css",
    ".xml": "application/xml; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".json": "application/json",
    ".zip": "application/zip",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".glb": "model/gltf-binary",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
  }),
);

export function routes() {
  const files = new Map();
  const dist = resolve("site/out");
  for (const entry of readdirSync(dist, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !mime.has(extname(entry.name))) continue;
    const path = join(entry.parentPath, entry.name);
    const url = "/" + relative(dist, path);
    files.set(url, path);
    if (url.includes("[")) files.set(encodeURI(url), path);
    if (entry.name === "index.html") files.set(url.slice(0, -10), path);
  }
  return files;
}

export function allowed(req, port) {
  if (!["GET", "HEAD"].includes(req.method)) return false;
  const host = "127.0.0.1:" + port;
  if (req.headers.host !== host) return false;
  const origin = req.headers.origin;
  if (origin && origin !== "http://" + host) return false;
  return (
    !["cross-site", "same-site"].includes(req.headers["sec-fetch-site"]) ||
    (req.headers["sec-fetch-mode"] === "navigate" && req.headers["sec-fetch-dest"] === "document")
  );
}

export function previewLookup(prefix, readExport = routes) {
  let assets = readExport();
  return (url) => {
    if (!url.startsWith(prefix + "/")) return undefined;
    const path = url.slice(prefix.length).split("?")[0];
    if (path.endsWith("/") || path.endsWith(".html")) assets = readExport();
    return assets.get(path);
  };
}

function start() {
  const port = Number(process.env.PREVIEW_PORT ?? 3198);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error("Invalid preview port");
  const prefix = process.env.SITE_BASE_PATH ?? "";
  const lookup = previewLookup(prefix);
  createServer((req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    if (!allowed(req, port)) return res.writeHead(403).end();
    try {
      const path = lookup(req.url);
      if (!path) return res.writeHead(404).end();
      const content = readFileSync(path);
      res.setHeader("Content-Type", mime.get(extname(path)));
      res.setHeader("Content-Length", content.length);
      res.end(req.method === "HEAD" ? undefined : content);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      res.writeHead(404).end();
    }
  }).listen(port, "127.0.0.1", () =>
    console.log("http://127.0.0.1:" + port + prefix + "/", "Model library"),
  );
}
const script = process.argv[1];
if (script && existsSync(script) && import.meta.filename === realpathSync(script)) start();
