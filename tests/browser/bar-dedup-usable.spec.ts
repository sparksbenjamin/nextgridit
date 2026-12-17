import { expect, test, type Page } from "@playwright/test";

// R-790: the mobile contact bar's CTA de-duplication had a dead band. The bar stops
// taking pointer input while the page's own booking control is "on screen", but
// "on screen" was measured as "the link's rect still intersects the viewport" — and a
// link slides under the 69 px sticky header long before it leaves. On all seven
// templates that enter the state there was a 50-100 px window where the bar was
// painted at full opacity, `pointer-events: none`, and no contact control of any kind
// was reachable: a real tap on the only visible contact control did nothing, and on
// /case-studies/ it fell through to a case-study card and navigated away.
//
// The component now decides from the control's *usable strip* — a finger's worth of
// it between the header and the bar, hit-testing to the control — so the bar is
// released the moment the control stops being reachable. These cells pin both halves:
// the dead band cannot exist, and the bar still never duplicates a reachable in-body
// CTA (R-786/R-788/R-789).

const CELLS = [
  { path: "/services/cybersecurity-services/", band: [470, 550], named: 510 },
  { path: "/technologies/mfa-and-access-controls/", band: [364, 454], named: 410 },
  { path: "/case-studies/", band: [490, 570], named: 530 },
  { path: "/case-studies/aegis-dns-policy-enforcement/", band: [554, 644], named: 600 },
  { path: "/case-studies/m365-admin-reset/", band: [524, 604], named: 560 },
  { path: "/case-studies/vendor-lockout-recovery/", band: [554, 634], named: 590 },
  { path: "/faq/", band: [887, 937], named: 910 },
] as const;

// One definition, shared with the component: a contact control is *usable* when it is
// wholly inside the viewport and the point at its centre reaches it — the definition
// the R-790 receipt graded, so these cells and the receipt's own flag agree.
async function state(page: Page) {
  return page.evaluate(() => {
    const bar = document.querySelector<HTMLElement>("div.mobile-contact-bar");
    const painted = Boolean(
      bar && getComputedStyle(bar).display !== "none" && bar.getBoundingClientRect().width > 0,
    );
    const inert = Boolean(bar && getComputedStyle(bar).pointerEvents === "none");
    const header = document.querySelector<HTMLElement>("header.site-header");
    const headerRect = header?.getBoundingClientRect();
    const headerBottom =
      headerRect && headerRect.top <= 0 && headerRect.bottom > 0 ? headerRect.bottom : 0;
    const barRect = bar?.getBoundingClientRect();
    const bandBottom = barRect && barRect.height > 0 ? barRect.top : window.innerHeight;

    void bandBottom;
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
      // A bar sitting over the centre yields to the control (R-620), so it does not
      // make the control unusable.
      return Boolean(hit.closest(".mobile-contact-bar"));
    };

    const controls = [
      ...document.querySelectorAll<HTMLAnchorElement>(
        'a[href^="/contact"], a[href*="bookings.cloud.microsoft"], a[href^="tel:"]',
      ),
    ].filter((element) => !element.closest(".mobile-contact-bar"));
    const usable = controls.filter(isUsable).length;
    const mainBookingUsable = [
      ...document.querySelectorAll<HTMLAnchorElement>(
        'main a[href^="https://bookings.cloud.microsoft"]',
      ),
    ].some(isUsable);

    // Is the bar's own booking control what a finger would reach right now?
    const barBooking = bar?.querySelector<HTMLAnchorElement>('a[href*="bookings.cloud.microsoft"]');
    let barTapReaches = false;
    if (barBooking) {
      const rect = barBooking.getBoundingClientRect();
      const hit = document.elementFromPoint(
        Math.round(rect.left + rect.width / 2),
        Math.round(rect.top + rect.height / 2),
      );
      barTapReaches = Boolean(hit && (hit === barBooking || barBooking.contains(hit)));
    }
    return {
      y: Math.round(window.scrollY),
      hidesControl: document.documentElement.dataset.barHidesControl === "true",
      painted,
      inert,
      usable,
      mainBookingUsable,
      barTapReaches,
    };
  });
}

async function scrollTo(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo(0, top), y);
  // Settle: one frame for the rAF evaluation plus the observer's own tick.
  await page.waitForTimeout(180);
}

test.describe("R-790 contact-bar de-duplication boundary", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const cell of CELLS) {
    test(`${cell.path} never leaves a painted inert bar with no usable control`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.goto(`${cell.path}?cb=r790`, { waitUntil: "load" });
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

      // 2. No duplicate affordance: while an in-body booking control is reachable the
      // bar must be inert (R-786/R-788/R-789).
      for (const y of [0, 120, 240, cell.band[0] - 120]) {
        await scrollTo(page, Math.max(0, y));
        const now = await state(page);
        if (now.mainBookingUsable) {
          expect(
            now.hidesControl,
            `${cell.path} @${now.y}: an in-body booking control is reachable, so the bar must not compete with it`,
          ).toBe(true);
        }
      }

      // 3. Inside the recorded band a real finger reaches the bar's booking control.
      await scrollTo(page, cell.named);
      const named = await state(page);
      expect(
        named.barTapReaches,
        `${cell.path} @${named.y}: the bar's booking control is what the finger reaches (painted=${named.painted} inert=${named.inert})`,
      ).toBe(true);
    });
  }
});
