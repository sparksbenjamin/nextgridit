import assert from "node:assert/strict";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { getAllPolicies } from "../src/lib/policies";
import { siteConfig } from "../src/lib/site-data";

// Derive PDF canonicals from the same published content as the HTML pages.
const canonicals = new Map<string, string>();
for (const policy of getAllPolicies()) {
  if (!policy.pdf) continue;
  const pdf = new URL(policy.pdf, siteConfig.url);
  if (pdf.origin !== siteConfig.url) continue;
  assert(
    !canonicals.has(pdf.pathname),
    `Multiple policies use ${pdf.pathname}`,
  );
  canonicals.set(
    pdf.pathname,
    `${siteConfig.url}/resources/policy-starter-kit/${policy.slug}/`,
  );
}
const baseHeaders = readFileSync(
  path.resolve("public/_headers"),
  "utf8",
).trimEnd();
const policyHeaders = [...canonicals]
  .map(([pdf, canonical]) => `${pdf}\n  Link: <${canonical}>; rel="canonical"`)
  .join("\n\n");
const builtHeaders = `${baseHeaders}\n\n${policyHeaders}\n`;
writeFileSync(path.resolve("out/_headers"), builtHeaders);

// R-116: Cloudflare Pages limits a _headers file to 100 rules and 2,000
// characters per line and rejects an over-limit file silently, which is how an
// earlier per-route attempt shipped and never served a header. The policy now
// lives in the Worker, so these assertions keep _headers at the size the host
// accepts.
const ruleLines = builtHeaders
  .split("\n")
  .filter((line) => line.trim() !== "" && !line.startsWith(" ") && !line.startsWith("#"));
assert(
  ruleLines.length <= 100,
  `out/_headers has ${ruleLines.length} rules; Cloudflare Pages accepts at most 100`,
);
const longest = Math.max(...builtHeaders.split("\n").map((line) => line.length));
assert(
  longest <= 2000,
  `out/_headers has a ${longest}-character line; Cloudflare Pages accepts at most 2000`,
);

// Route → Content-Security-Policy for the Worker to attach to the HTML response.
// Next ships its RSC payload inline and per route, so the union of all hashes is
// 1,171 values and a 63 KB header; each route carries only its own.
const ANALYTICS = "https://fw-cdn.com";

function htmlFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(full));
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out.sort();
}

function routeFor(file: string): string {
  const relative = path
    .relative(path.resolve("out"), file)
    .split(path.sep)
    .join("/");
  if (relative === "index.html") return "/";
  if (relative.endsWith("/index.html")) {
    return `/${relative.slice(0, -"index.html".length)}`;
  }
  return `/${relative}`;
}

function inlineScriptHashes(html: string): string[] {
  const hashes: string[] = [];
  const pattern = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) !== null) {
    const [, attrs, body] = match;
    // Structured data is not executable and needs no hash.
    if (/application\/ld\+json/.test(attrs)) continue;
    const hash = createHash("sha256").update(body, "utf8").digest("base64");
    if (!hashes.includes(hash)) hashes.push(hash);
  }
  return hashes;
}

function policyFor(hashes: string[]): string {
  const scriptSrc = [
    "'self'",
    ANALYTICS,
    ...hashes.map((hash) => `'sha256-${hash}'`),
  ];
  return [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "media-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

// Unknown paths are served the 404 document at a path no route matches, so the
// fallback deliberately carries no script or default directive: a hash list
// that does not match an arbitrary unknown route would only break it.
const fallbackPolicy =
  "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'";

const routes: Record<string, string> = {};
const htmlPages = htmlFiles(path.resolve("out"));
for (const file of htmlPages) {
  const route = routeFor(file);
  if (route === "/404.html") continue;
  const hashes = inlineScriptHashes(readFileSync(file, "utf8"));
  assert(
    hashes.length > 0,
    `${route} has no inline scripts, so only the fallback policy would apply`,
  );
  routes[route] = policyFor(hashes);
}
assert(
  Object.keys(routes).length === htmlPages.length - 1,
  `${Object.keys(routes).length} routes carry a policy but ${htmlPages.length} HTML pages were exported`,
);

writeFileSync(
  path.resolve("out/_csp-manifest.json"),
  `${JSON.stringify({ fallback: fallbackPolicy, routes }, null, 0)}\n`,
);

console.log(
  `Generated canonical response headers for ${canonicals.size} policy PDFs (${ruleLines.length} rules, longest line ${longest}) and a CSP manifest for ${Object.keys(routes).length} routes.`,
);
