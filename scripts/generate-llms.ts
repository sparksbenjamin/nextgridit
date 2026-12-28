import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { getAllGuides } from "../src/lib/guides";
import { getAllPolicies } from "../src/lib/policies";
import {
  formatFixListDate,
  getFixListEditions,
} from "../src/lib/fix-list";
import {
  caseStudies,
  industries,
  locations,
  services,
  siteConfig,
  technologyCatalog,
} from "../src/lib/site-data";

// Generates the llms.txt surface from two sources so it can never drift from
// the site: prose lives in content/llms/**.md (Ben's v2 draft, split by topic)
// and every service/technology/service-area URL is generated from site-data
// slugs at build time. Output (gitignored, regenerated on every build):
//   public/llms.txt          - concise index (1-2 screens)
//   public/llms-full.txt     - concatenation of the /llms/ tree
//   public/llms/*.md         - topic files, one per file below
//   public/<page>.md         - markdown page alternates (llmstxt.org v2.1)
//
// To add a service: add it to site-data services AND create
// content/llms/services/<slug>.md - the build fails until both exist.

type ServiceRef = { slug: string };

type StartHere = { heading: string; lines: string[] };

type MarkdownSource = {
  file: string;
  title: string;
  summary: string;
  body: string;
  serviceOrder: string[] | null;
  startHere: StartHere | null;
};

const TOPIC_ORDER = [
  "about.md",
  "ai-policy.md",
  "aegis-waf.md",
  "technologies.md",
  "industries.md",
  "service-areas.md",
  "guides-and-resources.md",
  "fix-list.md",
  "process-and-fit.md",
  "contact-and-intake.md",
] as const;

// Index sections; services get their own section between the first and last.
// extraLines appends generator-owned metadata bullets to a section: the
// Base URL and Full version pointers are standard Reference bullets, not
// standalone lines outside the section structure.
const INDEX_SECTIONS: Array<{
  heading: string;
  topics: string[];
  extraLines?: () => string[];
}> = [
  { heading: "Company and policy", topics: ["about.md", "ai-policy.md"] },
  {
    heading: "Reference",
    topics: [
      "aegis-waf.md",
      "technologies.md",
      "industries.md",
      "service-areas.md",
      "guides-and-resources.md",
      "fix-list.md",
      "process-and-fit.md",
    ],
    extraLines: () => [
      `- Base URL: ${siteConfig.url}/ — [Full version](${siteConfig.url}/llms-full.txt): every topic file in this index concatenated into a single fetch.`,
    ],
  },
  {
    heading: "Contact",
    topics: ["contact-and-intake.md"],
    // Ben, 2026-12-07: the channel is live. Emitted from site config rather
    // than hand-copied into prose so the URL cannot drift.
    extraLines: () => [`- NextGridIT on YouTube: ${siteConfig.youtube}`],
  },
];

// Markdown page alternates (llmstxt.org v2.1): a clean .md version of a page,
// served at the page URL with .md appended and linked from the page head.
// check-export fails the build if the page does not link its alternate.
export const PAGE_ALTERNATES = [
  { source: "pages/contact.md", output: "contact.md" },
] as const;

// R-766: per-product twins. The products topic (content/llms/aegis-waf.md)
// already carries one section per product; the generator splits those sections
// so an agent can fetch one product without reading the whole portfolio. Aegis
// WAF's section is the only one whose slug matches that topic file, so its
// twin is the topic itself and no duplicate is written.
export const PRODUCT_TWINS = [
  { slug: "aegis-ssh-mcp", heading: "Aegis SSH-MCP" },
  { slug: "aegis-api-mcp", heading: "Aegis API-MCP" },
  { slug: "dns-blocking", heading: "DNS Blocking" },
  { slug: "aegis-dns", heading: "Aegis DNS" },
  { slug: "aegis-ai-dlp", heading: "Aegis AI DLP" },
  { slug: "exposure-intelligence", heading: "Exposure Intelligence" },
  { slug: "exploit-detections", heading: "Exploit Detections" },
] as const;

const PRODUCT_TOPIC = "aegis-waf.md";

const CONTENT_DIR = "content/llms";

