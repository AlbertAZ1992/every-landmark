import assert from "node:assert/strict";

export function userAgent() {
  const value = process.env.EVERYLANDMARK_CONTACT?.trim();
  const help = "Set EVERYLANDMARK_CONTACT to your public HTTPS contact page or work offline";
  assert(value && URL.canParse(value), help);
  const url = new URL(value);
  assert(url.protocol === "https:" && !url.username && !url.password, help);
  assert(!url.search && !url.hash && !/[()\\]/.test(url.href), help);
  return `EveryLandmark/1.0 (+${url.href})`;
}
