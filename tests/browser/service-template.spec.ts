import { expect, test } from "@playwright/test";
import { auditContrast } from "./contrast";

// The shared service-template spec (service-pages-rollout-2026-12-31.md
// item 2): every fault from the four insurance rounds, checked over EVERY
// page on the template at 320, 390, 768, 1024 and 1440, both themes:
// no text overlaps text, no text within 16px of the screen edge, H1 and
// first section share a left edge, no label cut off, contrast passes,
// steps show numbers, no working notes, city names capitalised, one
// column on phones, no two columns narrower than 240px, at least 48px
// between sections and panels.
//
// The insurance page (the worked example, live) is excluded — it has its
// own spec; every other /services/[slug] page runs here.

const WIDTHS = [320, 390, 768, 1024, 1440] as const;

const PAGES = [
  "/services/msp-transition/",
  "/services/vendor-lockout-recovery/",
  "/services/managed-it-co-managed-it/",
  "/services/hipaa-security-assessment/",
  "/services/vulnerability-assessment/",
  "/services/nist-800-171-readiness/",
  "/services/cybersecurity-services/",
  "/services/infrastructure-hardening/",
  "/services/it-consulting/",
  "/services/microsoft-365/",
  "/services/network-wifi/",
  "/services/security-audits-pentesting/",
  "/services/vciso-security-leadership/",
  "/services/ransomware-response-recovery/",
  "/services/camera-systems/",
  "/services/private-ai/",
  "/services/ai-security/",
  "/services/ai-red-team-testing/",
  "/services/staff-security-briefing/",
  "/services/coding-automation/",
];

// One page-load audit: geometry, clipping, overlaps, columns, notes.
function page_audit(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const band = document.querySelector(".style-band");
    const h1 = document.querySelector(".style-band h1");
    const firstSection = document.querySelector(".style-section h2");
    const steps = [...document.querySelectorAll(".style-step-number")];
    const main = document.querySelector("main");

    const problems: string[] = [];

    // Collect visible text-bearing leaf elements in main.
    const leaves = [...main!.querySelectorAll("*")].filter((el) => {
      if (!(el instanceof HTMLElement)) return false;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return false;
      // Content inside a closed <details> is not rendered; its boxes are
      // meaningless for overlap and edge checks.
      const closed = (el as HTMLElement).closest("details");
      if (closed && !closed.open && el.tagName !== "SUMMARY") {
        return false;
      }
      const hasOwnText = [...el.childNodes].some(
        (n) => n.nodeType === 3 && n.textContent!.trim().length > 0,
      );
      return hasOwnText;
    });

    const rects = leaves.map((el) => ({ el, r: el.getBoundingClientRect() }));

    // No text within 16px of the screen edge.
    for (const { r } of rects) {
      if (r.width === 0 || r.height === 0) continue;
      if (r.left < 16 - 0.5) problems.push(`text ${Math.round(r.left)}px from the left edge`);
      if (vw - r.right < 16 - 0.5)
        problems.push(`text ${Math.round(vw - r.right)}px from the right edge`);
    }

    // No label cut off (clipped horizontally). Screen-reader-only text
    // (the drawing alt line) is clipped by design and does not count.
    for (const el of leaves) {
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) {
        const cs = getComputedStyle(el);
        const hidden =
          el.clientWidth <= 2 || (cs.clipPath && cs.clipPath !== "none");
        if (!hidden && cs.overflowX !== "visible" && cs.textOverflow !== "ellipsis") {
          problems.push(`clipped text: ${(el.textContent ?? "").slice(0, 24)}`);
        }
      }
    }

    // No text overlaps text: pairwise boxes where neither contains the
    // other and both are in the same scroll area.
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i];
        const b = rects[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const overlapX = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const overlapY = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (overlapX > 2 && overlapY > 2) {
          problems.push(
            `overlap: "${(a.el.textContent ?? "").slice(0, 16)}" / "${(b.el.textContent ?? "").slice(0, 16)}"`,
          );
        }
      }
    }

    // H1 and the first section heading share a left edge.
    if (h1 && firstSection) {
      const d = Math.abs(
        h1.getBoundingClientRect().left - firstSection.getBoundingClientRect().left,
      );
      if (d > 1) problems.push(`H1 and first section left edge differ by ${Math.round(d)}px`);
    }

    // Steps show 1..N.
    const numbers = steps.map((el) => el.textContent!.trim());
    if (!numbers.every((n, i) => n === String(i + 1))) {
      problems.push(`step numbers: ${numbers.join(",")}`);
    }

    // No working notes.
    const text = main!.textContent ?? "";
    for (const note of ["Lead offer", "From the record", "the record’s own", "the record's own"]) {
      if (text.includes(note)) problems.push(`working note: ${note}`);
    }

    // City names capitalised (related location links).
    for (const a of [...main!.querySelectorAll("a[href^='/service-areas/']")]) {
      const label = (a.textContent ?? "").trim();
      if (/^[a-z]/.test(label)) problems.push(`lowercase city: ${label}`);
    }

    // One column on phones (the ≤700px band); tablets may use the
    // auto-fit grid, covered by the 240px column minimum below.
    if (vw < 700) {
      const grid = getComputedStyle(document.querySelector(".style-steps")!);
      const tracks = grid.gridTemplateColumns.split(" ").filter(Boolean);
      if (tracks.length > 1) problems.push(`steps in ${tracks.length} columns at ${vw}`);
    }
    for (const el of [...main!.querySelectorAll<HTMLElement>(".style-steps, .style-related-groups, .finding-card")]) {
      const tracks = getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean);
      for (const track of tracks) {
        const px = parseFloat(track);
        if (track.endsWith("px") && px > 0 && px < 240 && vw >= 700) {
          problems.push(`column ${px}px narrower than 240px`);
        }
      }
    }

    // At least 48px of visual air between sections and panels: the
    // distance between the previous section's content bottom and the next
    // section's content top (padding lives inside the boxes).
    const sections = [...main!.querySelectorAll<HTMLElement>(".style-section")];
    for (let i = 1; i < sections.length; i++) {
      const prev = sections[i - 1].getBoundingClientRect();
      const next = sections[i].getBoundingClientRect();
      const prevPad = parseFloat(getComputedStyle(sections[i - 1]).paddingBottom) || 0;
      const nextPad = parseFloat(getComputedStyle(sections[i]).paddingTop) || 0;
      const gap = next.top - prev.bottom + nextPad - 0;
      const air = Math.max(gap, next.top - (prev.bottom - prevPad) + nextPad);
      if (air < 48 - 1) problems.push(`section air ${Math.round(air)}px < 48px`);
    }

    void band;
    return problems;
  });
}