function readMarkdown(file: string): MarkdownSource {
  const parsed = matter(
    readFileSync(path.resolve(CONTENT_DIR, file), "utf8"),
  );
  const title = String(parsed.data.title ?? "");
  const summary = String(parsed.data.summary ?? "");
  if (!title || !summary) {
    throw new Error(`llms: ${file} is missing frontmatter title or summary.`);
  }
  const order = parsed.data.service_order;
  // R-840 item 1: a content-owned "Start here" section for llms.txt. The
  // heading and lines live in index.md frontmatter (start_here) so editorial
  // changes stay content-only; the generator only validates the shape and
  // emits the section near the top of the index.
  const rawStartHere = parsed.data.start_here;
  let startHere: StartHere | null = null;
  if (rawStartHere !== undefined && rawStartHere !== null) {
    if (
      typeof rawStartHere !== "object" ||
      typeof rawStartHere.heading !== "string" ||
      !rawStartHere.heading.trim() ||
      !Array.isArray(rawStartHere.lines) ||
      rawStartHere.lines.length === 0 ||
      rawStartHere.lines.some((line: unknown) => typeof line !== "string" || !line.trim())
    ) {
      throw new Error(
        "llms: index.md start_here must be { heading: string, lines: string[] } with a non-empty heading and at least one non-empty line.",
      );
    }
    startHere = { heading: rawStartHere.heading, lines: rawStartHere.lines };
  }
  return {
    file,
    title,
    summary,
    body: parsed.content.trim(),
    serviceOrder: Array.isArray(order) ? order.map(String) : null,
    startHere,
  };
}

function readServiceSources(): Map<string, MarkdownSource> {
  const dir = path.resolve(CONTENT_DIR, "services");
  const sources = new Map<string, MarkdownSource>();
  for (const entry of readdirSync(dir).sort()) {
    if (!entry.endsWith(".md")) continue;
    sources.set(entry.replace(/\.md$/, ""), readMarkdown(path.join("services", entry)));
  }
  return sources;
}

function validateServiceCoverage(
  serviceList: ServiceRef[],
  sources: Map<string, MarkdownSource>,
) {
  const missing = serviceList
    .filter((service) => !sources.has(service.slug))
    .map((service) => service.slug);
  if (missing.length) {
    throw new Error(
      `llms: site services without a content/llms/services/<slug>.md source: ${missing.join(", ")}. Add the prose source so llms stays current with the site.`,
    );
  }
  const known = new Set(serviceList.map((service) => service.slug));
  const orphans = [...sources.keys()].filter((slug) => !known.has(slug));
  if (orphans.length) {
    throw new Error(
      `llms: content/llms/services sources without a matching site service: ${orphans.join(", ")}. Remove the file or add the service to site-data.`,
    );
  }
}

// The llms index may order services differently from site-data (for example,
// security-first). The order lives in index.md frontmatter (service_order)
// and must be a complete permutation of the site services, so the llms files
// can never drift from the site inventory.
function orderServices(serviceList: ServiceRef[], order: string[] | null): ServiceRef[] {
  if (!order) return serviceList;
  if (new Set(order).size !== order.length) {
    throw new Error("llms: index.md service_order contains duplicates.");
  }
  const known = new Set(serviceList.map((service) => service.slug));
  const unknown = order.filter((slug) => !known.has(slug));
  if (unknown.length) {
    throw new Error(
      `llms: index.md service_order lists services the site does not have: ${unknown.join(", ")}.`,
    );
  }
  const missing = serviceList
    .filter((service) => !order.includes(service.slug))
    .map((service) => service.slug);
  if (missing.length) {
    throw new Error(
      `llms: index.md service_order is missing site services: ${missing.join(", ")}. Every service must be listed exactly once.`,
    );
  }
  return order.map((slug) => serviceList.find((service) => service.slug === slug)!);
}

// Real ship date only: the last commit that touched the llms sources, falling
// back to the build date when git is unavailable or nothing is committed yet.
function lastUpdatedDate(): string {
  const fallback = new Date().toISOString().slice(0, 10);
  try {
    const date = execSync(
      "git log -1 --format=%cs -- content/llms src/lib/site-data.ts scripts/generate-llms.ts",
      { encoding: "utf8" },
    ).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : fallback;
  } catch {
    return fallback;
  }
}

function technologyReferencePages() {
  return technologyCatalog
    .map((technology) => `- ${technology.name}: ${siteConfig.url}/technologies/${technology.slug}/`)
    .join("\n");
}

