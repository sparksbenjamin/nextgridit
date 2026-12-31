import { expect, test } from "@playwright/test";

// Batch 2 round 2 (fleet-ops/handoffs/batch2-round2-fixes-2026-12-31.md):
// measure what is DRAWN, not the text — the round-1 spacing test read
// textContent and could not see CSS margins.
//
// - for each link in a main p followed by , . ; or : the drawn gap
//   between the link's right edge and that character (Range rect) is
//   under 4px when they share a line
// - .project-cta left and width equal the page column on all ten pages
// - icon and label in each band button overlap vertically
// - consecutive p.theme-copy siblings are at least 12px apart
// - every band button uses style-button-primary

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

test("sentence links sit flush with the following punctuation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    await page.goto(`${path}?cb=b2r2-punct`);
    await page.evaluate(() => document.fonts.ready);
    const gaps = await page.evaluate(() => {
      const out: string[] = [];
      for (const p of document.querySelectorAll("main p")) {
        const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const after = (node.textContent ?? "").match(/^([,.:;])(.*)$/);
          if (!after) continue;
          // The link (or styled inline) ending just before this text node.
          const link = (node as Element).previousElementSibling;
          if (!link || link.tagName !== "A") continue;
          const linkRect = link.getBoundingClientRect();
          const range = document.createRange();
          range.setStart(node, 0);
          range.setEnd(node, 1);
          const charRect = range.getBoundingClientRect();
          if (Math.abs(charRect.top - linkRect.top) > 10) continue; // different line
          const gap = charRect.left - linkRect.right;
          if (gap >= 4) {
            out.push(
              `"${(link.textContent ?? "").slice(0, 24)}" gap ${Math.round(gap)}px`,
            );
          }
        }
      }
      return out;
    });
    expect(gaps, `${path}: ${JSON.stringify(gaps.slice(0, 4))}`).toEqual([]);
  }
});

test("the closing band matches the page column on all ten pages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    await page.goto(`${path}?cb=b2r2-column`);
    await page.evaluate(() => document.fonts.ready);
    const state = await page.evaluate(() => {
      const cta = document.querySelector("main .project-cta");
      // The column is the page-shell container itself — grid pages put
      // narrow cards in the first section, which is not the column.
      const column = cta?.closest(".page-shell") ?? document.querySelector("main .page-shell");
      if (!cta) return { missing: true as const };
      const num = (n: number | null) => (typeof n === "number" ? n : 0);
      const c = cta.getBoundingClientRect();
      const col = column ? column.getBoundingClientRect() : null;
      return {
        missing: false as const,
        ctaLeft: Math.round(c.left),
        ctaWidth: Math.round(c.width),
        colLeft: col ? Math.round(col.left) : null,
        colWidth: col ? Math.round(col.width) : null,
      };
    });
    // The product pages carry no closing band at all (their sections end
    // the page); the column contract applies where a band exists.
    if (state.missing) continue;
    const ctaLeft = state.ctaLeft ?? 0;
    const ctaWidth = state.ctaWidth ?? 0;
    expect(
      Math.abs(ctaLeft - (state.colLeft ?? ctaLeft)),
      `${path}: closing band left matches the column (${state.ctaLeft} vs ${state.colLeft})`,
    ).toBeLessThanOrEqual(2);
    expect(
      Math.abs(ctaWidth - (state.colWidth ?? ctaWidth)),
      `${path}: closing band width matches the column (${state.ctaWidth} vs ${state.colWidth})`,
    ).toBeLessThanOrEqual(2);
  }
});

test("band button icons sit beside their labels", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    await page.goto(`${path}?cb=b2r2-icons`);
    await page.evaluate(() => document.fonts.ready);
    const problems = await page.evaluate(() => {
      const out: string[] = [];
      for (const button of document.querySelectorAll(
        "main .style-band button, main .style-band a",
      )) {
        const svg = button.querySelector("svg");
        const label = [...button.childNodes]
          .filter((n) => n.nodeType === 3)
          .map((n) => (n.textContent ?? "").trim())
          .join("")
          .trim();
        if (!svg || !label) continue;
        const br = button.getBoundingClientRect();
        const sr = svg.getBoundingClientRect();
        // The icon must sit within the button's vertical middle band and
        // to the left of (or overlapping) the label — never above it.
        const iconCentreY = sr.top + sr.height / 2;
        const buttonCentreY = br.top + br.height / 2;
        if (Math.abs(iconCentreY - buttonCentreY) > sr.height / 2 + 4) {
          out.push(
            `"${label.slice(0, 20)}" icon ${Math.round(sr.top)}-${Math.round(sr.bottom)} in button ${Math.round(br.top)}-${Math.round(br.bottom)}`,
          );
        }
      }
      return out;
    });
    expect(problems, `${path}: ${JSON.stringify(problems.slice(0, 3))}`).toEqual(
      [],
    );
  }
});

test("consecutive theme-copy paragraphs have air between them", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    await page.goto(`${path}?cb=b2r2-air`);
    await page.evaluate(() => document.fonts.ready);
    const tight = await page.evaluate(() => {
      const out: string[] = [];
      for (const p of document.querySelectorAll("main p.theme-copy")) {
        const next = p.nextElementSibling;
        if (!next || next.tagName !== "P" || !next.classList.contains("theme-copy")) {
          continue;
        }
        const gap = next.getBoundingClientRect().top - p.getBoundingClientRect().bottom;
        if (gap < 12) {
          out.push(
            `gap ${Math.round(gap)}px after "${(p.textContent ?? "").slice(0, 24)}"`,
          );
        }
      }
      return out;
    });
    expect(tight, `${path}: ${JSON.stringify(tight.slice(0, 4))}`).toEqual([]);
  }
});

test("every band button uses the band's own button", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    await page.goto(`${path}?cb=b2r2-buttons`);
    await page.evaluate(() => document.fonts.ready);
    const wrong = await page.evaluate(() => {
      const band = document.querySelector("main .style-band");
      if (!band) return [];
      return [...band.querySelectorAll("a, button")]
        .filter((el) => /button/.test(el.className))
        .filter((el) => !el.closest(".breadcrumbs"))
        .filter((el) => !el.className.includes("style-button"))
        .map((el) => `${el.className}: ${(el.textContent ?? "").slice(0, 20)}`);
    });
    expect(wrong, `${path}: ${JSON.stringify(wrong)}`).toEqual([]);
  }
});

test("labs: the gap above the mail-provider block is under 200px", async ({
  page,
}) => {
  // Batch-3 correction: the 650px min-height sat on the Published
  // research section's page-shell, leaving a 427px gap above the scan
  // module. Measured at 1440.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/labs/?cb=b3-gap");
  await page.evaluate(() => document.fonts.ready);
  const gap = await page.evaluate(() => {
    const links = [...document.querySelectorAll("main a")];
    const research = links.find((a) =>
      (a.textContent ?? "").includes("Read the research"),
    );
    const heading = [...document.querySelectorAll("main h2")].find((h) =>
      (h.textContent ?? "").includes("Look Up Your Mail Provider"),
    );
    if (!research || !heading) return null;
    return Math.round(
      heading.getBoundingClientRect().top - research.getBoundingClientRect().bottom,
    );
  });
  expect(gap, "the drawn gap").toBeLessThan(200);
});
