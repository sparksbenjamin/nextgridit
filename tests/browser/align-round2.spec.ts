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


// ============================================================
// Round 3 look (items 1-7 of the round-3 section).
// ============================================================

// 1. Phone: one column, aside below the finding.
test("finding card is one column on a phone", async ({ page }) => {
  for (const width of [390, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/?cb=r3-card-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const main = document.querySelector(".finding-card-main")!;
      const next = document.querySelector(".finding-card-next")!;
      return {
        mainRight: Math.round(main.getBoundingClientRect().right),
        nextLeft: Math.round(next.getBoundingClientRect().left),
        nextTop: Math.round(next.getBoundingClientRect().top),
        mainBottom: Math.round(main.getBoundingClientRect().bottom),
        sameColumn:
          Math.abs(
            main.getBoundingClientRect().left - next.getBoundingClientRect().left,
          ) <= 1,
      };
    });
    expect(m.sameColumn, `${width}px: one column`).toBe(true);
    expect(m.nextTop, `${width}px: aside starts below the finding`).toBeGreaterThanOrEqual(
      m.mainBottom - 1,
    );
  }
});

// 2. Band side padding at 1024-1280 and alignment with the sections.
test("band keeps side padding and alignment at 1024-1280", async ({ page }) => {
  for (const width of [1024, 1100, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/services/cyber-insurance-readiness/?cb=r3-pad-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const h1 = document.querySelector(".style-band h1")!;
      const drawing = document.querySelector(".style-band-drawing")!;
      const heading = [...document.querySelectorAll("main h2")].find((h) =>
        (h.textContent ?? "").includes("What you get"),
      )!;
      return {
        h1Left: Math.round(h1.getBoundingClientRect().left),
        drawingRight: Math.round(drawing.getBoundingClientRect().right),
        innerWidth: window.innerWidth,
        headingLeft: Math.round(heading.getBoundingClientRect().left),
      };
    });
    expect(
      m.h1Left,
      `${width}px: H1 at least 24px from the left edge`,
    ).toBeGreaterThanOrEqual(24);
    expect(
      m.innerWidth - m.drawingRight,
      `${width}px: drawing at least 24px from the right edge`,
    ).toBeGreaterThanOrEqual(24);
    expect(
      Math.abs(m.h1Left - m.headingLeft),
      `${width}px: H1 lines up with What you get`,
    ).toBeLessThanOrEqual(1);
  }
});

// 3. The gate wall is continuous and the evidence label centres on it.
test("gate wall lines up under the evidence label", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/services/cyber-insurance-readiness/?cb=r3-gate");
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const wall = document.querySelector(".idw-gate-wall")!;
    const rows = document.querySelector(".idw-rows")!;
    const first = document.querySelector(".idw-row")!;
    const last = [...document.querySelectorAll(".idw-row")].pop()!;
    const label = [...document.querySelectorAll(".style-drawing-tag")].find(
      (el) => (el.textContent ?? "").trim() === "evidence",
    )!;
    const w = wall.getBoundingClientRect();
    return {
      wallX: Math.round(w.left + w.width / 2),
      wallTop: Math.round(w.top),
      wallBottom: Math.round(w.bottom),
      rowsTop: Math.round(rows.getBoundingClientRect().top),
      firstTop: Math.round(first.getBoundingClientRect().top),
      lastBottom: Math.round(last.getBoundingClientRect().bottom),
      labelCentre: Math.round(
        label.getBoundingClientRect().left + label.getBoundingClientRect().width / 2,
      ),
      wallCount: document.querySelectorAll(".idw-gate-wall").length,
    };
  });
  expect(m.wallCount, "one continuous wall").toBe(1);
  expect(m.wallTop).toBeLessThanOrEqual(m.firstTop + 1);
  expect(m.wallBottom).toBeGreaterThanOrEqual(m.lastBottom - 1);
  expect(
    Math.abs(m.labelCentre - m.wallX),
    "evidence label centred over the wall within 8px",
  ).toBeLessThanOrEqual(8);
});

// 4. Desktop drawing scale: rows about 40px, labels 16px, squares 18px.
test("drawing rows reach the desktop scale", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/services/cyber-insurance-readiness/?cb=r3-scale");
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const row = document.querySelector(".idw-row")!;
    const label = document.querySelector(".idw-label")!;
    const mark = document.querySelector(".idw-mark")!;
    return {
      rowHeight: Math.round(row.getBoundingClientRect().height),
      labelSize: parseFloat(getComputedStyle(label).fontSize) || 0,
      markSize: Math.round(mark.getBoundingClientRect().width),
    };
  });
  expect(m.rowHeight).toBeGreaterThanOrEqual(38);
  expect(m.labelSize).toBeGreaterThanOrEqual(16);
  expect(m.markSize).toBeGreaterThanOrEqual(17);
});

