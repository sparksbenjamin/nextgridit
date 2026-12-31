import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { auditContrast } from "./contrast";

// Batch 2 round 1 (fleet-ops/handoffs/batch2-round1-fixes-2026-12-31.md):
// the tests to add. The contrast test must run in BOTH themes — the
// round-1 build was reported green with a light-theme band nobody
// measured.

const PAGES = [
  "/labs/",
  "/case-studies/",
  "/about/",
  "/products/aegis-ssh-mcp/",
  "/products/aegis-api-mcp/",
  "/products/aegis-dns/",
  "/products/aegis-ai-dlp/",
  "/products/dns-blocking/",
  "/products/exploit-detections/",
  "/products/exposure-intelligence/",
  // Batch 3a: industries (medical offices is the longest), service
  // areas (Seneca per Content's blocks, Anderson/Greenville for the
  // whole price paragraphs), and the single-page ports.
  "/industries/medical-offices/",
  "/industries/manufacturing-defense/",
  "/industries/municipalities/",
  "/service-areas/seneca-sc/",
  "/service-areas/anderson-sc/",
  "/service-areas/greenville-sc/",
  "/compliance/",
  "/process/",
  "/faq/",
  "/local-first/",
  "/resources/policy-starter-kit/",
  "/project-fit/",
  "/company-facts/",
  // Batch 3b: technologies hub (grouped cards), guides, resources.
  "/technologies/",
  "/guides/",
  "/resources/",
];

test("text contrast in both themes on every batch page", async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    for (const theme of ["light", "dark"] as const) {
      await page.goto(`${path}?cb=b2-contrast-${theme}`);
      await page.evaluate(() => document.fonts.ready);
      if (theme === "dark") {
        await page
          .locator("footer")
          .getByRole("button", { name: "Dark", exact: true })
          .click();
        await page.waitForTimeout(200);
      }
      const failures = await auditContrast(page, "main");
      expect(
        failures,
        `contrast failures on ${path} in ${theme}: ${JSON.stringify(
          failures.slice(0, 6),
        )}`,
      ).toEqual([]);
    }
  }
});

test("'four sanitized' appears nowhere in out/", async () => {
  // Checked on the built export, not the dev server.
  const { readdir, readFile } = await import("node:fs/promises");
  const dirs = [
    "out/case-studies",
    "out/labs",
    ...(
      await readdir("out/products", { withFileTypes: true })
    )
      .filter((entry) => entry.isDirectory())
      .map((entry) => `out/products/${entry.name}`),
  ];
  for (const dir of dirs) {
    const html = await readFile(join(dir, "index.html"), "utf-8");
    expect(
      html.includes("four sanitized") || html.includes("Four sanitized"),
      `${dir}: the untrue count is gone`,
    ).toBe(false);
  }
  // The only page-twin route is /contact.md; the generated llms twins
  // live under out/llms.txt — check it too when present.
  let llms = "";
  try {
    llms = readFileSync("out/llms.txt", "utf-8");
  } catch {
    llms = "";
  }
  expect(
    llms.includes("four sanitized") || llms.includes("Four sanitized"),
    "out/llms.txt carries no untrue count",
  ).toBe(false);
});

test("no stray space before punctuation after a link, no paragraph over 60 words", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    await page.goto(`${path}?cb=b2-prose`);
    await page.evaluate(() => document.fonts.ready);
    const problems = await page.evaluate(() => {
      const out: string[] = [];
      // No visible " ," or " ." (double space or link-margin artifact).
      for (const p of document.querySelectorAll("main p, main li")) {
        const text = (p.textContent ?? "").replace(/\s+/g, " ");
        if (/ [,.;:]/.test(text) && / {2,}[,.]/.test(p.textContent ?? "")) {
          out.push(`space-punct: ${text.slice(0, 48)}`);
        }
        // 60-word paragraphs, block-level only. County price paragraphs
        // are exempt — Content ruled (batch 3) that Anderson's and
        // Greenville's published fixed-price lists stay whole. Link
        // enumerations (the company-facts category lists) are lists,
        // not prose walls.
        const linkCount = p.querySelectorAll("a").length;
        if (
          p.tagName === "P" &&
          !/\$[\d,]/.test(text) &&
          linkCount < 5
        ) {
          const words = text.trim().split(/\s+/).filter(Boolean).length;
          if (words > 60) out.push(`over-60 (${words}): ${text.slice(0, 48)}`);
        }
      }
      return out;
    });
    expect(
      problems,
      `${path}: ${JSON.stringify(problems.slice(0, 5))}`,
    ).toEqual([]);
  }
});

test("one button per destination in each band", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    await page.goto(`${path}?cb=b2-buttons`);
    const duplicates = await page.evaluate(() => {
      const band = document.querySelector("main .style-band");
      if (!band) return [];
      const seen = new Map<string, number>();
      for (const a of band.querySelectorAll("a[href], button")) {
        // The breadcrumb trail legitimately links each parent once.
        if (a.closest(".breadcrumbs")) continue;
        const href = a.getAttribute("href") ?? "";
        if (!href) continue;
        seen.set(href, (seen.get(href) ?? 0) + 1);
      }
      return [...seen.entries()]
        .filter(([, count]) => count > 1)
        .map(([href, count]) => `${href} x${count}`);
    });
    expect(duplicates, `${path}: ${duplicates.join(", ")}`).toEqual([]);
  }
});
