import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const output = path.resolve("out");
const origin = "https://www.nextgridit.com";
function filesIn(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? filesIn(file) : [file];
  });
}
const pages = filesIn(output).filter((file) => file.endsWith(".html"));
const anchors = new Map(
  pages.map((file) => [
    file,
    new Set(
      [...readFileSync(file, "utf8").matchAll(/\bid="([^"]*)"/g)].map(
        (match) => match[1],
      ),
    ),
  ]),
);
function resolvePage(url) {
  const target = path.join(output, decodeURIComponent(url.pathname));
  return path.extname(target) ? target : path.join(target, "index.html");
}
const errors = [];
let links = 0;
let schemas = 0;
const indexable = new Map();
const incoming = new Set();
const titles = new Map();
const descriptions = new Map();
function attributes(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [
      key.toLowerCase(),
      value,
    ]),
  );
}
for (const file of pages) {
  if (
    file === path.join(output, "404.html") ||
    file === path.join(output, "404", "index.html") ||
    file.includes(`${path.sep}_not-found${path.sep}`)
  )
    continue;
  const html = readFileSync(file, "utf8");
  const relative = path
    .relative(output, file)
    .replaceAll(path.sep, "/")
    .replace(/index\.html$/, "");
  const pageUrl = new URL(`/${relative}`, origin);
  indexable.set(pageUrl.href, file);
  const title = [...html.matchAll(/<title>([\s\S]*?)<\/title>/g)];
  if (title.length !== 1 || !title[0][1].trim())
    errors.push(`${relative}: missing or duplicated title`);
  else {
    const value = title[0][1];
    if (!value.includes("NextGridIT"))
      errors.push(`${relative}: title lacks business identity`);
    if (titles.has(value))
      errors.push(`${relative}: duplicate title with ${titles.get(value)}`);
    titles.set(value, relative);
  }
  const meta = [...html.matchAll(/<meta\b[^>]*>/g)].map(([tag]) =>
    attributes(tag),
  );
  const description = meta.filter((tag) => tag.name === "description");
  if (description.length !== 1 || !description[0].content?.trim())
    errors.push(`${relative}: missing or duplicated description`);
  else {
    const value = description[0].content;
    if (descriptions.has(value))
      errors.push(
        `${relative}: duplicate description with ${descriptions.get(value)}`,
      );
    descriptions.set(value, relative);
  }
  if (
    meta.some(
      (tag) =>
        /^(robots|googlebot)$/i.test(tag.name ?? "") &&
        /noindex/i.test(tag.content ?? ""),
    )
  )
    errors.push(`${relative}: unexpected noindex`);
  const canonical = [...html.matchAll(/<link\b[^>]*>/g)]
    .map(([tag]) => attributes(tag))
    .filter((tag) => tag.rel === "canonical");
  if (canonical.length !== 1 || canonical[0].href !== pageUrl.href)
    errors.push(`${relative}: expected self-canonical ${pageUrl.href}`);
  const googlebot = meta.find((tag) => tag.name === "googlebot");
  if (!googlebot?.content?.includes("max-image-preview:large"))
    errors.push(`${relative}: large image previews not permitted`);
  const image = meta.find((tag) => tag.property === "og:image");
  if (
    !image?.content ||
    !existsSync(resolvePage(new URL(image.content, origin)))
  )
    errors.push(`${relative}: missing social image asset`);
  const ogUrl = meta.find((tag) => tag.property === "og:url");
  if (ogUrl?.content !== pageUrl.href)
    errors.push(`${relative}: Open Graph URL disagrees with canonical`);
  const structuredData = [
    ...html.matchAll(
      /<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
    ),
  ];
  if (!structuredData.length)
    errors.push(`${relative}: no structured data in initial HTML`);
  for (const [, json] of structuredData) {
    try {
      const schema = JSON.parse(json);
      if (!schema["@context"] || !schema["@type"])
        errors.push(`${relative}: incomplete schema`);
      if (schema["@type"] === "Article") {
        if (
          meta.find((tag) => tag.property === "og:type")?.content !== "article"
        )
          errors.push(`${relative}: article Open Graph type is missing`);
        if (
          meta.find((tag) => tag.property === "article:published_time")
            ?.content !== schema.datePublished
        )
          errors.push(`${relative}: article publication dates disagree`);
        if (
          meta.find((tag) => tag.property === "article:modified_time")
            ?.content !== schema.dateModified
        )
          errors.push(`${relative}: article modification dates disagree`);
      }
      schemas += 1;
    } catch {
      errors.push(`${relative}: invalid JSON-LD`);
    }
  }
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
    if (!("alt" in attributes(tag)))
      errors.push(`${relative}: image missing alternative text`);
  }
  const headings = [...html.matchAll(/<h1(?:\s|>)/g)].length;
  if (headings !== 1)
    errors.push(`${relative}: expected one h1, found ${headings}`);
  // These patterns inspect the quoted attributes produced by the Next.js HTML export.
  for (const match of html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)) {
    const url = new URL(match[1].replaceAll("&amp;", "&"), pageUrl);
    if (url.origin !== origin) continue;
    links += 1;
    if (url.pathname !== pageUrl.pathname)
      incoming.add(new URL(url.pathname, origin).href);
    const target = resolvePage(url);
    if (anchors.has(target) && !url.pathname.endsWith("/"))
      errors.push(
        `${relative}: noncanonical internal page link ${url.pathname}`,
      );
    if (!existsSync(target))
      errors.push(`${relative}: missing target ${url.pathname}`);
    else if (
      url.hash &&
      anchors.has(target) &&
      !anchors.get(target).has(decodeURIComponent(url.hash.slice(1)))
    ) {
      errors.push(`${relative}: missing anchor ${url.pathname}${url.hash}`);
    }
  }
}
const sitemap = readFileSync(path.join(output, "sitemap.xml"), "utf8");
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)];
const sitemapUrls = new Set(locations.map(([, url]) => url));
if (sitemapUrls.size !== locations.length)
  errors.push("Sitemap: duplicate URLs");
