import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { auditContrast } from "./contrast";

// Aegis WAF page redesign (2026-12-30): the behaviours the handoff names —
// each request button ends at the right check, Watching/Blocking, Copy,
// pause, reduced motion, no overflow at 320/390/1024/1440, and the visible
// numbers, chart alt text and data file agree.

type ResultMetric = {
  count: number;
  total: number;
  percent: number;
  goal: number;
  goalDirection: string;
  goalMet: boolean;
};
const results = JSON.parse(
  readFileSync(join(process.cwd(), "content", "waf-results.json"), "utf8"),
) as {
  protection: {
    tested: string;
    attacksStopped: ResultMetric;
    harmlessStopped: ResultMetric;
    everydayStopped: ResultMetric;
  };
  speed: {
    tested: string;
    direct: { ms: number; requestsPerSecond: number };
    noRules: { ms: number; requestsPerSecond: number };
    withRules: { ms: number; requestsPerSecond: number };
  };
};

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
] as const;

test("each request button ends at the right check", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-waf/?cb=wafred-send");
  await page.evaluate(() => document.fonts.ready);

  const cases: Array<{ name: string; note: string; check?: string }> = [
    { name: "A visitor", note: "Your visitor reached the app." },
    { name: "Broken request", note: "Stopped. It wasn’t a valid request.", check: "Valid request" },
    { name: "Blocked country", note: "Stopped. That country isn’t allowed in.", check: "Allowed in" },
    { name: "Flood", note: "Stopped. Too many requests, too fast.", check: "Request rate" },
    { name: "SQL injection", note: "Stopped. It matched a known attack.", check: "Known attacks" },
  ];
  const group = page.getByRole("group", { name: "Send a request" });
  for (const c of cases) {
    await group.getByRole("button", { name: c.name, exact: true }).click();
    await expect
      .poll(() => page.locator(".flow-note").innerText())
      .toBe(c.note);
    if (c.check) {
      await expect(
        page.getByRole("button", { name: c.check, exact: true }),
      ).toHaveAttribute("aria-pressed", "true");
    }
  }
});

test("the check picker and panel follow the pick", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-waf/?cb=wafred-checks");
  await page.evaluate(() => document.fonts.ready);
  const panel = page.locator("main").getByText("Floods and bots", { exact: false });
  await page
    .getByRole("button", { name: "Request rate", exact: true })
    .click();
  await expect(panel.first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Request rate", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("Watching and Blocking behave differently", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-waf/?cb=wafred-mode");
  await page.evaluate(() => document.fonts.ready);
  const live = page.locator("main [aria-live='polite']").last();
  await expect(live).toContainText("marked, but nothing is stopped");
  await page.getByRole("button", { name: "Blocking", exact: true }).click();
  await expect(live).toContainText("stopped at the gate");
});

test("Copy copies the install command", async ({ page }) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-waf/?cb=wafred-copy");
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole("button", { name: "Copy", exact: true }).click();
  await expect(page.getByRole("button", { name: "Copied", exact: true })).toBeVisible();
});

test("pause controls sit near every animated group and share one state", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-waf/?cb=wafred-pause");
  await page.evaluate(() => document.fonts.ready);
  const pauses = page.getByRole("button", { name: "Pause animation" });
  // Hero flow, simulation card, mode demo.
  expect(await pauses.count()).toBeGreaterThanOrEqual(3);
  const total = await pauses.count();
  await pauses.first().click();
  await expect(
    page.getByRole("button", { name: "Play animation" }),
  ).toHaveCount(total);
  await page.getByRole("button", { name: "Play animation" }).first().click();
  await expect(pauses.first()).toBeVisible();
});

test("reduced motion starts still and buttons land directly", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto("/products/aegis-waf/?cb=wafred-reduced");
  await page.evaluate(() => document.fonts.ready);
  await expect(
    page.getByRole("button", { name: "Play animation" }).first(),
  ).toBeVisible();
  // With motion off, a send lands on the outcome immediately.
  await page
    .getByRole("button", { name: "SQL injection", exact: true })
    .click();
  await expect
    .poll(() => page.locator(".flow-note").innerText())
    .toBe("Stopped. It matched a known attack.");
  await context.close();
});