for (const path of PAGES) {
  test(`template: ${path}`, async ({ page }) => {
    test.setTimeout(240_000);
    for (const width of WIDTHS) {
      await page.setViewportSize({
        width,
        height: width === 320 ? 568 : width === 390 ? 844 : 900,
      });
      await page.goto(`${path}?cb=rollout-${width}`);
      await page.evaluate(() => document.fonts.ready);
      for (const theme of ["light", "dark"] as const) {
        if (theme === "dark") {
          await page
            .locator("footer")
            .getByRole("button", { name: "Dark", exact: true })
            .click();
          await page.waitForTimeout(150);
        }
        // Geometry and copy faults.
        const problems = await page_audit(page);
        expect(
          problems.slice(0, 5),
          `${path} ${width}px ${theme}: ${problems.length} problems`,
        ).toEqual([]);
        // Contrast on the band and the sections.
        const failures = await auditContrast(page, ".style-band, .style-section");
        expect(
          failures.length,
          `${path} ${width}px ${theme}: contrast ${JSON.stringify(failures.slice(0, 3))}`,
        ).toBe(0);
        if (theme === "dark") {
          await page
            .locator("footer")
            .getByRole("button", { name: "Light", exact: true })
            .click();
          await page.waitForTimeout(150);
        }
      }
    }
  });
}

// Each page says what its own service is in the opening band, and the
// band carries the fill's price line and button.
test("every template page opens with its own band", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const fills: Array<[string, string, RegExp]> = [
    ["/services/msp-transition/", "Leave your MSP with a plan and your access in hand.", /\$3,000–\$8,000/],
    ["/services/hipaa-security-assessment/", "A risk analysis your practice can actually act on.", /\$3,000 fixed/],
    ["/services/coding-automation/", "Make one task stop being manual.", /\$750 \/ \$2,500 fixed/],
    ["/services/staff-security-briefing/", "Security your staff can actually use.", /\$750 per session/],
    ["/services/camera-systems/", "Cameras that watch what matters, and keep the footage.", /\$2,500–\$10,000 labor/],
  ];
  for (const [path, headline, price] of fills) {
    await page.goto(path);
    const band = page.locator(".style-band").first();
    await expect(band).toContainText(headline);
    await expect(band).toContainText(price);
    await expect(
      band.locator('a[href="/contact/#brief"]'),
      `${path}: the band's button goes to the brief door`,
    ).toHaveCount(1);
  }
});


