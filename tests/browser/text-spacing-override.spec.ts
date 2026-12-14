import { expect, test } from "@playwright/test";

// R-611 (WCAG 1.4.12 Text Spacing): the authored heading tracking was declared
// with !important inside a cascade layer, and the cascade reverses layer order
// for !important — so a low-vision reader's own letter-spacing override lost to
// it on every heading. The declarations are now unlayered and not !important, so
// a user override wins while the normal render keeps the authored values.
const OVERRIDE = [
  "*{line-height:1.5!important;letter-spacing:0.12em!important;word-spacing:0.16em!important}",
  "p{margin-bottom:2em!important}",
].join("");

const AUTHORED = [
  { path: "/", h1: -0.065, h2: -0.04, h3: -0.025 },
  { path: "/services/cybersecurity-services/", h1: -0.04, h2: -0.04, h3: -0.025 },
  { path: "/contact/", h1: -0.04, h2: -0.04, h3: null },
];

async function read(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const measure = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const style = getComputedStyle(element);
      const fontSize = parseFloat(style.fontSize);
      const letterSpacing = parseFloat(style.letterSpacing);
      return { fontSize, letterSpacing, em: letterSpacing / fontSize };
    };
    return {
      h1: measure("main h1"),
      h2: measure("main h2"),
      h3: measure("main h3"),
      navLink: measure("main nav a, header nav a"),
      button: measure(".button-primary"),
      paragraph: measure("main p"),
      lineHeight: document.querySelector("main p")
        ? getComputedStyle(document.querySelector("main p")!).lineHeight
        : null,
      wordSpacing: document.querySelector("main p")
        ? getComputedStyle(document.querySelector("main p")!).wordSpacing
        : null,
    };
  });
}

for (const authored of AUTHORED) {
  test(`${authored.path}: a user letter-spacing override reaches the headings`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const response = await page.goto(authored.path);
    expect(response?.status(), authored.path).toBe(200);
    await page.evaluate(() => document.fonts.ready);

    // Control: without the override the authored tracking is exactly today's.
    const normal = await read(page);
    expect(normal.h1, `${authored.path}: main h1 exists`).not.toBeNull();
    expect(normal.h2, `${authored.path}: main h2 exists`).not.toBeNull();
    expect(normal.h1!.em, `${authored.path}: authored h1 tracking`).toBeCloseTo(
      authored.h1,
      3,
    );
    expect(normal.h2!.em, `${authored.path}: authored h2 tracking`).toBeCloseTo(
      authored.h2,
      3,
    );
    if (authored.h3 === null) {
      expect(normal.h3, `${authored.path}: no h3 to measure`).toBeNull();
    } else {
      expect(
        normal.h3!.em,
        `${authored.path}: authored h3 tracking`,
      ).toBeCloseTo(authored.h3, 3);
    }

    // The WCAG 1.4.12 test stylesheet.
    await page.addStyleTag({ content: OVERRIDE });
    await page.waitForTimeout(100);
    const overridden = await read(page);

    for (const level of ["h1", "h2", "h3"] as const) {
      const row = overridden[level];
      if (!row) continue;
      expect(
        row.letterSpacing,
        `${authored.path}: main ${level} letter-spacing ${row.letterSpacing}px must reach 0.1195 x ${row.fontSize}px`,
      ).toBeGreaterThanOrEqual(0.1195 * row.fontSize);
    }

    // The rest of the page behaved correctly before this fix and must keep doing
    // so: 0.12em on links and buttons, 0.16em word spacing and 1.5 line-height.
    if (overridden.navLink) {
      expect(overridden.navLink.em, `${authored.path}: nav link 0.12em`).toBeCloseTo(
        0.12,
        2,
      );
    }
    if (overridden.button) {
      expect(overridden.button.em, `${authored.path}: button 0.12em`).toBeCloseTo(
        0.12,
        2,
      );
    }
    if (overridden.paragraph) {
      expect(
        overridden.paragraph.em,
        `${authored.path}: paragraph 0.12em`,
      ).toBeCloseTo(0.12, 2);
      expect(
        parseFloat(overridden.wordSpacing!),
        `${authored.path}: word spacing 0.16em`,
      ).toBeCloseTo(0.16 * overridden.paragraph.fontSize, 1);
      expect(
        parseFloat(overridden.lineHeight!) / overridden.paragraph.fontSize,
        `${authored.path}: line height 1.5`,
      ).toBeCloseTo(1.5, 1);
    }
  });
}