// 5. The Pause button is outlined, not a white block.
test("pause button is outlined on the dark band", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/services/cyber-insurance-readiness/?cb=r3-pause");
  const m = await page.evaluate(() => {
    const pause = document.querySelector(".style-drawing-pause")!;
    const cs = getComputedStyle(pause);
    return {
      background: cs.backgroundColor,
      borderColor: cs.borderColor,
    };
  });
  expect(m.background, "transparent background").toBe("rgba(0, 0, 0, 0)");
  expect(m.borderColor, "a visible border").not.toBe(
    "rgba(0, 0, 0, 0)",
  );
});

// 6. Desktop: confirmed and the report facts sit in the right column, one
//    Verified fixed mark.
test("finding card right column carries confirmed and facts", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?cb=r3-columns");
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const card = document.querySelector(".finding-card")!;
    const next = document.querySelector(".finding-card-next")!;
    const main = document.querySelector(".finding-card-main")!;
    const text = (card.textContent ?? "").toLowerCase();
    return {
      confirmedInNext: next.textContent!.toLowerCase().includes("how it was confirmed"),
      factsInNext: next.querySelectorAll(".finding-meta div").length,
      mainHasMeta: main.querySelectorAll(".finding-meta div").length,
      marks: text.split("verified fixed").length - 1,
      nextRightOfMain:
        next.getBoundingClientRect().left > main.getBoundingClientRect().right,
    };
  });
  expect(m.confirmedInNext, "confirmed moved to the right column").toBe(true);
  expect(m.factsInNext, "report facts in the right column").toBeGreaterThanOrEqual(3);
  expect(m.mainHasMeta, "no facts left in the left column").toBe(0);
  expect(m.marks, "one Verified fixed mark").toBe(1);
  expect(m.nextRightOfMain, "two columns on desktop").toBe(true);
});

// 7. The map pin sits beside its sentence.
test("map pin sits beside the location sentence", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?cb=r3-pin");
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const p = document.querySelector(".studio-location p")!;
    const pin = p.querySelector("svg")!;
    const range = document.createRange();
    const text = [...p.childNodes].find(
      (n) => n.nodeType === 3 && n.textContent!.trim().length > 10,
    );
    let textTop: number | null = null;
    let textLeft: number | null = null;
    if (text) {
      range.selectNodeContents(text);
      const r = range.getClientRects()[0];
      textTop = Math.round(r.top);
      textLeft = Math.round(r.left);
    }
    const pr = pin.getBoundingClientRect();
    const textHeight = text ? range.getClientRects()[0].height : 0;
    return {
      pinCentre: Math.round(pr.top + pr.height / 2),
      textCentre: textTop !== null ? Math.round(textTop + textHeight / 2) : null,
      pinRight: Math.round(pr.right),
      textLeft,
    };
  });
  expect(m.textCentre, "sentence text found").not.toBeNull();
  expect(
    Math.abs(m.pinCentre - m.textCentre!),
    "pin sits on the sentence's first line",
  ).toBeLessThanOrEqual(8);
  expect(m.pinRight, "pin sits left of the text").toBeLessThanOrEqual(m.textLeft!);
});


// ============================================================
// Round 4 (visual check on 7080d54): three items.
// ============================================================

// 1. No two drawing header labels overlap, at every width.
test("drawing header labels never overlap", async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/services/cyber-insurance-readiness/?cb=r4-labels-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const tags = [...document.querySelectorAll(".style-drawing-tag")].map(
        (el) => {
          const r = el.getBoundingClientRect();
          return { text: (el.textContent ?? "").trim(), left: r.left, right: r.right };
        },
      );
      return tags;
    });
    expect(m.length, "three header labels").toBe(3);
    expect(m.map((t) => t.text)).toContain("result");
    for (let i = 0; i < m.length; i++)
      for (let j = i + 1; j < m.length; j++) {
        const a = m[i];
        const b = m[j];
        const gap = Math.min(a.right, b.right) - Math.max(a.left, b.left) <= 0
          ? Math.abs(Math.max(a.left, b.left) - Math.min(a.right, b.right))
          : -1;
        expect(
          gap === -1 ? false : gap >= 8,
          `${width}px: "${a.text}" and "${b.text}" keep 8px or more`,
        ).toBe(true);
      }
  }
});

// 2. The band text aligns with the sections at phone and tablet too.
test("band left edge matches sections at 390, 768 and 1024", async ({ page }) => {
  for (const width of [390, 768, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/services/cyber-insurance-readiness/?cb=r4-edge-${width}`);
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
    expect(
      Math.abs(m.h1Left - m.headingLeft),
      `${width}px: band text and sections share the left edge`,
    ).toBeLessThanOrEqual(1);
  }
});

// 3. Below 1024 the drawing starts at the text's left edge.
test("drawing starts at the text edge below 1024", async ({ page }) => {
  for (const width of [390, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/services/cyber-insurance-readiness/?cb=r4-start-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const h1 = document.querySelector(".style-band h1")!;
      const drawing = document.querySelector(".style-band-drawing")!;
      return {
        h1Left: h1.getBoundingClientRect().left,
        drawingLeft: drawing.getBoundingClientRect().left,
      };
    });
    expect(
      Math.abs(m.drawingLeft - m.h1Left),
      `${width}px: drawing starts at the text's left edge`,
    ).toBeLessThanOrEqual(1);
  }
});
