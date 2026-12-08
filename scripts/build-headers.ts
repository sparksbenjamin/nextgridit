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

// R-116: a content security policy per exported route, carrying the sha256 of
// that route's own inline scripts. The union across the export is 1,171 hashes
// and a 63 KB header value, and Next's RSC payload differs per page, so one
// policy cannot serve every route. Cloudflare emits every matching rule and
// browsers intersect them, which is why the catch-all section in public/_headers
// carries no script directive: a hash list there would be enforced on top of
// each route's own list and block that route's inline scripts.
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

const baseHeaders = readFileSync(
  path.resolve("public/_headers"),
  "utf8",
).trimEnd();

const htmlPages = htmlFiles(path.resolve("out"));
const routeSections: string[] = [];
for (const file of htmlPages) {
  const route = routeFor(file);
  // An unknown path is served the 404 document at a path that matches no route
  // section, so a policy here would never be selected. The catch-all section
  // still gives it frame-ancestors, object-src, base-uri and form-action.
  if (route === "/404.html") continue;
  const hashes = inlineScriptHashes(readFileSync(file, "utf8"));
  assert(
    hashes.length > 0,
    `${route} has no inline scripts, so only the catch-all policy would apply`,
  );
  routeSections.push(`${route}\n  Content-Security-Policy: ${policyFor(hashes)}`);
}

assert(
  routeSections.length === htmlPages.length - 1,
  `${routeSections.length} routes carry a policy but ${htmlPages.length} HTML pages were exported (only the 404 document is served from a path that matches no route)`,
);

const policyHeaders = [...canonicals]
  .map(([pdf, canonical]) => `${pdf}\n  Link: <${canonical}>; rel="canonical"`)
  .join("\n\n");

writeFileSync(
  path.resolve("out/_headers"),
  `${baseHeaders}\n\n${policyHeaders}\n\n${routeSections.join("\n\n")}\n`,
);
console.log(
  `Generated canonical response headers for ${canonicals.size} policy PDFs and per-route CSP for ${routeSections.length} routes.`,
);
