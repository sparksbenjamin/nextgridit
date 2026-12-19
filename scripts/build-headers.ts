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

// R-830: HTML documents, the llms text surfaces and the robots/IndexNow files
// are served straight from the asset layer, so every header the Worker used
// to add at request time now has to come from this file. Assert each rule
// exists here, in the same run that writes the file, so a missing rule fails
// the build instead of shipping a silently untyped site.
for (const [name, needle] of [
  ["describedby Link rule", 'Link: </llms.txt>; rel="describedby"'],
  ["site-wide CSP rule", "Content-Security-Policy: frame-ancestors 'none'"],
  ["root HTML charset rule", "/\n  Content-Type: text/html; charset=utf-8"],
  ["page HTML charset rule", "/*/\n  Content-Type: text/html; charset=utf-8"],
  ["llms.txt charset rule", "/llms.txt\n  Content-Type: text/plain; charset=utf-8"],
  ["llms-full charset rule", "/llms-full.txt\n  Content-Type: text/plain; charset=utf-8"],
  ["robots charset rule", "/robots.txt\n  Content-Type: text/plain; charset=utf-8"],
  ["markdown charset rule", "/*.md\n  Content-Type: text/markdown; charset=utf-8"],
  ["workers.dev noindex rule", "https://:version.:subdomain.workers.dev/*"],
  ["workers.dev noindex header", "X-Robots-Tag: noindex, nofollow"],
] as const) {
  assert.ok(builtHeaders.includes(needle), `out/_headers is missing the ${name}`);
}
// The production hosts must never match an X-Robots-Tag rule: the only
// absolute-URL rule in the file is the workers.dev preview noindex.
for (const line of builtHeaders.split("\n")) {
  if (line.startsWith("https://")) {
    assert.match(
      line,
      /^https:\/\/:version\.:subdomain\.workers\.dev\/\*$/,
      `unexpected absolute-URL rule in out/_headers: ${line}`,
    );
  }
}

// Cloudflare limits a _headers file to 100 rules and 2,000 characters per
// line and rejects an over-limit file silently — which is how R-116's
// per-route header attempt shipped and served nothing. These assertions keep
// _headers at the size the host accepts.
const ruleLines = builtHeaders
  .split("\n")
  .filter((line) => line.trim() !== "" && !line.startsWith(" ") && !line.startsWith("#"));
assert(
  ruleLines.length <= 100,
  `out/_headers has ${ruleLines.length} rules; Cloudflare accepts at most 100`,
);
const longest = Math.max(...builtHeaders.split("\n").map((line) => line.length));
assert(
  longest <= 2000,
  `out/_headers has a ${longest}-character line; Cloudflare accepts at most 2000`,
);

// R-116 → R-830: the per-route Content-Security-Policy is baked into each
// exported page as <meta http-equiv="Content-Security-Policy"> at build time,
// because the pages are served by the asset layer, not the Worker. Next ships
// its RSC payload inline and per route, so each page carries only its own
// script hashes. Edge-injected by Cloudflare on every real response; the
// local preview does not show it, so it has to be named from the live
// inventory (R-121).
const EDGE_BEACON = "https://static.cloudflareinsights.com";
// The beacon POSTs its RUM payload cross-origin, not to 'self'.
const EDGE_BEACON_ENDPOINT = "https://cloudflareinsights.com";

function htmlFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(full));
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out.sort();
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
    EDGE_BEACON,
    ...hashes.map((hash) => `'sha256-${hash}'`),
  ];
  return [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "media-src 'self'",
    `connect-src 'self' ${EDGE_BEACON_ENDPOINT}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

// The meta element cannot carry frame-ancestors (the HTML spec ignores it
// there), so that directive lives in the site-wide _headers CSP rule instead.
function metaPolicyFor(hashes: string[]): string {
  return policyFor(hashes)
    .split("; ")
    .filter((directive) => !directive.startsWith("frame-ancestors"))
    .join("; ");
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

const htmlPages = htmlFiles(path.resolve("out"));
assert.ok(htmlPages.length > 0, "no HTML pages were exported");

for (const file of htmlPages) {
  const html = readFileSync(file, "utf8");
  const hashes = inlineScriptHashes(html);
  assert(
    hashes.length > 0,
    `${file} has no inline scripts, so no per-page policy can be computed`,
  );
  const policy = metaPolicyFor(hashes);
  // Assert the shape of every generated policy here, in the same run that
  // writes it, so a missing directive or a wildcard host cannot reach a
  // deploy. (A unit test cannot do this: `npm run check` runs the tests
  // before the build, so it would read the previous export.)
  assert.match(policy, /object-src 'none'/, `${file} object-src`);
  assert.match(policy, /base-uri 'self'/, `${file} base-uri`);
  assert.match(policy, /form-action 'self'/, `${file} form-action`);
  assert.match(
    policy,
    new RegExp(`script-src 'self' ${EDGE_BEACON} 'sha256-`),
    `${file} names the script origin exactly`,
  );
  assert.match(
    policy,
    new RegExp(`connect-src 'self' ${EDGE_BEACON_ENDPOINT}`),
    `${file} names the RUM endpoint`,
  );
  assert.ok(!policy.includes("unsafe-eval"), `${file} has no unsafe-eval`);
  assert.ok(!/https:\/\/\*/.test(policy), `${file} names no wildcard host`);
  assert.ok(
    !policy.includes("frame-ancestors"),
    `${file} meta policy carries no frame-ancestors`,
  );

  const meta = `<meta http-equiv="Content-Security-Policy" content="${escapeAttribute(policy)}">`;
  const headIndex = html.indexOf("<head>");
  assert.ok(headIndex >= 0, `${file} has no <head> element`);
  const inserted = html.slice(0, headIndex + 6) + meta + html.slice(headIndex + 6);
  // The meta tag must precede any script in the document, or a script could
  // run before the policy applies.
  const metaIndex = inserted.indexOf(meta);
  const firstScript = inserted.indexOf("<script");
  assert.ok(
    firstScript < 0 || metaIndex < firstScript,
    `${file}: CSP meta must precede the first script`,
  );
  assert.strictEqual(
    inserted.indexOf(meta),
    inserted.lastIndexOf(meta),
    `${file} carries exactly one CSP meta`,
  );
  writeFileSync(file, inserted);
}

console.log(
  `Generated canonical response headers for ${canonicals.size} policy PDFs (${ruleLines.length} rules, longest line ${longest}) and baked a per-page CSP meta policy into ${htmlPages.length} HTML pages.`,
);
