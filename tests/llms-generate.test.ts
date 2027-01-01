import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import sitemap from "../src/app/sitemap";
import { generateLlms, PAGE_ALTERNATES, PRODUCT_TWINS } from "../scripts/generate-llms";
import { locations, services, siteConfig, technologyCatalog } from "../src/lib/site-data";

const TOPICS = [
  "about",
  "ai-policy",
  "aegis-waf",
  "technologies",
  "industries",
  "service-areas",
  "guides-and-resources",
  "fix-list",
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
    assert.equal(
      written.length,
      TOPICS.length + services.length + PAGE_ALTERNATES.length + PRODUCT_TWINS.length + 2,
    );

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
    assert.ok(index.split("\n").length <= 72, "index stays within 1-2 screens");
    // R-840 item 1: the start_here section leads the index, ahead of every
    // other section, with each fixed-price package and its price.
    const startHerePosition = index.indexOf("## Start here: fixed-price engagements");
    assert.ok(startHerePosition > 0, "llms.txt: start_here section is present");
    assert.ok(
      startHerePosition < index.indexOf("## Company and policy"),
      "llms.txt: start_here section renders before the topic sections",
    );
    for (const price of [
      "$1,500 fixed — carrier questionnaire",
      "HIPAA Security Risk Assessment",
      "$3,000 fixed",
      "$1,250 fixed",
      "MSP / Vendor Independence Review",
      "$2,500 fixed",
      "$3,500 fixed",
      "$750 per session",
      "$125/hour",
      "no promised coverage, premiums, or approval",
    ]) {
      assert.ok(index.includes(price), `llms.txt: start_here carries ${price}`);
    }
    // R-840 item 4: the bare /llms/ directory path returns 404 by design, so
    // nothing on the surface may link it — every /llms/ URL must name a file.
    assert.doesNotMatch(
      index,
      /nextgridit\.com\/llms\/(?![\w.-])/,
      "no bare /llms/ directory link",
    );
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
    // R-840 item 1: the start_here section legitimately links some service
    // twins before the Services list, so the pinned order is measured inside
    // the Services section, not from the top of the file.
    const servicesSection = index.slice(index.indexOf("## Services"));
    const indexPositions = expectedOrder.map((slug) =>
      servicesSection.indexOf(`/llms/services/${slug}.md`),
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
    // R-840 item 4 (continued): llms-full.txt links no bare /llms/ path either.
    assert.doesNotMatch(
      full,
      /nextgridit\.com\/llms\/(?![\w.-])/,
      "no bare /llms/ directory link",
    );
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

    // R-228 discovery-currency guard: llms.txt must carry a generated freshness
    // stamp in its first 20 lines (same source as llms-full.txt), and every
    // product entry must state the maturity label the live /products/ chips
    // carry, so an answer engine cannot present a release candidate as shipped.
    const indexLines = index.split("\n");
    const stampLine = indexLines.findIndex((line: string) =>
      /^- Last updated: \d{4}-\d{2}-\d{2}$/.test(line),
    );
    assert.ok(stampLine >= 0 && stampLine < 20, "llms.txt: Last updated stamp in the first 20 lines");
    assert.equal(index.match(/- Last updated: /g)?.length, 1, "llms.txt: exactly one stamp");
    assert.match(full, /- Last updated: \d{4}-\d{2}-\d{2}\n$/);

    const productsTwin = readFileSync(path.join(target, "llms", "aegis-waf.md"), "utf8");
    const productStatus = [
      ["Aegis WAF", /v1\.0\.1 · free, open source \(AGPL-3\.0\)/],
      // Redesign 2026-12-31: the version claim no longer presents 1.00
      // as what the reader gets.
      ["Aegis SSH-MCP", /quick start runs the current build from main; the last tagged release is 1\.00/],
      ["Aegis API-MCP", /at version 1\.0, free and open source under the MIT license/],
      ["DNS Blocking", /continuously updated, with no release version/],
      ["Aegis DNS", /Status: in development · source public/],
      ["Aegis AI DLP", /Status: in development · private preview\. Not available/],
      ["Exposure Intelligence", /hosted SaaS in development/],
      ["Exploit Detections", /v1\.0\.0 · detection content/],
    ] as const;
    for (const [product, label] of productStatus) {
      assert.match(productsTwin, label, `${product}: status label in the products twin`);
      assert.match(full, new RegExp(label.source), `${product}: status label in llms-full`);
    }

    // R-766 product-twins guard: every /products/<slug>/ page has an
    // /llms/<slug>.md twin reachable from llms.txt, carrying that product's own
    // status line and product-page link. Aegis WAF's twin is the products topic
    // (same URL), so it is counted here but not regenerated.
    const productRouteSlugs = readdirSync(path.join("src", "app", "products"), {
      withFileTypes: true,
    })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    const twinSlugs = ["aegis-waf", ...PRODUCT_TWINS.map((product) => product.slug)].sort();
    assert.deepEqual(twinSlugs, productRouteSlugs, "every product page has an llms twin");
    const productTwinStatus = new Map<string, RegExp>([
      ["aegis-waf", /Status: v1\.0\.1 · free, open source \(AGPL-3\.0\)/],
      ["aegis-ssh-mcp", /Status: free, open source · the quick start runs the current build from main; the last tagged release is 1\.00/],
      // a22211f2 visual open:1 — output is never logged
      ["aegis-ssh-mcp", /Command output is never logged; the full command is logged only if the operator turns on per-host command logging/],
      ["aegis-api-mcp", /at version 1\.0, free and open source under the MIT license/],
      ["dns-blocking", /no release version/],
      ["aegis-dns", /Status: in development · source public/],
      ["aegis-ai-dlp", /Status: in development · private preview/],
      ["exposure-intelligence", /hosted SaaS in development/],
      ["exploit-detections", /v1\.0\.0 · detection content/],
    ]);
    for (const slug of productRouteSlugs) {
      const twin = readFileSync(path.join(target, "llms", `${slug}.md`), "utf8");
      assert.ok(
        index.includes(`${siteConfig.url}/llms/${slug}.md`),
        `${slug}: twin pointer in llms.txt`,
      );
      assert.ok(
        twin.includes(`${siteConfig.url}/products/${slug}/`),
        `${slug}: product page link in twin`,
      );
      const status = productTwinStatus.get(slug);
      assert.ok(status, `${slug}: status assertion registered`);
      assert.match(twin, status, `${slug}: status line`);
      if (slug !== "aegis-waf") {
        assert.doesNotMatch(twin, /rc1/, `${slug}: rc1 only on Aegis WAF`);
      }
    }
    assert.match(
      readFileSync(path.join(target, "llms", "aegis-dns.md"), "utf8"),
      /no version tag and no supported release/,
    );

    // R-201 regression (R-228 clause 3): the scheduler must stay out of both
    // entry points - the count is exactly zero.
    for (const [name, content] of [
      ["llms.txt", index],
      ["llms-full.txt", full],
    ] as const) {
      assert.equal(
        content.split("bookings.cloud.microsoft").length - 1,
        0,
        `${name}: zero bookings.cloud.microsoft occurrences`,
      );
    }

    // R-397 released-MCP guard: the AI-security twin (also served inside
    // llms-full.txt) must not assert that either MCP bridge is released. The
    // positioning ceiling requires exact evidence, so each product page owns
    // its own release status and the llms surface must not upgrade it.
    const releasedMcp = /(?:Aegis )?(?:SSH|API)-MCP[^.]*are released/i;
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
      assert.doesNotMatch(content, releasedMcp, `${name}: no released-MCP claim`);
    }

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
