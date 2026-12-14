import { expect, test } from "@playwright/test";

// R-600 (amended): on the seven /resources/policy-starter-kit/<slug>/ pages the
// breadcrumb trail wraps to two lines at 390x844 — the full-text outcome R-549
// chose over ellipsis. A single line is not reachable at this type size (the
// trails need 356-470 px against a 350 px row), so the contract is: at most two
// lines, and no crumb is clipped, ellipsised or dropped to get there.
const SLUGS = [
  "ai-acceptable-use-policy",
  "company-computer-use-policy",
  "employee-offboarding-access-checklist",
  "mobile-device-byod-policy",
  "msp-transition-checklist",
  "password-and-mfa-policy",
  "vendor-access-policy",
];

function readTrail() {
  const nav = document.querySelector('nav[aria-label*="readcrumb" i]');
  if (!nav) return null;
  const crumbs = [...nav.querySelectorAll("a, span")];
  const tops = [...new Set(crumbs.map((el) => Math.round(el.getBoundingClientRect().top)))];
  return {
    navRight: Math.round(nav.getBoundingClientRect().right),
    lines: tops.length,
    crumbCount: crumbs.length,
    crumbs: crumbs.map((el) => {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return {
        text: (el.textContent ?? "").replace(/\s+/g, " ").trim(),
        width: Math.round(rect.width),
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        textOverflow: style.textOverflow,
        whiteSpace: style.whiteSpace,
      };
    }),
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  };
}

test("/resources/policy-starter-kit/* trails may wrap to two lines at 390 without clipping a crumb", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const slug of SLUGS) {
    const path = `/resources/policy-starter-kit/${slug}/`;
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    const trail = await page.evaluate(readTrail);
    expect(trail, `${path} renders a breadcrumb trail`).not.toBeNull();

    // Two lines are allowed; a third means the row is being squeezed further.
    expect(
      trail!.lines,
      `${path} trail is at most two lines (measured ${trail!.lines})`,
    ).toBeLessThanOrEqual(2);

    // Nothing dropped: Home / Resources / Policy Starter Kit / <policy>.
    expect(trail!.crumbCount, `${path} keeps every crumb`).toBeGreaterThanOrEqual(
      4,
    );

    for (const crumb of trail!.crumbs) {
      if (!crumb.text) continue; // the separators carry no text
      expect(
        crumb.text.length,
        `${path} crumb "${crumb.text}" keeps its text`,
      ).toBeGreaterThan(0);
      // Full text rendered: the box is not narrower than its own content and no
      // ellipsis is applied.
      expect(
        crumb.scrollWidth,
        `${path} crumb "${crumb.text}" is not clipped (${crumb.scrollWidth} <= ${crumb.clientWidth})`,
      ).toBeLessThanOrEqual(crumb.clientWidth + 1);
      expect(
        crumb.textOverflow,
        `${path} crumb "${crumb.text}" is not ellipsised`,
      ).not.toBe("ellipsis");
    }

    expect(
      trail!.navRight,
      `${path} trail right edge inside 390`,
    ).toBeLessThanOrEqual(390);
    expect(
      trail!.scrollWidth,
      `${path} no horizontal overflow`,
    ).toBeLessThanOrEqual(trail!.clientWidth);
  }
});