for (const location of sitemapUrls) {
  if (!indexable.has(location))
    errors.push(`Sitemap: not a canonical indexable page ${location}`);
}
for (const url of indexable.keys()) {
  if (!sitemapUrls.has(url))
    errors.push(`Sitemap: missing canonical page ${url}`);
  if (url !== `${origin}/` && !incoming.has(url))
    errors.push(`Orphan page: ${url}`);
}
const robots = readFileSync(path.join(output, "robots.txt"), "utf8");
if (!robots.includes(`Sitemap: ${origin}/sitemap.xml`))
  errors.push("Robots: incorrect sitemap URL");
// IndexNow key file must be exported verbatim: exactly one 32-hex .txt file
// whose name matches its own content.
const keyFilePattern = /^[0-9a-f]{32}\.txt$/;
const exportedKeyFiles = readdirSync(output).filter((name) =>
  keyFilePattern.test(name),
);
if (exportedKeyFiles.length !== 1) {
  errors.push(
    `IndexNow: expected exactly one key file in the export, found ${exportedKeyFiles.length}`,
  );
} else {
  const exportedKey = exportedKeyFiles[0].slice(0, -4);
  const exportedContent = readFileSync(
    path.join(output, exportedKeyFiles[0]),
    "utf8",
  ).trim();
  if (exportedContent !== exportedKey)
    errors.push("IndexNow: key file content does not match its name");
}
// R-841: the public Microsoft Bookings page is retired (Ben's standing
// no-anonymous-booking decision). No exported surface — HTML, markdown, or
// text — may reference the bookings host again.
const bookingsFiles = filesIn(output).filter(
  (file) =>
    !file.endsWith(".pdf") &&
    readFileSync(file, "utf8").includes("bookings.cloud.microsoft"),
);
for (const file of bookingsFiles) {
  errors.push(
    `bookings: ${path.relative(output, file)} still references bookings.cloud.microsoft`,
  );
}

