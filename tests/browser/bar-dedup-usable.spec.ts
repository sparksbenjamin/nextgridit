import { expect, test, type Page } from "@playwright/test";

// R-790: the mobile contact bar's CTA de-duplication had a dead band. On all
// seven templates there was a 50-100 px window where the bar was painted at
// full opacity, `pointer-events: none`, and no contact control of any kind
// was reachable: a real tap on the only visible contact control did nothing,
// and on /case-studies/ it fell through to a case-study card and navigated
// away.
//
// R-841: the Bookings links — and with them the de-duplication/yielding
// mechanism keyed on them — are gone. What remains of this contract is the
// dead-band half: the bar must never be painted and inert while no contact
// control of any kind is reachable, and a finger inside the recorded band
// must reach the bar's own brief control.

const CELLS = [
  // Service template (rollout): the band CTA sits lower, so the bar's
  // boundary moved; re-measured on the shared band.
  { path: "/services/cybersecurity-services/", band: [560, 700], named: 720 },
  { path: "/technologies/mfa-and-access-controls/", band: [364, 454], named: 410 },
  // Batch 2: the hub is a true index now, so the band sits lower and
  // shorter; re-measured on the shared band (probe 2026-12-31).
  { path: "/case-studies/", band: [600, 700], named: 650 },
  // Batch 3b: the detail pages carry the shared band, so the bar's
  // boundary moved; re-measured (probe 2026-12-31, first non-inert y).
  { path: "/case-studies/aegis-dns-policy-enforcement/", band: [640, 730], named: 660 },
  { path: "/case-studies/m365-admin-reset/", band: [620, 710], named: 640 },
  { path: "/case-studies/vendor-lockout-recovery/", band: [600, 690], named: 620 },
  { path: "/faq/", band: [887, 937], named: 910 },
] as const;

// One definition, shared with the component: a contact control is *usable*
// when it is wholly inside the viewport and the point at its centre reaches
// it — the definition the R-790 receipt graded.
async function state(page: Page) {
  return page.evaluate(() => {
    const bar = document.querySelector<HTMLElement>("div.mobile-contact-bar");
    const painted = Boolean(
      bar && getComputedStyle(bar).display !== "none" && bar.getBoundingClientRect().width > 0,
    );
    const inert = Boolean(bar && getComputedStyle(bar).pointerEvents === "none");

    const isUsable = (element: Element) => {
      const rect = element.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 24) return false;
      if (rect.top < 0 || rect.bottom > window.innerHeight) return false;
      const hit = document.elementFromPoint(
        Math.round(rect.left + rect.width / 2),
        Math.round(rect.top + rect.height / 2),
      );
      if (!hit) return false;
      if (hit === element || element.contains(hit)) return true;
      // A bar sitting over the centre yields to the control (R-620), so it
      // does not make the control unusable.
      return Boolean(hit.closest(".mobile-contact-bar"));
    };

    const controls = [
      ...document.querySelectorAll<HTMLAnchorElement>(
        'a[href^="/contact"], a[href^="tel:"], a[href^="mailto:"]',
      ),
    ].filter((element) => !element.closest(".mobile-contact-bar"));
    const usable = controls.filter(isUsable).length;
    const mainBriefUsable = [
      ...document.querySelectorAll<HTMLAnchorElement>(
        'main a[href="/contact/#brief"]',
      ),
    ].some(isUsable);

    // Is the bar's own brief control what a finger would reach right now?
    const barBrief = bar?.querySelector<HTMLAnchorElement>('a[href="/contact/#brief"]');
    let barTapReaches = false;
    if (barBrief) {
      const rect = barBrief.getBoundingClientRect();
      const hit = document.elementFromPoint(
        Math.round(rect.left + rect.width / 2),
        Math.round(rect.top + rect.height / 2),
      );
      barTapReaches = Boolean(hit && (hit === barBrief || barBrief.contains(hit)));
    }
    return {
      y: Math.round(window.scrollY),
      hidesControl: document.documentElement.dataset.barHidesControl === "true",
      painted,
      inert,
      usable,
      mainBriefUsable,
      barTapReaches,
    };
  });
}

async function scrollTo(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo(0, top), y);
  // Settle: one frame for the rAF evaluation plus the observer's own tick.
  await page.waitForTimeout(180);
}

test.describe("R-790/R-841 contact-bar boundary", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const cell of CELLS) {
    test(`${cell.path} never leaves a painted inert bar with no usable control`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.goto(`${cell.path}?cb=r841`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);

      // 1. The named cell, and the whole band the receipt measured.
      const samples: number[] = [cell.named];
      for (let y = cell.band[0]; y <= cell.band[1]; y += 10) samples.push(y);
      samples.push(0, 200);

      for (const y of samples) {
        await scrollTo(page, y);
        const now = await state(page);
        expect(
          now.painted && now.inert && now.usable === 0,
          `${cell.path} @${now.y}: painted=${now.painted} inert=${now.inert} usable=${now.usable} — the bar must not be the only thing on screen while it refuses input`,
        ).toBe(false);
      }

      // 2. No duplicate affordance: while an in-body brief control is reachable
      // the bar must yield (R-786/R-788/R-789, brief-scoped by R-841).
      for (const y of [0, 120, 240, cell.band[0] - 120]) {
        await scrollTo(page, Math.max(0, y));
        const now = await state(page);
        if (now.mainBriefUsable) {
          expect(
            now.hidesControl,
            `${cell.path} @${now.y}: an in-body brief control is reachable, so the bar must not compete with it`,
          ).toBe(true);
        }
      }

      // 3. Inside the recorded band a real finger reaches the bar's brief control.
      await scrollTo(page, cell.named);
      const named = await state(page);
      expect(
        named.barTapReaches,
        `${cell.path} @${named.y}: the bar's brief control is what the finger reaches (painted=${named.painted} inert=${named.inert})`,
      ).toBe(true);
    });
  }
});
