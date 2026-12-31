import { expect, test } from "@playwright/test";

// Batch 3b round 1 (fleet-ops/handoffs/batch3b-round1-fixes-2026-12-31.md).
// Shown red on 389029d first.

const norm = (t: string) => t.replace(/\s+/g, " ").trim().replace(/[.]$/, "");

test("every style-band runs the full window width", async ({ page }) => {
  test.setTimeout(600_000);
  const paths = [
    "/",
    "/fix-list/",
    "/guides/",
    "/guides/local-dns/",
    "/technologies/",
    "/technologies/active-directory/",
    "/resources/",
    "/resources/policy-starter-kit/ai-acceptable-use-policy/",
    "/case-studies/vendor-lockout-recovery/",
    "/compliance/",
  ];
  for (const path of paths) {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto(`${path}?cb=b3br1-band-${width}`);
      await page.evaluate(() => document.fonts.ready);
      const bad = await page.evaluate((w) => {
        const out: string[] = [];
        for (const band of document.querySelectorAll("main .style-band")) {
          const r = band.getBoundingClientRect();
          if (r.width > 0 && (Math.round(r.left) !== 0 || Math.round(r.right) !== w))
            out.push(`${Math.round(r.left)}..${Math.round(r.right)}`);
        }
        return out;
      }, width);
      expect(bad, `${path} at ${width}: ${JSON.stringify(bad)}`).toEqual([]);
    }
  }
});

test("no visible main text starts closer than 16px to a window edge", async ({
  page,
}) => {
  test.setTimeout(600_000);
  const paths = [
    "/fix-list/",
    "/guides/",
    "/guides/local-dns/",
    "/technologies/",
    "/resources/",
  ];
  for (const path of paths) {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto(`${path}?cb=b3br1-edge-${width}`);
      await page.evaluate(() => document.fonts.ready);
      const bad = await page.evaluate((w) => {
        const out: string[] = [];
        for (const el of document.querySelectorAll(
          "main h1, main h2, main h3, main p, main li, main a, main span",
        )) {
          const cs = getComputedStyle(el);
          if (cs.visibility === "hidden" || cs.display === "none") continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const hasText = (el.textContent ?? "").trim().length > 0;
          // only leaf-ish text nodes count
          if (!hasText) continue;
          if (el.children.length > 0 && el.querySelector("h1,h2,h3,p,li,a")) continue;
          if (r.left < 16 || r.right > w - 16)
            out.push(
              `${el.tagName}@${Math.round(r.left)}..${Math.round(r.right)} ${(el.textContent ?? "").trim().slice(0, 30)}`,
            );
        }
        return out.slice(0, 5);
      }, width);
      expect(bad, `${path} at ${width}: ${JSON.stringify(bad)}`).toEqual([]);
    }
  }
});

test("no duplicate id on any page", async ({ page }) => {
  const paths = [
    "/fix-list/",
    "/guides/",
    "/technologies/",
    "/resources/",
    "/case-studies/vendor-lockout-recovery/",
  ];
  for (const path of paths) {
    await page.goto(`${path}?cb=b3br1-ids`);
    const dupes = await page.evaluate(() => {
      const seen = new Map<string, number>();
      for (const el of document.querySelectorAll("[id]"))
        seen.set(el.id, (seen.get(el.id) ?? 0) + 1);
      return [...seen.entries()].filter(([, n]) => n > 1).map(([id, n]) => `${n}x ${id}`);
    });
    expect(dupes, `${path}: ${JSON.stringify(dupes)}`).toEqual([]);
  }
});

test("technologies group heading gaps, unfiltered and filtered", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const filtered of [false, true]) {
    await page.goto(`/technologies/?cb=b3br1-gap-${filtered}`);
    await page.evaluate(() => document.fonts.ready);
    if (filtered) {
      // hide the first group by selecting a service only the second
      // group carries — use the category select's first non-All option
      await page.locator("select").first().selectOption({ index: 1 });
      await page.waitForTimeout(200);
    }
    const gaps = await page.evaluate(() => {
      const groups = [...document.querySelectorAll("main .tech-group")].filter(
        (el) => el.getBoundingClientRect().height > 0,
      );
      const out: number[] = [];
      for (const g of groups) {
        const h2 = g.querySelector("h2")!;
        const line = g.querySelector(".tech-group-line")!;
        const ul = g.querySelector("ul")!;
        // the heading sits at the section's top edge by design; the
        // 64px is BETWEEN groups (checked in `between` below)
        out.push(Math.round(line.getBoundingClientRect().top - h2.getBoundingClientRect().bottom));
        out.push(Math.round(ul.getBoundingClientRect().top - line.getBoundingClientRect().bottom));
      }
      // 64px above each group except the first visible one
      const tops: number[] = [];
      let prevBottom = -1;
      for (const g of groups) {
        if (prevBottom >= 0)
          tops.push(Math.round(g.getBoundingClientRect().top - prevBottom));
        prevBottom = g.getBoundingClientRect().bottom;
      }
      return { inner: out, between: tops };
    });
    for (const g of gaps.inner) expect(g, `filtered=${filtered} inner`).toBeGreaterThanOrEqual(8);
    for (const g of gaps.between) expect(g, `filtered=${filtered} between groups`).toBeGreaterThanOrEqual(64);
  }
});

test("fix list: no repeated sentences, each item once", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fix-list/?cb=b3br1-repeat");
  const r = await page.evaluate(() => {
    const seen = new Map<string, number>();
    for (const el of document.querySelectorAll(
      "main article.related-link h3, main article.related-link p",
    )) {
      const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
      for (const part of text.split(/(?<=[.!?])\s+/)) {
        const sent = part.trim().replace(/[.]$/, "");
        if (sent.split(" ").filter(Boolean).length >= 6)
          seen.set(sent, (seen.get(sent) ?? 0) + 1);
      }
    }
    const ids = [...document.querySelectorAll("main article.related-link")].map(
      (el) => el.id,
    );
    return {
      dupes: [...seen.entries()].filter(([, n]) => n > 1).map(([s, n]) => `${n}x ${s.slice(0, 50)}`),
      dupIds: ids.filter((id, i) => ids.indexOf(id) !== i),
      itemCount: ids.length,
    };
  });
  expect(r.dupes, JSON.stringify(r.dupes)).toEqual([]);
  expect(r.dupIds).toEqual([]);
  expect(r.itemCount, "each fix renders once").toBeGreaterThan(0);
});