// llmstxt.org v2.1 page markdown alternates: [generated file, source page].
const pageAlternates = [["contact.md", "/contact/"]];
const llmsArtifacts = [
  "llms.txt",
  "llms-full.txt",
  ...pageAlternates.map(([alternate]) => alternate),
  ...(existsSync(path.join(output, "llms"))
    ? filesIn(path.join(output, "llms")).map((file) => path.relative(output, file))
    : []),
];
for (const name of llmsArtifacts) {
  const content = readFileSync(path.join(output, name), "utf8");
  for (const [url] of content.matchAll(
    /https:\/\/www\.nextgridit\.com\/[^\s)<>]*/g,
  )) {
    if (url.startsWith(`${origin}/llms`)) {
      // Generated llms files link each other; validate them as files in the
      // export rather than sitemap entries (agent files, not search pages).
      const target = path.join(output, decodeURIComponent(new URL(url).pathname));
      if (!existsSync(target)) errors.push(`${name}: missing llms file ${url}`);
    } else {
      // Fragment links target a section of an indexable page. Validate the
      // page first, then confirm the rendered HTML actually carries that id
      // so an anchor in llms copy cannot drift from the page.
      const [pageUrl, fragment] = url.split("#");
      const target = indexable.get(pageUrl);
      if (!target) {
        errors.push(`${name}: stale page URL ${url}`);
      } else if (
        fragment &&
        !readFileSync(target, "utf8").includes(
          `id="${decodeURIComponent(fragment)}"`,
        )
      ) {
        errors.push(`${name}: missing page anchor ${url}`);
      }
    }
  }
}
// R-840 item 3: the reverse direction. The loop above proves every URL the
// llms artifacts name resolves to a real page; this proves every sitemap page
// an AI agent would act on is actually named by llms.txt or llms-full.txt —
// so a new revenue page cannot ship invisible to the agent surface. The
// unit suite guards sitemap-to-surface drift from the source side
// (tests/llms-generate.test.ts); this guards the emitted export, so a
// generated-but-stale artifact still fails the build.
const agentClasses = [
  "/services/",
  "/industries/",
  "/service-areas/",
  "/guides/",
  "/pricing/",
  "/contact/",
  "/about/",
  "/products/",
];
const surfaceUrls = new Set(
  ["llms.txt", "llms-full.txt"].flatMap((name) =>
    [
      ...readFileSync(path.join(output, name), "utf8").matchAll(
        /https:\/\/www\.nextgridit\.com\/[^\s)<>]*/g,
      ),
    ].map(([match]) => match.split("#")[0]),
  ),
);
for (const location of sitemapUrls) {
  const pathname = new URL(location).pathname;
  if (!agentClasses.some((prefix) => pathname.startsWith(prefix))) continue;
  if (!surfaceUrls.has(location))
    errors.push(
      `llms surface: agent-relevant page unreachable from llms.txt/llms-full.txt: ${location}`,
    );
}

// llmstxt.org v2.1: every generated page alternate must be linked from its
// page head (rel="alternate" type="text/markdown") or it is undiscoverable.
// Next resolves the href against metadataBase, so accept the absolute form.
for (const [alternate, page] of pageAlternates) {
  const html = readFileSync(path.join(output, page, "index.html"), "utf8");
  const linked = [...html.matchAll(/<link\b[^>]*>/g)]
    .filter(([tag]) => tag.includes('rel="alternate"'))
    .some(
      ([tag]) =>
        tag.includes('type="text/markdown"') &&
        (tag.includes(`href="/${alternate}"`) || tag.includes(`href="${origin}/${alternate}"`)),
    );
  if (!linked) errors.push(`${page}: missing markdown alternate link to /${alternate}`);
}
const headerRules = new Map();
let headerPath;
for (const line of readFileSync(path.join(output, "_headers"), "utf8").split(
  /\r?\n/,
)) {
  if (line.startsWith("/")) {
    headerPath = line.trim();
    headerRules.set(headerPath, new Map());
  } else {
    const match = /^\s+([^:]+):\s*(.*)$/.exec(line);
    if (match && headerPath)
      headerRules.get(headerPath).set(match[1].toLowerCase(), match[2]);
  }
}
const policyPdfs = filesIn(path.join(output, "policy-starter-kit")).filter(
  (file) => file.endsWith(".pdf"),
);
for (const pdf of policyPdfs) {
  const pdfPath = `/${path.relative(output, pdf).replaceAll(path.sep, "/")}`;
  const link = headerRules.get(pdfPath)?.get("link");
  const canonical = /^<([^>]+)>; rel="canonical"$/.exec(link ?? "")?.[1];
  if (!canonical || !indexable.has(canonical))
    errors.push(`${pdfPath}: missing canonical response header`);
  else {
    const html = readFileSync(indexable.get(canonical), "utf8");
    if (!html.includes(`href="${pdfPath}"`))
      errors.push(`${pdfPath}: canonical page does not offer this download`);
  }
}
assert.deepEqual(errors, [], errors.join("\n"));
console.log(
  `Export check passed: ${pages.length} HTML files, ${links} internal links, ${locations.length} sitemap URLs, ${schemas} JSON-LD blocks, ${policyPdfs.length} PDF canonicals.`,
);
