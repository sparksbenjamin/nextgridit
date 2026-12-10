import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import sitemap from "../src/app/sitemap";
import { generateLlms, PAGE_ALTERNATES } from "../scripts/generate-llms";
import { locations, services, siteConfig, technologyCatalog } from "../src/lib/site-data";

const TOPICS = [
  "about",
  "ai-policy",
  "aegis-waf",
  "technologies",
  "industries",
  "service-areas",
  "guides-and-resources",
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
    assert.doesNotMatch(index, /^Base URL: /m, "Base URL is a Reference bullet, not a standalone line");
    assert.doesNotMatch(index, /^Full version: /m, "Full version is a Reference bullet, not a trailing line");
    assert.match(
      index,
      new RegExp(`\\[Full version\\]\\(${siteConfig.url}/llms-full\\.txt\\)`),
    );
    assert.ok(index.split("\n").length <= 60, "index stays within 1-2 screens");
    assert.ok(
      index.includes(`- NextGridIT on YouTube: ${siteConfig.youtube}`),
      "the channel is emitted from site config into the Contact section",
    );

    // The security-first service order (index.md service_order) is honored
    // by the index: offensive and compliance security services lead.
    const expectedOrder = [
      "security-audits-pentesting",
      "vulnerability-assessment",
      "hipaa-security-assessment",
      "nist-800-171-readiness",
      "infrastructure-hardening",
      "msp-transition",
      "vendor-lockout-recovery",
      "microsoft-365",
      "network-wifi",
      "camera-systems",
      "private-ai",
      "ai-security",
    ];
    const indexPositions = expectedOrder.map((slug) =>
      index.indexOf(`/llms/services/${slug}.md`),
    );
    assert.ok(indexPositions.every((position) => position >= 0), "every service is indexed");
    for (let i = 1; i < indexPositions.length; i++) {
      assert.ok(
        indexPositions[i] > indexPositions[i - 1],
        `index order: ${expectedOrder[i - 1]} before ${expectedOrder[i]}`,
      );
    }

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
    const fullPositions = expectedOrder.map((slug) =>
      full.indexOf(`- Service page: ${siteConfig.url}/services/${slug}/`),
    );
    assert.ok(fullPositions.every((position) => position >= 0), "every service is in llms-full");
    for (let i = 1; i < fullPositions.length; i++) {
      assert.ok(
        fullPositions[i] > fullPositions[i - 1],
        `llms-full order: ${expectedOrder[i - 1]} before ${expectedOrder[i]}`,
      );
    }

    const contactAlternate = readFileSync(path.join(target, "contact.md"), "utf8");
    assert.match(contactAlternate, /^# Contact NextGridIT\n/);
    assert.doesNotMatch(contactAlternate, /^---/, "frontmatter must not leak into the served file");
    assert.ok(!full.includes(contactAlternate), "page alternates stay out of llms-full.txt");

    // Hosted, local, and hybrid positioning reaches the machine-readable surface.
    for (const provider of ["Claude", "OpenAI", "Grok"]) {
      assert.match(index, new RegExp(provider), `llms index names ${provider}`);
    }
    const aiService = readFileSync(
      path.join(target, "llms", "services", "private-ai.md"),
      "utf8",
    );
    for (const option of ["Hosted:", "Local:", "Hybrid:"]) {
      assert.ok(aiService.includes(option), `AI service prose names ${option}`);
    }
    assert.match(aiService, /do not imply a partnership/);

    // R-90 drift guard: every service twin's frontmatter title must equal the
    // current site-data service title (the field that renders the live H1),
    // so a site retitle fails the build instead of leaving a stale name in
    // the llms surface.
    for (const service of services) {
      const source = readFileSync(
        path.join("content", "llms", "services", `${service.slug}.md`),
        "utf8",
      );
      const match = source.match(/^title: "(.*)"$/m);
      assert.ok(match, `${service.slug} has a frontmatter title`);
      assert.equal(
        match[1],
        service.title,
        `${service.slug}: llms title must match the site-data title (live H1)`,
      );
    }

    // PS-1 / queue 37 drift guard: every sitemap URL must be reachable from
    // the llms surface - llms.txt, llms-full.txt, or an /llms/*.md twin - so
    // future pages fail the build instead of silently dropping out.
    const surface = [
      index,
      full,
      contactAlternate,
      ...TOPICS.map((topic) =>
        readFileSync(path.join(target, "llms", `${topic}.md`), "utf8"),
      ),
      ...services.map((service) =>
        readFileSync(path.join(target, "llms", "services", `${service.slug}.md`), "utf8"),
      ),
    ].join("\n");
    for (const entry of sitemap()) {
      assert.ok(
        surface.includes(entry.url),
        `sitemap URL missing from the llms surface: ${entry.url}`,
      );
    }

    // R-201 bookings guard: the held M365 Bookings scheduler must never appear
    // in the discovery surface (queue 01 hold, Ben 2026-12-07) - the conversion
    // path is the contact form, email, and phone. Every generated artifact and
    // every twin must carry the contact doors instead.
    for (const [name, content] of [
      ["llms.txt", index],
      ["llms-full.txt", full],
      ...TOPICS.map((topic) => [
        `${topic}.md`,
        readFileSync(path.join(target, "llms", `${topic}.md`), "utf8"),
      ] as const),
      ...services.map((service) => [
        `services/${service.slug}.md`,
        readFileSync(
          path.join(target, "llms", "services", `${service.slug}.md`),
          "utf8",
        ),
      ] as const),
      ["contact.md", contactAlternate] as const,
    ] as const) {
      assert.ok(!content.includes("bookings.cloud.microsoft"), `${name}: no bookings URL`);
      assert.ok(
        !content.includes("Share the consultation booking link"),
        `${name}: no booking-link instruction`,
      );
    }
    assert.match(full, /https:\/\/www\.nextgridit\.com\/contact\//);
    assert.match(full, /contact@nextgridit\.com/);
    assert.match(full, /\+1-864-780-0202/);
    assert.match(full, /\*\*Project Intake:\*\*/);
    assert.match(
      readFileSync(path.join(target, "llms", "contact-and-intake.md"), "utf8"),
      /https:\/\/www\.nextgridit\.com\/contact\//,
    );
    assert.match(contactAlternate, /https:\/\/www\.nextgridit\.com\/contact\//);
    assert.match(contactAlternate, /contact@nextgridit\.com/);
    assert.match(contactAlternate, /\+1-864-780-0202/);
    assert.match(index, /contact@nextgridit\.com/);
    assert.match(index, /\+1-864-780-0202/);

    // R-108 positioning guard: wherever the surface names hosted model
    // providers, the non-partnership positioning must be carried too - the
    // index blockquote and the local-first section quote the same sentence
    // the live home hero and /local-first/ page state (R-106/R-107), so the
    // surface cannot name providers without the non-endorsement caveat.
    assert.match(
      index,
      /Claude, OpenAI, and Grok are named as providers NextGridIT can work with; naming them does not imply a partnership or endorsement/,
    );
    assert.match(
      full,
      /naming them does not imply a partnership or endorsement/,
    );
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
