import { expect, test } from "@playwright/test";

// Round 1 fixes (fleet-ops/handoffs/services-pricing-fixes-2026-12-31.md):
// the tests to add, verbatim from the brief.
//
// - Neither page contains "Most businesses".
// - Both pages have the opening band. "Renewal questionnaire due"
//   appears at most once on /services/.
// - No glance panel on any service page has a Price value without a
//   dollar sign, checked in out/ on every page.
// - Every exclusion sits under "Not included".
// - START HERE tag under 200px wide at 1440.

const SERVICES = [
  "msp-transition",
  "vendor-lockout-recovery",
  "managed-it-co-managed-it",
  "hipaa-security-assessment",
  "vulnerability-assessment",
  "nist-800-171-readiness",
  "cybersecurity-services",
  "infrastructure-hardening",
  "it-consulting",
  "microsoft-365",
  "network-wifi",
  "security-audits-pentesting",
  "vciso-security-leadership",
  "ransomware-response-recovery",
  "camera-systems",
  "private-ai",
  "ai-security",
  "ai-red-team-testing",
  "staff-security-briefing",
  "coding-automation",
];

test("no customer-behaviour claim and both pages carry the opening band", async ({
  page,
}) => {
  for (const path of ["/services/", "/pricing/"]) {
    const html = await (await page.request.get(path)).text();
    expect(
      html.includes("Most businesses"),
      `${path}: the unsupported claim is gone`,
    ).toBe(false);
    expect(
      html.includes("style-band"),
      `${path}: the dark opening band is present`,
    ).toBe(true);
  }

  await page.goto("/services/");
  await page.evaluate(() => document.fonts.ready);
  const occurrences = await page.evaluate(() => {
    const text = document.body.innerText ?? "";
    return text.split("Renewal questionnaire due").length - 1;
  });
  expect(occurrences, "/services/ says it at most once").toBeLessThanOrEqual(1);
});

test("no glance panel Price value without a dollar sign, in out/", async ({
  request,
}) => {
  // Checked on the built export, not the dev server: fetch the static
  // HTML from out/ directly so the assertion reads what ships.
  const { readFile } = await import("node:fs/promises");
  for (const slug of SERVICES) {
    const html = await readFile(
      `out/services/${slug}/index.html`,
      "utf-8",
    );
    // Only the glance panel (the band facts), not the Price-and-limits
    // section rows, which carry the record's own pricing sentence. The
    // panel starts at its label and runs a bounded window.
    const panelStart = html.indexOf("style-band-facts-label");
    if (panelStart === -1) continue; // assessment pages carry the drawing
    const panel = html.slice(panelStart, panelStart + 2500);
    const rows = panel.match(
      /class="style-fact-row"[^>]*>\s*<dt[^>]*>Price<\/dt>\s*<dd[^>]*>([^<]*)<\/dd>/g,
    );
    for (const row of rows ?? []) {
      const value = row.match(/<dd[^>]*>([^<]*)<\/dd>/)?.[1] ?? "";
      expect(
        value.includes("$"),
        `/services/${slug}/: glance Price carries a dollar amount ("${value.slice(0, 40)}")`,
      ).toBe(true);
    }
  }
});

test("every exclusion sits under Not included", async ({ page }) => {
  await page.goto("/pricing/");
  const exclusions = [
    "Fixes (quoted from $2,000 or $125/h)",
    "Additional AI tools or agents (each is its own scope)",
    "Any certification",
    "A first-ever risk analysis (that is the package above)",
    "Remediation work",
    "Internal scanning — quoted inside the published $2,500–$6,000 range",
    "Executing the transition (quoted inside the published $3,000–$8,000 MSP transition range)",
    "Work that needs a development team, a compliance program, or multi-year system ownership",
    "Certification or compliance attestation — the attendance record is documentation for the organization's own files",
  ];
  const placed = await page.evaluate(() => {
    const out: Array<{ item: string; label: string }> = [];
    for (const details of document.querySelectorAll(".pricing-scope-limits")) {
      for (const label of details.querySelectorAll(".pricing-scope-label")) {
        const text = label.textContent ?? "";
        let node = label.nextElementSibling;
        while (node && !node.classList.contains("pricing-scope-label")) {
          for (const li of node.querySelectorAll("li")) {
            out.push({ item: li.textContent ?? "", label: text });
          }
          node = node.nextElementSibling;
        }
      }
    }
    return out;
  });
  for (const exclusion of exclusions) {
    const hit = placed.find((entry) => entry.item.includes(exclusion.slice(0, 30)));
    expect(hit, `"${exclusion.slice(0, 40)}" is inside a details block`).toBeTruthy();
    expect(
      hit?.label,
      `"${exclusion.slice(0, 40)}" sits under Not included`,
    ).toBe("Not included");
  }
});

test("START HERE tag is as wide as its words", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/pricing/");
  await page.evaluate(() => document.fonts.ready);
  const width = await page.evaluate(() => {
    const tag = document.querySelector(".pricing-start-tag");
    return tag ? tag.getBoundingClientRect().width : -1;
  });
  expect(width, "the tag exists").toBeGreaterThan(0);
  expect(width, "under 200px at 1440").toBeLessThan(200);
});