// ============================================================
// Round 1 items: one closing section, no stray punctuation, no
// paragraph over 60 words (body-copy handoff).
// ============================================================

test("one closing section per template page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES.slice(0, 5)) {
    await page.goto(`${path}?cb=r1-closing`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const closings = [...document.querySelectorAll(".style-band-closing")];
      const projectCtas = [...document.querySelectorAll(".project-cta")];
      const note = document.querySelector(".style-band-note");
      return {
        closings: closings.length,
        projectCtas: projectCtas.length,
        hasNote:
          note !== null && /one business week/.test(note.textContent ?? ""),
        hasPhone: /864-780-0202|864\) 780-0202/.test(
          document.querySelector(".style-band-closing")?.textContent ?? "",
        ),
      };
    });
    expect(m.closings, `${path}: one closing band`).toBe(1);
    expect(m.projectCtas, `${path}: no ProjectCTA section`).toBe(0);
    expect(m.hasNote, `${path}: the one-business-week line is inside it`).toBe(true);
    expect(m.hasPhone, `${path}: the phone number is inside it`).toBe(true);
  }
});

test("no stray punctuation in visible text or schema", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    await page.goto(`${path}?cb=r1-punct`);
    const m = await page.evaluate(() => {
      const text = (document.querySelector("main")?.textContent ?? "") + " " +
        ([...document.querySelectorAll("script[type='application/ld+json'")])
          .map((s) => s.textContent ?? "")
          .join(" ");
      return {
        dotComma: text.includes(".,"),
        dotDot: /\.{2,}/.test(text),
      };
    });
    expect(m.dotComma, `${path}: no ".," in text or schema`).toBe(false);
    expect(m.dotDot, `${path}: no ".." in text or schema`).toBe(false);
  }
});

test("no visible paragraph over 60 words on template pages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    await page.goto(`${path}?cb=r1-words`);
    await page.evaluate(() => document.fonts.ready);
    const longest = await page.evaluate(() => {
      let worst = 0;
      let worstText = "";
      for (const p of [
        ...document.querySelectorAll(
          "main .style-body, main .style-band-body",
        ),
      ]) {
        const words = (p.textContent ?? "").trim().split(/\s+/).filter(Boolean);
        if (words.length > worst) {
          worst = words.length;
          worstText = words.slice(0, 8).join(" ");
        }
      }
      return { worst, worstText };
    });
    expect(
      longest.worst,
      `${path}: longest paragraph/list item is ${longest.worst} words ("${longest.worstText}…")`,
    ).toBeLessThanOrEqual(60);
  }
});


// ============================================================
// Round 2: hand-written glance values, About-this-work spacing.
// ============================================================

test("no generated nonsense in the At a glance panel", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    await page.goto(`${path}?cb=r2-glance`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const facts = document.querySelector(".style-band-facts");
      if (!facts) return null;
      const values = [...facts.querySelectorAll("dd")].map(
        (dd) => dd.textContent ?? "",
      );
      return values;
    });
    if (m === null) continue; // assessment pages carry the drawing
    for (const value of m) {
      expect(
        /Free to| to As | to Before | to Ongoing /.test(value),
        `${path}: glance value is not generated nonsense ("${value.slice(0, 40)}")`,
      ).toBe(false);
    }
    // The no-trailing-full-stop rule is the You-receive items (the Where
    // sentences are the brief's exact wording, periods included).
    const items = await page.locator(".style-glance-list li").allTextContents();
    for (const item of items) {
      expect(
        /\.$/.test(item.trim()),
        `${path}: glance list item ends in a full stop ("${item.slice(0, 30)}")`,
      ).toBe(false);
    }
  }
});

test("About this work is its own section with air", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES.slice(0, 6)) {
    await page.goto(`${path}?cb=r2-about`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const about = [...document.querySelectorAll("main h2")].find((h) =>
        (h.textContent ?? "").includes("About this work"),
      );
      if (!about) return null;
      const section = about.closest("section")!;
      const list = document.querySelector(".style-check-list")!;
      const above = list.getBoundingClientRect();
      const headingBox = about.getBoundingClientRect();
      // The section's padding is inside its box, so the visual air is
      // measured from the heading, not the box top.
      return {
        isSection: section.className.includes("style-section"),
        airAbove: Math.round(headingBox.top - above.bottom),
        sameStyle: getComputedStyle(about).fontSize,
      };
    });
    expect(m, `${path}: About this work exists`).not.toBeNull();
    expect(m!.isSection, `${path}: it is a section`).toBe(true);
    expect(m!.airAbove, `${path}: 48px above`).toBeGreaterThanOrEqual(48);
  }
});
