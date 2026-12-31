import { expect, test } from "@playwright/test";

// Products page redesign (2026-12-30): the /products/ body is Ben's approved
// design ported to React. This spec covers the behaviours the redesign
// handoff names: the keyboard-usable lane picker, the shared pause state
// (a control near every animated group), reduced-motion start, and no
// horizontal overflow at 320, 390, 1024 and 1440.

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
] as const;

test("the lane picker is a keyboard-usable group of four tools", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/?cb=redesign-lanes");
  await page.evaluate(() => document.fonts.ready);

  const group = page.getByRole("group", { name: "Choose a tool" });
  await expect(group).toBeVisible();

  const buttons = group.getByRole("button");
  await expect(buttons).toHaveCount(4);
  await expect(buttons.nth(0)).toContainText("Aegis WAF");
  await expect(buttons.nth(1)).toContainText("Aegis SSH-MCP");
  await expect(buttons.nth(2)).toContainText("Aegis API-MCP");
  // Change 1: the fourth lane is Aegis DNS, in development — never DNS
  // Blocking. Visual follow-up 3: the tag sits below the picker, clear of
  // the traffic lines.
  await expect(buttons.nth(3)).toContainText("Aegis DNS");
  await expect(buttons.nth(3)).toContainText("What queries out");
  const tag = page.locator(".lane-picker-tag");
  await expect(tag).toContainText("In development");
  await expect(tag).toBeVisible();
  for (let n = 0; n < 4; n++) {
    await expect(buttons.nth(n)).toHaveAttribute(
      "aria-pressed",
      n === 0 ? "true" : "false",
    );
  }

  // The panel follows the picked lane, and the link goes to that product.
  const panel = page.locator(".lane-panel");
  await expect(panel).toContainText("Aegis WAF");
  const wafLink = panel.getByRole("link");
  await expect(wafLink).toHaveAttribute("href", "/products/aegis-waf/");

  await buttons.nth(3).click();
  await expect(buttons.nth(3)).toHaveAttribute("aria-pressed", "true");
  await expect(panel).toContainText("Aegis DNS (in development)");
  await expect(panel).toContainText("no supported release yet");
  await expect(panel.getByRole("link")).toHaveAttribute(
    "href",
    "/products/aegis-dns/",
  );

  // Keyboard: Tab reaches the picker and arrow-free activation works —
  // the buttons are real buttons, so Enter activates them.
  await buttons.nth(1).focus();
  await page.keyboard.press("Enter");
  await expect(panel).toContainText("Aegis SSH-MCP");
  await expect(panel.getByRole("link")).toHaveAttribute(
    "href",
    "/products/aegis-ssh-mcp/",
  );
});

test("a pause control sits near every animated group and shares one state", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/?cb=redesign-pause");
  await page.evaluate(() => document.fonts.ready);

  const pauses = page.getByRole("button", { name: "Pause animation" });
  // Hero map, WAF card, limits grid, DNS Blocking card — reachable near
  // each animated group (change 7).
  expect(await pauses.count()).toBeGreaterThanOrEqual(4);

  const total = await pauses.count();
  const first = pauses.first();
  await first.click();
  // One shared state: every control flipped together.
  await expect(
    page.getByRole("button", { name: "Play animation" }),
  ).toHaveCount(total);
  // Toggling any one control flips the shared state for all of them.
  await page.getByRole("button", { name: "Play animation" }).first().click();
  await expect(page.getByRole("button", { name: "Pause animation" }).first()).toBeVisible();
});

test("reduced motion starts the drawings still", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto("/products/?cb=redesign-reduced");
  await page.evaluate(() => document.fonts.ready);
  await expect(
    page.getByRole("button", { name: "Play animation" }).first(),
  ).toBeVisible();
  await context.close();
});

for (const { width, height } of VIEWPORTS) {
  test(`${width}x${height}: no horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/products/?cb=redesign-overflow-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      inner: window.innerWidth,
    }));
    expect(widths).toEqual({
      scroll: width,
      client: width,
      inner: width,
    });
  });
}

test("the five tool cards and their links", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/?cb=redesign-cards");
  await page.evaluate(() => document.fonts.ready);
  const main = page.locator("#main-content");
  for (const card of [
    { heading: "Aegis WAF", href: "/products/aegis-waf/" },
    { heading: "Aegis DNS", href: "/products/aegis-dns/" },
    { heading: "Aegis SSH-MCP", href: "/products/aegis-ssh-mcp/" },
    { heading: "Aegis API-MCP", href: "/products/aegis-api-mcp/" },
    { heading: "DNS Blocking", href: "/products/dns-blocking/" },
  ]) {
    const heading = main.getByRole("heading", {
      name: card.heading,
      exact: true,
    });
    // Aegis DNS intentionally appears twice (agent section card and the
    // short "Still in development" row — change 8); the card is the first.
    await expect(
      heading.first(),
      `${card.heading} has a card heading`,
    ).toBeVisible();
    const link = main.locator(`a[href="${card.href}"]`);
    await expect(
      link.first(),
      `${card.heading} links its product page`,
    ).toBeVisible();
  }
  // Change 4: DNS Blocking carries no agent language.
  const dnsCard = page.locator("article").filter({ hasText: "DNS Blocking" });
  await expect(dnsCard).not.toContainText(/agent/i);
  await expect(dnsCard).toContainText("Rebuilt daily");
  // Change 5: Exploit Detections is off the page; one line points to Labs.
  const mainText = await main.innerText();
  expect(mainText).not.toContain("Exploit Detections");
  const labs = main.getByRole("link", { name: "NextGrid Labs" });
  await expect(labs).toHaveAttribute("href", "/labs/");
});

test("the hero buttons and the page read without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto("/products/?cb=redesign-nojs");
  // Change 6: both hero buttons render on a phone without a menu.
  const available = page.getByRole("link", { name: "See what’s available" });
  await expect(available).toHaveAttribute("href", "#available");
  const setup = page.getByRole("link", { name: "Have us set it up" });
  await expect(setup).toHaveAttribute("href", "/contact/#brief");
  // The map's text alternative and the panel copy are in the static HTML.
  const main = page.locator("main");
  await expect(main).toContainText("You decide");
  await expect(main).toContainText("Let your agent run the gates");
  await expect(main).toContainText("Then put limits on the agent");
  await expect(main).toContainText("Run it yourself");
  await expect(main).toContainText("Or have us set it up");
  await context.close();
});
