#!/usr/bin/env node
// IndexNow URL submission for nextgridit.com (Bing, Yandex, Seznam, Naver).
// The key is public by design: it only authorizes URL submissions for this host.
// Usage:
//   npm run indexnow -- --dry-run            # print the payload, send nothing
//   npm run indexnow                          # submit every live sitemap URL
//   npm run indexnow -- out/sitemap.xml       # submit URLs from a local sitemap
//   npm run indexnow -- https://...sitemap.xml
//   npm run indexnow -- https://www.nextgridit.com/services/  # explicit URLs only
import { readFileSync } from "node:fs";
import path from "node:path";

const HOST = "www.nextgridit.com";
const CANONICAL_ORIGIN = "https://www.nextgridit.com";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const KEY_FILE = "public/8348f9f0ce8b2b55e177861a87b9dff9.txt";
const MAX_URLS = 10000;

function fail(message) {
  console.error(`IndexNow: ${message}`);
  process.exit(1);
}

// The key file must be self-consistent before anything is submitted.
const key = readFileSync(path.resolve(KEY_FILE), "utf8").trim();
if (!/^[0-9a-f]{32}$/.test(key)) {
  fail("key file content is not a 32-character hex key.");
}
if (path.basename(KEY_FILE) !== `${key}.txt`) {
  fail("key file name does not match its content.");
}
const keyLocation = `${CANONICAL_ORIGIN}/${key}.txt`;

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const rest = args.filter((arg) => arg !== "--dry-run");
const sitemapArgs = rest.filter((arg) => arg.endsWith(".xml"));
const urlArgs = rest.filter(
  (arg) => /^https?:\/\//.test(arg) && !arg.endsWith(".xml"),
);

let urls;
if (urlArgs.length > 0) {
  urls = urlArgs;
} else {
  const sitemap = sitemapArgs.at(-1) ?? `${CANONICAL_ORIGIN}/sitemap.xml`;
  let xml;
  if (/^https?:\/\//.test(sitemap)) {
    const response = await fetch(sitemap, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) {
      fail(`could not read sitemap ${sitemap} (HTTP ${response.status}).`);
    }
    xml = await response.text();
  } else {
    xml = readFileSync(path.resolve(sitemap), "utf8");
  }
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  if (urls.length === 0) {
    fail(`no URLs found in sitemap ${sitemap}.`);
  }
}

// Filter to the canonical host, dedupe, and cap the protocol limit.
const unique = [
  ...new Set(urls.filter((url) => url.startsWith(`${CANONICAL_ORIGIN}/`))),
];
const dropped = urls.length - unique.length;
const urlList = unique.slice(0, MAX_URLS);
if (urlList.length === 0) {
  fail("no canonical https://www.nextgridit.com URLs to submit.");
}
if (dropped > 0) {
  console.log(
    `IndexNow: filtered ${dropped} off-host or duplicate URL(s).`,
  );
}
if (unique.length > MAX_URLS) {
  console.log(
    `IndexNow: capped at ${MAX_URLS} URLs (${unique.length - MAX_URLS} not submitted).`,
  );
}

const payload = { host: HOST, key, keyLocation, urlList };

if (dryRun) {
  console.log(`IndexNow dry run: ${urlList.length} URL(s) would be submitted.`);
  console.log(JSON.stringify(payload, null, 2));
  process.exit(0);
}

const response = await fetch(ENDPOINT, {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify(payload),
  signal: AbortSignal.timeout(30000),
});
const body = await response.text();
console.log(`IndexNow responded ${response.status}: ${body}`);
if (!response.ok) {
  process.exit(1);
}
console.log(`IndexNow: submitted ${urlList.length} URL(s).`);
