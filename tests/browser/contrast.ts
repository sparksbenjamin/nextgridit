import type { Locator, Page } from "@playwright/test";

// Shared visual-contrast audit (products visual fixes, 2026-12-30): walks
// every visible text element in a scope, resolves its effective background
// by composing alpha-transparent ancestors, and reports WCAG ratios below
// 4.5:1 (3:1 for large text). Used by the products page, the homepage rings
// and the Aegis WAF page — every surface with pinned design colours.

export type ContrastFailure = {
  tag: string;
  text: string;
  detail: string;
};

// The evaluated function must be self-contained: page.evaluate serializes
// it without its closure, so constants are inlined (3:1 for large text).
const auditScript = (scope: string) => {
    const failures: ContrastFailure[] = [];
    const root = document.querySelector(scope);
    if (!root) return failures;
    const parse = (value: string) => {
      const m = value.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const p = m[1].split(",").map((x) => Number(x.trim()));
      return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 };
    };
    const lum = (c: { r: number; g: number; b: number }) => {
      const ch = (v: number) => {
        const x = v / 255;
        return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
    };
    const composite = (
      fg: { r: number; g: number; b: number; a: number },
      bg: { r: number; g: number; b: number; a?: number },
    ) => ({
      r: fg.r * fg.a + bg.r * (1 - fg.a),
      g: fg.g * fg.a + bg.g * (1 - fg.a),
      b: fg.b * fg.a + bg.b * (1 - fg.a),
      a: 1,
    });
    const backgroundOf = (el: Element) => {
      let node: Element | null = el;
      let acc: { r: number; g: number; b: number; a: number } | null = null;
      while (node) {
        const bg = parse(getComputedStyle(node).backgroundColor);
        if (bg && bg.a >= 1) {
          return acc ? composite(acc, bg) : bg;
        }
        if (bg && bg.a > 0) acc = acc ? composite(acc, bg) : bg;
        node = node.parentElement;
      }
      return acc ?? parse("rgb(255,255,255)")!;
    };
    const walkers = root.querySelectorAll(
      "h1, h2, h3, h4, p, li, summary, dt, dd, a, button, span, strong",
    );
    for (const el of walkers) {
      if (!(el instanceof HTMLElement)) continue;
      if (!el.textContent?.trim()) continue;
      // Wrappers are audited too: their colour is what their direct text
      // nodes render with, and children get audited on their own pass.
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || style.display === "none") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const color = parse(style.color);
      const bg = backgroundOf(el);
      if (!color) continue;
      const ratio =
        (Math.max(lum(color), lum(bg)) + 0.05) /
        (Math.min(lum(color), lum(bg)) + 0.05);
      const fontSize = Number.parseFloat(style.fontSize);
      const bold = Number.parseInt(style.fontWeight, 10) >= 700;
      const large = fontSize >= 24 || (fontSize >= 19 && bold);
      const threshold = large ? 3 : 4.5;
      if (ratio < threshold) {
        failures.push({
          tag: el.tagName,
          text: el.textContent.trim().slice(0, 40),
          detail: `${ratio.toFixed(2)}:1 ${style.fontSize} on rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})`,
        });
      }
    }
  return failures;
};

export async function auditContrast(
  page: Page,
  scope: string,
): Promise<ContrastFailure[]> {
  // 3:1 for large text per the handoff.
  return page.evaluate(auditScript, scope);
}

export async function toggleDarkTheme(page: Page) {
  await page.goto("/?cb=contrast-theme");
  await page.locator("footer").getByRole("button", { name: "Dark", exact: true }).click();
  await page.locator("footer").scrollIntoViewIfNeeded();
}

export async function expectVisibleCount(locator: Locator, n: number) {
  const count = await locator.count();
  return count === n;
}
