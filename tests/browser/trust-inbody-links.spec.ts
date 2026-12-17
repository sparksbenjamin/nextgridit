import { expect, test } from "@playwright/test";

// R-763: the trust path dead-ended outside the footer. The HIPAA assessment page
// had no in-body forward link to the company facts, and /company-facts/ had none
// to the privacy policy, so a due-diligence reader could only reach either from
// the footer column. Both links now sit in the page body with neutral labels
// taken from the destination pages' own titles.
const cases = [
  {
    from: "/services/hipaa-security-assessment/",
    href: "/company-facts/",
    label: /company facts/i,
  },
  {
    from: "/company-facts/",
    href: "/privacy/",
    label: /privacy policy/i,
  },
];

for (const entry of cases) {
  for (const { width, height } of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`${entry.from} links ${entry.href} from its body at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const response = await page.goto(entry.from);
      expect(response?.status(), entry.from).toBe(200);
      await page.evaluate(() => document.fonts.ready);

      const state = await page.evaluate((href) => {
        const main = document.querySelector("main");
        const anchors = [
          ...(main?.querySelectorAll(`a[href="${href}"]`) ?? []),
        ].filter((anchor) => {
          const rect = anchor.getBoundingClientRect();
          const style = getComputedStyle(anchor);
          return (
            rect.width > 1 &&
            rect.height > 1 &&
            style.visibility !== "hidden" &&
            style.display !== "none"
          );
        });
        const first = anchors[0] as HTMLElement | undefined;
        return {
          count: anchors.length,
          text: (first?.textContent ?? "").replace(/\s+/g, " ").trim(),
          inHeader: Boolean(first?.closest("header")),
          inFooter: Boolean(first?.closest("footer")),
        };
      }, entry.href);

      expect(
        state.count,
        `${width}px: a visible in-body link to ${entry.href}`,
      ).toBeGreaterThanOrEqual(1);
      expect(state.text, `${width}px: neutral label from the destination title`).toMatch(
        entry.label,
      );
      expect(state.inHeader, `${width}px: not in the header`).toBe(false);
      expect(state.inFooter, `${width}px: not in the footer`).toBe(false);

      const target = await page.request.get(entry.href);
      expect(target.status(), `${entry.href} answers 200`).toBe(200);
    });
  }
}