function localServicePages() {
  // Every service area is in South Carolina.
  return locations
    .map((location) => `- ${location.city}, SC: ${siteConfig.url}/service-areas/${location.slug}/`)
    .join("\n");
}

// PS-1 / queue 37: industry, guide and policy-starter-kit URLs are derived
// from the same site-data and content inventories the routes and sitemap use,
// so every sitemap URL stays reachable from the llms surface.
function industryPages() {
  return [
    `- Industries overview: ${siteConfig.url}/industries/`,
    ...industries.map(
      (industry) => `- ${industry.title}: ${siteConfig.url}/industries/${industry.slug}/`,
    ),
  ].join("\n");
}

function guidePages() {
  return getAllGuides()
    .map((guide) => `- ${guide.title}: ${siteConfig.url}/guides/${guide.slug}/`)
    .join("\n");
}

function fixListPages() {
  return getFixListEditions()
    .map(
      (edition) =>
        `- This Week's Fix List — ${formatFixListDate(edition.editionDate)}: ${siteConfig.url}/fix-list/${edition.editionDate}/`,
    )
    .join("\n");
}

function policyKitPages() {
  return getAllPolicies()
    .map(
      (policy) => `- ${policy.title}: ${siteConfig.url}/resources/policy-starter-kit/${policy.slug}/`,
    )
    .join("\n");
}

function caseStudyPages() {
  return caseStudies
    .map(
      (study) => `- ${study.title}: ${siteConfig.url}/case-studies/${study.slug}/`,
    )
    .join("\n");
}

function topicContent(topic: MarkdownSource) {
  let content = `# ${topic.title}\n\n${topic.body}\n`;
  if (topic.file === "technologies.md") {
    content += `\n## Technology Reference Pages\n\n${technologyReferencePages()}\n`;
  }
  if (topic.file === "industries.md") {
    content += `\n## Industry Pages\n\n${industryPages()}\n`;
  }
  if (topic.file === "service-areas.md") {
    content += `\n## Local Service Pages\n\n${localServicePages()}\n`;
  }
  if (topic.file === "guides-and-resources.md") {
    content += `\n## Guides\n\n${guidePages()}\n\n## Policy Starter Kit\n\n${policyKitPages()}\n\n## Case Studies\n\n${caseStudyPages()}\n`;
  }
  if (topic.file === "fix-list.md") {
    content += `\n## Editions\n\n${fixListPages()}\n`;
  }
  return content;
}

function serviceContent(slug: string, source: MarkdownSource) {
  const body = source.body || source.summary;
  return `# ${source.title}\n\n${body}\n\n- Service page: ${siteConfig.url}/services/${slug}/\n`;
}

