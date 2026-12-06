import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { generateLlms, PAGE_ALTERNATES } from "../scripts/generate-llms";
import { locations, services, siteConfig, technologyCatalog } from "../src/lib/site-data";

const TOPICS = [
  "about",
  "ai-policy",
  "aegis-waf",
  "technologies",
  "service-areas",
  "process-and-fit",
  "contact-and-intake",
];

function tempTarget() {
  return mkdtempSync(path.join(tmpdir(), "llms-gen-"));
}

test("llms generation emits the full file tree with site-derived links", () => {
  const target = tempTarget();
  try {
    const written = generateLlms({ target });
    assert.equal(written.length, TOPICS.length + services.length + PAGE_ALTERNATES.length + 2);

    const index = readFileSync(path.join(target, "llms.txt"), "utf8");
    for (const topic of TOPICS) {
      assert.match(index, new RegExp(`/llms/${topic}\\.md`), topic);
    }
    for (const service of services) {
      assert.match(index, new RegExp(`/llms/services/${service.slug}\\.md`), service.slug);
    }
    assert.match(index, new RegExp(`Base URL: ${siteConfig.url}/`));
    assert.match(index, /\/llms-full\.txt/);
    assert.ok(index.split("\n").length <= 60, "index stays within 1-2 screens");

    for (const service of services) {
      const file = readFileSync(
        path.join(target, "llms", "services", `${service.slug}.md`),
        "utf8",
      );
      assert.match(
        file,
        new RegExp(`- Service page: ${siteConfig.url}/services/${service.slug}/`),
        service.slug,
      );
    }

    const technologies = readFileSync(path.join(target, "llms", "technologies.md"), "utf8");
    for (const technology of technologyCatalog) {
      assert.match(
        technologies,
        new RegExp(`/technologies/${technology.slug}/`),
        technology.slug,
      );
    }
    const areas = readFileSync(path.join(target, "llms", "service-areas.md"), "utf8");
    for (const location of locations) {
      assert.match(areas, new RegExp(`/service-areas/${location.slug}/`), location.slug);
    }

    const full = readFileSync(path.join(target, "llms-full.txt"), "utf8");
    for (const service of services) {
      assert.ok(
        full.includes(`- Service page: ${siteConfig.url}/services/${service.slug}/`),
        service.slug,
      );
    }
    for (const topic of TOPICS) {
      const content = readFileSync(path.join(target, "llms", `${topic}.md`), "utf8");
      assert.ok(full.includes(content), topic);
    }
    assert.match(full, /- Last updated: \d{4}-\d{2}-\d{2}\n$/);

    const contactAlternate = readFileSync(path.join(target, "contact.md"), "utf8");
    assert.match(contactAlternate, /^# Contact NextGridIT\n/);
    assert.doesNotMatch(contactAlternate, /^---/, "frontmatter must not leak into the served file");
    assert.ok(!full.includes(contactAlternate), "page alternates stay out of llms-full.txt");
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});

test("llms generation fails when a site service lacks prose", () => {
  const target = tempTarget();
  try {
    assert.throws(
      () => generateLlms({ target, serviceList: [...services, { slug: "not-a-real-service" }] }),
      /not-a-real-service/,
    );
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});

test("llms generation fails when prose exists for a service the site does not have", () => {
  const target = tempTarget();
  try {
    const orphan = services[services.length - 1].slug;
    assert.throws(
      () => generateLlms({ target, serviceList: services.slice(0, -1) }),
      new RegExp(orphan),
    );
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});
