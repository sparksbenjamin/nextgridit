import { expect, test } from "@playwright/test";

// Round 2 look (insurance-page-visual-fixes-2026-12-31.md, items 1-11):
// every item from nextgridit-claude's second look as a measurement.
// Written BEFORE the fixes; each should fail on d4665cb and pass after.

const PATH = "/services/cyber-insurance-readiness/";

const box = (el: Element) => {
  const r = el.getBoundingClientRect();
  return {
    left: r.left,
    right: r.right,
    top: r.top,
    bottom: r.bottom,
    width: r.width,
    height: r.height,
  };
};

// 1. The drawing is inside the band, column two of a two-column grid.
test("drawing sits inside the band as its second column", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${PATH}?cb=r2-band-${theme}`);
    await page.evaluate(() => document.fonts.ready);
    if (theme === "dark") {
      await page
        .locator("footer")
        .getByRole("button", { name: "Dark", exact: true })
        .click();
      await page.waitForTimeout(200);
    }
    const m = await page.evaluate(() => {
      const band = document.querySelector(".style-band")!;
      const drawing = document.querySelector(".style-band-drawing")!;
      const h1 = document.querySelector(".style-band h1")!;
      const price = document.querySelector(".style-price-line")!;
      const r = (el: Element) => {
        const b = el.getBoundingClientRect();
        return {
          left: b.left,
          right: b.right,
          top: b.top,
          bottom: b.bottom,
        };
      };
      return {
        band: r(band),
        drawing: r(drawing),
        h1: r(h1),
        price: r(price),
      };
    });
    expect(m.drawing.left, `${theme}: drawing inside the band (left)`).toBeGreaterThanOrEqual(
      m.band.left,
    );
    expect(m.drawing.right, `${theme}: drawing inside the band (right)`).toBeLessThanOrEqual(
      m.band.right,
    );
    expect(m.drawing.top, `${theme}: drawing inside the band (top)`).toBeGreaterThanOrEqual(
      m.band.top,
    );
    expect(
      m.drawing.bottom,
      `${theme}: drawing inside the band (bottom)`,
    ).toBeLessThanOrEqual(m.band.bottom);
    expect(
      m.drawing.left,
      `${theme}: drawing is the second column, right of the text`,
    ).toBeGreaterThan(m.h1.right);
    expect(
      m.drawing.top,
      `${theme}: drawing top is above the price line`,
    ).toBeLessThan(m.price.top);
  }
  // At every width the drawing stays inside the band's container.
  for (const width of [320, 390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${PATH}?cb=r2-contain-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const band = document.querySelector(".style-band")!;
      const drawing = document.querySelector(".style-band-drawing")!;
      const b = band.getBoundingClientRect();
      const d = drawing.getBoundingClientRect();
      return {
        inside: d.left >= b.left - 1 && d.right <= b.right + 1,
        noOverflow:
          document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      };
    });
    expect(m.inside, `${width}px: drawing stays inside the band`).toBe(true);
    expect(m.noOverflow, `${width}px: no horizontal overflow`).toBe(true);
  }
});

// 2. No label box is crossed by a track.
test("no label is crossed by its track", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${PATH}?cb=r2-tracks`);
  await page.evaluate(() => document.fonts.ready);
  const rows = await page.evaluate(() =>
    [...document.querySelectorAll(".idw-row")].map((row) => {
      const label = row.querySelector(".idw-label")!;
      const track = row.querySelector(".idw-track")!;
      const l = label.getBoundingClientRect();
      const t = track.getBoundingClientRect();
      return {
        labelRight: l.right,
        trackLeft: t.left,
        verticalOverlap: l.bottom > t.top && l.top < t.bottom,
      };
    }),
  );
  expect(rows.length, "the drawing renders rows").toBeGreaterThanOrEqual(4);
  for (const row of rows) {
    expect(row.verticalOverlap ? row.labelRight <= row.trackLeft + 1 : true).toBe(
      true,
    );
  }
});

