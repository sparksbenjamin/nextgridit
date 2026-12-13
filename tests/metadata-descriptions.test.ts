import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { getAllPolicies } from "../src/lib/policies";
import { industries, locations, services } from "../src/lib/site-data";

// R-440 / R-441 / R-450: a meta description shorter than ~120 characters wastes the
// preview line, and one past 165 gets clipped. Hold every service, policy-kit,
// industry and service-area page — plus the homepage — inside that band, and keep the
// whole set unique so no two pages compete for the same snippet.
const MIN = 120;
const MAX = 165;

type Page = { description: string; file: string };

function sourceFile(relativePath: string): string {
  return readFileSync(path.join(process.cwd(), relativePath), "utf8");
}

function kitHubDescription(): string {
  // The kit index owns its description as a module-local const in the page file, so
  // read it from source rather than importing a React page into a node test.
  const match = sourceFile(
    "src/app/resources/policy-starter-kit/page.tsx",
  ).match(/const pageMetaDescription =\s*\n\s*"((?:[^"\\]|\\.)*)";/);
  assert.ok(match, "the kit index exports a pageMetaDescription const");
  return match[1];
}

function homeDescription(): string {
  // The homepage declares its description inline in createMetadata({...}).
  const match = sourceFile("src/app/page.tsx").match(
    /description:\s*"((?:[^"\\]|\\.)*)"/,
  );
  assert.ok(match, "the homepage declares a meta description");
  return match[1];
}

function exportedDescriptions(): Map<string, Page> {
  const pages = new Map<string, Page>();

  for (const service of services) {
    pages.set(`/services/${service.slug}/`, {
      // Mirrors generateMetadata in src/app/services/[slug]/page.tsx.
      description: service.metaDescription ?? service.summary,
      file: path.join("out", "services", service.slug, "index.html"),
    });
  }

  for (const industry of industries) {
    pages.set(`/industries/${industry.slug}/`, {
      // Mirrors generateMetadata in src/app/industries/[slug]/page.tsx.
      description: industry.metaDescription ?? industry.summary,
      file: path.join("out", "industries", industry.slug, "index.html"),
    });
  }

  for (const location of locations) {
    pages.set(`/service-areas/${location.slug}/`, {
      // Mirrors generateMetadata in src/app/service-areas/[slug]/page.tsx.
      description: location.metaDescription ?? location.summary,
      file: path.join("out", "service-areas", location.slug, "index.html"),
    });
  }

  pages.set("/", {
    description: homeDescription(),
    file: path.join("out", "index.html"),
  });

  pages.set("/resources/policy-starter-kit/", {
    description: kitHubDescription(),
    file: path.join("out", "resources", "policy-starter-kit", "index.html"),
  });

  for (const policy of getAllPolicies()) {
    pages.set(`/resources/policy-starter-kit/${policy.slug}/`, {
      // Mirrors generateMetadata in src/app/resources/policy-starter-kit/[slug]/page.tsx.
      description: policy.metaDescription ?? policy.summary,
      file: path.join("out", "resources", "policy-starter-kit", policy.slug, "index.html"),
    });
  }

  return pages;
}

test("every service, industry, city, homepage and policy-kit description sits in the 120-165 character band", () => {
  const short: string[] = [];
  const long: string[] = [];

  for (const [route, { description }] of exportedDescriptions()) {
    if (description.length < MIN) short.push(`${route} (${description.length})`);
    if (description.length > MAX) long.push(`${route} (${description.length})`);
  }

  assert.deepEqual(short, [], `descriptions under ${MIN} characters`);
  assert.deepEqual(long, [], `descriptions over ${MAX} characters`);
});

test("no two pages across services, industries, cities, the homepage and the kit share a description", () => {
  const seen = new Map<string, string[]>();

  for (const [route, { description }] of exportedDescriptions()) {
    seen.set(description, [...(seen.get(description) ?? []), route]);
  }

  const duplicates = [...seen.values()].filter((routes) => routes.length > 1);
  assert.deepEqual(duplicates, [], "two pages share one meta description");
});

test("no meta description carries an unearned claim", () => {
  const banned = /guarantee|guaranteed|response within|certified|best in|number one/i;

  for (const [route, { description }] of exportedDescriptions()) {
    assert.equal(banned.test(description), false, `${route}: ${description}`);
  }
});

test("the built export agrees with the description each page will emit", () => {
  // `npm run check` builds after the unit tests, so a fresh tree has no export yet.
  // When one is present, prove the rendered <meta name="description"> matches.
  const built = [...exportedDescriptions().entries()].filter(([, { file }]) =>
    existsSync(file),
  );

  if (built.length === 0) return;

  for (const [route, { description, file }] of built) {
    const html = readFileSync(file, "utf8");
    const rendered = html.match(/<meta name="description" content="([^"]*)"/);
    assert.ok(rendered, `${route} renders a meta description`);
    const decoded = rendered[1]
      .replace(/&#x27;|&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, "&");
    assert.equal(decoded, description, route);
  }
});
