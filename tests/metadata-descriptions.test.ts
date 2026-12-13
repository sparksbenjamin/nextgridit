import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { getAllPolicies } from "../src/lib/policies";
import { services } from "../src/lib/site-data";

// R-440 (widened by R-441): a meta description shorter than ~120 characters wastes
// the preview line, and one past 165 gets clipped. Hold every /services/* page and
// every /resources/policy-starter-kit/** page inside that band, and keep them unique.
const MIN = 120;
const MAX = 165;

function kitHubDescription(): string {
  // The kit index owns its description as a module-local const in the page file, so
  // read it from source rather than importing a React page into a node test.
  const source = readFileSync(
    path.join(process.cwd(), "src/app/resources/policy-starter-kit/page.tsx"),
    "utf8",
  );
  const match = source.match(
    /const pageMetaDescription =\s*\n\s*"((?:[^"\\]|\\.)*)";/,
  );
  assert.ok(match, "the kit index exports a pageMetaDescription const");
  return match[1];
}

function exportedDescriptions(): Map<string, { description: string; file: string }> {
  const pages = new Map<string, { description: string; file: string }>();

  for (const service of services) {
    pages.set(`/services/${service.slug}/`, {
      // Mirrors generateMetadata in src/app/services/[slug]/page.tsx.
      description: service.metaDescription ?? service.summary,
      file: path.join("out", "services", service.slug, "index.html"),
    });
  }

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

test("every services and policy-kit meta description sits in the 120-165 character band", () => {
  const short: string[] = [];
  const long: string[] = [];

  for (const [route, { description }] of exportedDescriptions()) {
    if (description.length < MIN) short.push(`${route} (${description.length})`);
    if (description.length > MAX) long.push(`${route} (${description.length})`);
  }

  assert.deepEqual(short, [], `descriptions under ${MIN} characters`);
  assert.deepEqual(long, [], `descriptions over ${MAX} characters`);
});

test("services and policy-kit meta descriptions are unique", () => {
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
  const pages = exportedDescriptions();
  const built = [...pages.entries()].filter(([, { file }]) => existsSync(file));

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