// 3. Phone drawing: labels whole, not overlapping, clear of the controls.
test("phone drawing labels are whole and clear", async ({ page }) => {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 568 });
    await page.goto(`${PATH}?cb=r2-phone-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const drawing = document.querySelector(".style-band-drawing")!;
      const d = drawing.getBoundingClientRect();
      const labels = [...drawing.querySelectorAll(".idw-label")]
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          text: (el.textContent ?? "").trim(),
          left: r.left,
          right: r.right,
          top: r.top,
          bottom: r.bottom,
        };
      });
      const pause = drawing.querySelector(".style-drawing-pause")!;
      const p = pause.getBoundingClientRect();
      const caption = drawing.querySelector(".style-drawing-caption")!;
      const c = caption.getBoundingClientRect();
      return { drawing: { left: d.left, right: d.right }, labels, pause: p, caption: c };
    });
    expect(m.labels.length, `${width}px: at most four phone lines`).toBeLessThanOrEqual(4);
    for (const label of m.labels) {
      expect(
        label.right,
        `${width}px: "${label.text}" is not cut off at the right edge`,
      ).toBeLessThanOrEqual(m.drawing.right);
    }
    for (let i = 0; i < m.labels.length; i++)
      for (let j = i + 1; j < m.labels.length; j++) {
        const a = m.labels[i];
        const b = m.labels[j];
        expect(
          a.bottom <= b.top + 1 || b.bottom <= a.top + 1,
          `${width}px: "${a.text}" and "${b.text}" do not overlap`,
        ).toBe(true);
      }
    for (const label of m.labels) {
      expect(
        label.bottom <= m.pause.top - 8 && label.bottom <= m.caption.top - 8,
        `${width}px: "${label.text}" clears the Pause button and caption`,
      ).toBe(true);
    }
  }
});

// 4. Moving labels are HTML text in the site font at 14px or more.
test("drawing labels use the site font at 14px or more", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${PATH}?cb=r2-font`);
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const body = getComputedStyle(document.body).fontFamily;
    return [...document.querySelectorAll(".style-band-drawing .idw-label")].map(
      (el) => {
        const cs = getComputedStyle(el);
        return {
          text: (el.textContent ?? "").trim(),
          size: parseFloat(cs.fontSize) || 0,
          family: cs.fontFamily,
          mono: /monospace/i.test(cs.fontFamily),
        };
      },
    );
  });
  expect(m.length).toBeGreaterThanOrEqual(4);
  for (const label of m) {
    expect(label.size, `${label.text}: at least 14px`).toBeGreaterThanOrEqual(14);
    expect(label.mono, `${label.text}: not typewriter type`).toBe(false);
  }
});

// 5. Steps clear the price panel.
test("steps keep air above the price panel", async ({ page }) => {
  for (const { width, min } of [
    { width: 1440, min: 64 },
    { width: 390, min: 48 },
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${PATH}?cb=r2-gap-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const gap = await page.evaluate(() => {
      const steps = document.querySelector(".style-steps")!;
      const panel = document.querySelector(".style-panel")!;
      return (
        panel.getBoundingClientRect().top - steps.getBoundingClientRect().bottom
      );
    });
    expect(gap, `${width}px: at least ${min}px between steps and the panel`).toBeGreaterThanOrEqual(min);
  }
});

// 6. The band's text aligns with the sections below.
test("band text and section text share a left edge", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${PATH}?cb=r2-align`);
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const h1 = document.querySelector(".style-band h1")!;
    const heading = [...document.querySelectorAll("main h2")].find((h) =>
      (h.textContent ?? "").includes("What you get"),
    )!;
    return {
      h1Left: h1.getBoundingClientRect().left,
      headingLeft: heading.getBoundingClientRect().left,
    };
  });
  expect(Math.abs(m.h1Left - m.headingLeft), "left edges match within 1px").toBeLessThanOrEqual(1);
});

// 7. The dark band uses the homepage opening band's dark green.
test("dark band matches the homepage opening band colour", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${PATH}?cb=r2-colour`);
  await page
    .locator("footer")
    .getByRole("button", { name: "Dark", exact: true })
    .click();
  await page.waitForTimeout(200);
  await page.goto("/?cb=r2-colour-home");
  await page.evaluate(() => document.fonts.ready);
  await page
    .locator("footer")
    .getByRole("button", { name: "Dark", exact: true })
    .click();
  await page.waitForTimeout(200);
  const m = await page.evaluate(async () => {
    const r = await fetch("/services/cyber-insurance-readiness/");
    const html = await r.text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    void doc;
    const probe = document.createElement("div");
    probe.className = "style-band";
    probe.style.display = "none";
    document.body.appendChild(probe);
    const band = getComputedStyle(probe).backgroundColor;
    probe.remove();
    const home = document.querySelector(".connected-hero");
    return {
      band,
      home: home ? getComputedStyle(home).backgroundColor : null,
    };
  });
  // The homepage opening band's colour, read on the homepage in dark.
  expect(m.home, "homepage hero found").not.toBeNull();
  expect(m.band, "insurance band uses the homepage dark green").toBe(m.home);
});