for (const { width, height } of VIEWPORTS) {
  test(`${width}x${height}: no horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/products/aegis-waf/?cb=wafred-overflow-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      inner: window.innerWidth,
    }));
    expect(widths).toEqual({ scroll: width, client: width, inner: width });
  });
}

test("visible numbers, chart alt text and the data file agree", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-waf/?cb=wafred-results");
  await page.evaluate(() => document.fonts.ready);
  const p = results.protection;
  const rows: Array<[typeof p.attacksStopped, string]> = [
    [p.attacksStopped, "of attacks stopped"],
    [p.harmlessStopped, "of harmless tests stopped by mistake"],
    [p.everydayStopped, "of everyday requests stopped by mistake"],
  ];
  for (const [v, label] of rows) {
    const row = page.locator("main").filter({ hasText: label }).first();
    await expect(page.locator("main")).toContainText(
      `${v.count.toLocaleString("en-US")} of ${v.total.toLocaleString("en-US")}`,
    );
    await expect(page.locator("main")).toContainText(
      v.goalMet ? "Goal met" : "Goal not met yet",
    );
  }
  // Chart alt text carries the same counts.
  const alts = await page.evaluate(() =>
    [...document.querySelectorAll("canvas[role='img']")]
      .map((c) => c.getAttribute("aria-label") ?? "")
      .filter((t) => /of \d/.test(t)),
  );
  expect(alts.length).toBe(3);
  for (const [v] of rows) {
    expect(
      alts.some((a) =>
        a.includes(`${v.count.toLocaleString("en-US")} of ${v.total.toLocaleString("en-US")}`),
      ),
    ).toBe(true);
  }
  // Speed numbers appear with the data file's date.
  await expect(page.locator("main")).toContainText("0.83 ms");
  await expect(page.locator("main")).toContainText("1.76 ms");
  await expect(page.locator("main")).toContainText(results.speed.tested);
});

test("text contrast in both themes", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/products/aegis-waf/?cb=wafred-contrast-${theme}`);
    await page.evaluate(() => document.fonts.ready);
    if (theme === "dark") {
      await page
        .locator("footer")
        .getByRole("button", { name: "Dark", exact: true })
        .click();
      await page.waitForTimeout(200);
    }
    const failures = await auditContrast(page, ".wafred");
    expect(
      failures,
      `contrast failures in ${theme}: ${JSON.stringify(failures.slice(0, 6))}`,
    ).toEqual([]);
  }
});

test("phone: no two check names overlap and each sits level with its gate", async ({
  page,
}) => {
  // Early visual look, item 1: on a phone the five check names stack down
  // the left, each level with its gate in the vertical flow.
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 568 });
    await page.goto(`/products/aegis-waf/?cb=wafred-chk-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const state = await page.evaluate(() => {
      const flow = document.querySelector(".flow");
      if (!flow) return null;
      const fr = flow.getBoundingClientRect();
      const buttons = [...document.querySelectorAll(".chk")].map((b) => {
        const r = b.getBoundingClientRect();
        return {
          name: (b.textContent ?? "").trim(),
          top: Math.round(r.top - fr.top),
          bottom: Math.round(r.bottom - fr.top),
          center: Math.round(r.top - fr.top + r.height / 2),
        };
      });
      return { flowHeight: Math.round(fr.height), buttons };
    });
    expect(state, "the flow and its checks are present").not.toBeNull();
    const AT = [0.19, 0.325, 0.46, 0.595, 0.73];
    state!.buttons.forEach((b, n) => {
      const gateY = AT[n] * state!.flowHeight;
      expect(
        Math.abs(b.center - gateY),
        `${width}px: ${b.name} sits level with its gate`,
      ).toBeLessThan(24);
    });
    for (let i = 0; i < state!.buttons.length; i++)
      for (let j = i + 1; j < state!.buttons.length; j++) {
        const a = state!.buttons[i];
        const b = state!.buttons[j];
        expect(
          a.bottom <= b.top + 2 || b.bottom <= a.top + 2,
          `${width}px: ${a.name} and ${b.name} do not overlap`,
        ).toBe(true);
      }
  }
});

test("the ordered list keeps its numbers", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/products/aegis-waf/?cb=wafred-ol");
  await page.evaluate(() => document.fonts.ready);
  const numbers = await page.evaluate(() => {
    const ol = [...document.querySelectorAll("ol")].find((l) =>
      (l.textContent ?? "").includes("Open the dashboard"),
    );
    if (!ol) return null;
    return getComputedStyle(ol).listStyleType;
  });
  expect(numbers, "the install steps list exists").not.toBeNull();
  expect(numbers).not.toBe("none");
});

test("the page reads without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto("/products/aegis-waf/?cb=wafred-nojs");
  const main = page.locator("#main-content");
  await expect(main).toContainText("Visitors get in.");
  await expect(main).toContainText("Install it with one line");
  await expect(main).toContainText("curl -fsSL");
  await expect(main).toContainText("--version stable --local-only");
  await expect(main).toContainText("Put a login in front of your apps");
  await expect(main).toContainText("Is Aegis right for you?");
  await expect(main).toContainText("of attacks stopped");
  await expect(main).toContainText("Never put the dashboard on the public internet");
  await context.close();
});
