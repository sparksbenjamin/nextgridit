import { expect, test } from "@playwright/test";

// R-838 (excellence bar 5, polish): no heading may wrap to a one-word last
// line at 390/768/1440. Measured live before the fix, /products/aegis-waf/
// was the worst page: "A clear path betweenthe internet and your app." and
// "Four requests.Four recorded outcomes." wrapped with one word alone on
// their final lines (and the missing {" "} before the removed <br /> glued
// words together for text extraction), and the use-case card title
// "Self-hosted websites" wrapped to one word at the 3-column grid.
// The fix: no hard <br /> in the section headings, text-wrap: balance on
// .aegis-page h2, and a smaller .aegis-use-cases h3 so two-word titles fit.

const WIDTHS: Array<[number, number]> = [
  [390, 844],
  [768, 1024],
  [1440, 900],
];

test("/products/aegis-waf/ headings never end on a one-word line", async ({
  page,
}) => {
  for (const [width, height] of WIDTHS) {
    await page.setViewportSize({ width, height });
    await page.goto(`/products/aegis-waf/?cb=r838-orphans-${width}`);
    await page.evaluate(() => document.fonts.ready);

    const orphans = await page.evaluate(() => {
      const out: Array<{ tag: string; text: string; lines: number }> = [];
      for (const el of document.querySelectorAll("h1, h2, h3, h4")) {
        const tops: number[] = [];
        for (let i = 0; i < el.childNodes.length; i++) {
          const n = el.childNodes[i];
          if (n.nodeType !== 3) continue;
          const parts = (n.textContent ?? "").split(/(\s+)/).filter((part) => part.trim());
          let pos = 0;
          for (const part of parts) {
            const start = (n.textContent ?? "").indexOf(part, pos);
            pos = start + part.length;
            const r = document.createRange();
            r.setStart(n, start);
            r.setEnd(n, start + part.length);
            const rect = r.getBoundingClientRect();
            if (rect.width > 0) tops.push(Math.round(rect.top));
          }
        }
        if (!tops.length) continue;
        const lastTop = Math.max(...tops);
        const lastLineWords = tops.filter((t) => t === lastTop).length;
        const lineCount = new Set(tops).size;
        if (lineCount > 1 && lastLineWords === 1) {
          out.push({
            tag: el.tagName,
            text: (el.textContent ?? "").trim().slice(0, 60),
            lines: lineCount,
          });
        }
      }
      return out;
    });
    expect(orphans, `${width}px: no one-word last lines`).toEqual([]);

    // The glued-word defect stays fixed for EVERY heading on the page: a
    // hand-placed <br /> inside a heading must have real whitespace on one
    // side of it in the served DOM, or text extraction and screen readers
    // concatenate the halves without a space (Review's R-838 round-1 finding:
    // three more H2s glued words exactly this way).
    const glued = await page.evaluate(() => {
      const out: Array<{ tag: string; text: string }> = [];
      for (const el of document.querySelectorAll("h1, h2, h3, h4")) {
        for (const br of el.querySelectorAll("br")) {
          const prev = br.previousSibling?.textContent ?? "";
          const next = br.nextSibling?.textContent ?? "";
          if (!/\s$/.test(prev) && !/^\s/.test(next)) {
            out.push({
              tag: el.tagName,
              text: (el.textContent ?? "").trim().slice(0, 60),
            });
            break;
          }
        }
      }
      return out;
    });
    expect(glued, `${width}px: every heading <br> keeps its spaces`).toEqual([]);

    // The two rebalanced H2s keep their words too (they have no <br> left, so
    // the junction check above cannot cover them).
    const prompt = await page
      .getByRole("heading", { level: 2 })
      .filter({ hasText: "The prompt asks. Aegis refuses." })
      .textContent();
    expect(prompt).toContain("Aegis refuses.");
    // WAF page redesign (2026-12-30): the install section heading replaces
    // the old "One line in a terminal." H2.
    const install = await page
      .getByRole("heading", { level: 2 })
      .filter({ hasText: "Install it with one line" })
      .textContent();
    expect(install).toContain("Install it with one line");
  }
});