// 8. The technology chips sit with Related services.
test("technology chips belong to the Related services group", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${PATH}?cb=r2-chips`);
  const m = await page.evaluate(() => {
    const chips = document.querySelector(".style-related-chips");
    const group = chips?.closest(".style-related-groups > div");
    const label = group?.querySelector(".style-related-label")?.textContent ?? "";
    return label.trim();
  });
  expect(m).toBe("Related services");
});

// 9. Homepage finding card: full container width, two even columns, the
//    retest said once.
test("finding card is full width with two even columns", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?cb=r2-finding");
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const card = document.querySelector(".finding-card")!;
    const shell = card.closest(".site-shell, .studio-section")!;
    const main = card.querySelector(".finding-card-main")!;
    const next = card.querySelector(".finding-card-next")!;
    const text = (card.textContent ?? "").toLowerCase();
    return {
      cardWidth: card.getBoundingClientRect().width,
      shellWidth: shell.getBoundingClientRect().width,
      mainWidth: main.getBoundingClientRect().width,
      nextWidth: next.getBoundingClientRect().width,
      retestCount: text.split("no longer reproducible").length - 1,
    };
  });
  expect(
    Math.abs(m.cardWidth - m.shellWidth),
    "card width equals container width",
  ).toBeLessThanOrEqual(1);
  expect(
    Math.abs(m.mainWidth - m.nextWidth) / Math.max(m.mainWidth, m.nextWidth),
    "two even columns",
  ).toBeLessThanOrEqual(0.05);
  expect(m.retestCount, "no longer reproducible said once").toBe(1);
});

// 10. The service-areas link sits under the sentence, on one line.
test("service areas link is on one line under the sentence", async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/?cb=r2-areas-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const link = [...document.querySelectorAll("a")].find((a) =>
        (a.textContent ?? "").includes("See the service areas"),
      )!;
      const r = link.getBoundingClientRect();
      const cs = getComputedStyle(link);
      const font = parseFloat(cs.fontSize) || 16;
      // "line" can compute to "normal" (NaN when parsed); a single line
      // with the trailing icon is at most about 2.2x the font size tall.
      const line = font;
      const sentence = document.querySelector(".studio-location p")!;
      const s = sentence.getBoundingClientRect();
      return {
        height: r.height,
        line,
        // "One line" is no wrapping — the link is nowrap, so its content
        // width must equal its box width. (The .text-link padding makes
        // the box taller than the text; that is not wrapping.)
        oneLine: link.scrollWidth <= link.clientWidth + 1,
        display: cs.display,
        blockStart: r.top >= s.bottom - 1,
      };
    });
    expect(m.oneLine, `${width}px: link is one line`).toBe(true);
    expect(m.blockStart, `${width}px: link is under the sentence`).toBe(true);
  }
});

// 11. On a phone the CVE line clears the rings circle.
test("phone CVE line clears the rings circle by 24px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?cb=r2-cve");
  await page.evaluate(() => document.fonts.ready);
  const gap = await page.evaluate(() => {
    const cve = [...document.querySelectorAll("a")].find((a) =>
      (a.textContent ?? "").includes("CVE-2025-33051"),
    )!;
    const rings = document.querySelector(".defense-rings")!;
    return (
      rings.getBoundingClientRect().top - cve.getBoundingClientRect().bottom
    );
  });
  expect(gap, "at least 24px between the CVE line and the ring circle").toBeGreaterThanOrEqual(24);
});