// R-766: split the products topic body into its "## <Product>" sections.
function productSections(source: MarkdownSource): Map<string, string> {
  const sections = new Map<string, string>();
  for (const part of source.body.split(/^## /m).slice(1)) {
    const newline = part.indexOf("\n");
    const heading = (newline === -1 ? part : part.slice(0, newline)).trim();
    const body = newline === -1 ? "" : part.slice(newline + 1).trim();
    if (!body) throw new Error(`llms: products topic section "${heading}" is empty.`);
    sections.set(heading, body);
  }
  return sections;
}

function productTwinLines(sections: Map<string, string>): string[] {
  return PRODUCT_TWINS.map((product) => {
    const body = sections.get(product.heading);
    if (!body) {
      throw new Error(
        `llms: products topic has no "## ${product.heading}" section for the ${product.slug} twin.`,
      );
    }
    // The section's first sentence already states what the product is; reuse it
    // verbatim (product link flattened to its label) so the pointer adds no claim.
    const firstSentence = body
      .split(/(?<=\.)\s/m)[0]
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .trim();
    return `- [${product.heading}](${siteConfig.url}/llms/${product.slug}.md): ${firstSentence}`;
  });
}

function buildIndex(
  index: MarkdownSource,
  topics: Map<string, MarkdownSource>,
  serviceList: ServiceRef[],
  serviceSources: Map<string, MarkdownSource>,
  productTwinIndex: string[],
) {
  const link = (file: string) => {
    const topic = topics.get(file);
    if (!topic) throw new Error(`llms: missing topic source ${file}.`);
    return `- [${topic.title}](${siteConfig.url}/llms/${file}): ${topic.summary}`;
  };
  const [first, ...rest] = INDEX_SECTIONS;
  const sections: string[] = [`## ${first.heading}\n\n${first.topics.map(link).join("\n")}`];
  // R-840 item 1: the start_here section renders directly under the summary
  // and stamp, before every other section, so an agent reads the offer first.
  if (index.startHere) {
    sections.unshift(
      `## ${index.startHere.heading}\n\n${index.startHere.lines.join("\n")}`,
    );
  }
  const servicesSection = [
    `## Services`,
    "",
    index.body,
    ...serviceList.map((service) => {
      const source = serviceSources.get(service.slug);
      if (!source) throw new Error(`llms: missing service source ${service.slug}.`);
      return `- [${source.title}](${siteConfig.url}/llms/services/${service.slug}.md): ${source.summary}`;
    }),
  ].join("\n");
  for (const section of rest) {
    const lines = [
      ...section.topics.map(link),
      ...(section.heading === "Reference" ? productTwinIndex : []),
      ...(section.extraLines?.() ?? []),
    ];
    sections.push(`## ${section.heading}\n\n${lines.join("\n")}`);
  }
  return [
    `# ${index.title}`,
    "",
    `> ${index.summary}`,
    "",
    `- Last updated: ${lastUpdatedDate()}`,
    "",
    sections[0],
    "",
    servicesSection,
    "",
    ...sections.slice(1).flatMap((section) => [section, ""]),
  ].join("\n");
}

export function generateLlms(options: { target?: string; serviceList?: ServiceRef[] } = {}): string[] {
  const target = options.target ?? "public";
  const requested = options.serviceList ?? services;

  const index = readMarkdown("index.md");
  const topics = new Map(TOPIC_ORDER.map((file) => [file as string, readMarkdown(file)]));
  const serviceSources = readServiceSources();
  validateServiceCoverage(requested, serviceSources);
  const serviceList = orderServices(requested, index.serviceOrder);

  const files = new Map<string, string>();
  for (const file of TOPIC_ORDER) {
    files.set(`llms/${file}`, topicContent(topics.get(file)!));
  }
  const productTopic = topics.get(PRODUCT_TOPIC)!;
  const sections = productSections(productTopic);
  for (const product of PRODUCT_TWINS) {
    const body = sections.get(product.heading);
    if (!body) {
      throw new Error(
        `llms: products topic has no "## ${product.heading}" section for the ${product.slug} twin.`,
      );
    }
    files.set(`llms/${product.slug}.md`, `# ${product.heading}\n\n${body}\n`);
  }
  for (const service of serviceList) {
    files.set(
      `llms/services/${service.slug}.md`,
      serviceContent(service.slug, serviceSources.get(service.slug)!),
    );
  }
  for (const alternate of PAGE_ALTERNATES) {
    const source = readMarkdown(alternate.source);
    files.set(alternate.output, `# ${source.title}\n\n${source.body}\n`);
  }
  files.set(
    "llms.txt",
    buildIndex(index, topics, serviceList, serviceSources, productTwinLines(sections)),
  );

  const fullOrder = [
    "llms/about.md",
    "llms/ai-policy.md",
    ...serviceList.map((service) => `llms/services/${service.slug}.md`),
    "llms/aegis-waf.md",
    "llms/technologies.md",
    "llms/industries.md",
    "llms/service-areas.md",
    "llms/guides-and-resources.md",
    "llms/fix-list.md",
    "llms/process-and-fit.md",
    "llms/contact-and-intake.md",
  ];
  files.set(
    "llms-full.txt",
    `${fullOrder.map((file) => files.get(file)!).join("\n\n---\n\n")}\n\n- Last updated: ${lastUpdatedDate()}\n`,
  );

  const written: string[] = [];
  for (const [file, content] of files) {
    const destination = path.join(target, file);
    mkdirSync(path.dirname(destination), { recursive: true });
    writeFileSync(destination, content);
    written.push(destination);
  }
  return written;
}

const invokedDirectly = process.argv[1]
  ? path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
  : false;
if (invokedDirectly) {
  const written = generateLlms();
  console.log(
    `Generated ${written.length} llms files (llms.txt, llms-full.txt, and the /llms/ tree).`,
  );
}
