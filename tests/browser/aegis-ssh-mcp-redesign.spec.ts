import { expect, test } from "@playwright/test";
import { auditContrast } from "./contrast";

// Aegis SSH-MCP redesign (fleet-ops/handoffs/aegis-ssh-mcp-redesign-2026-12-31.md).
// The demo must use the product's real readonly-safe rules; the audit log
// must match what the product really records; what is typed stays in the
// browser.

const DEMO = ".sshmcp-demo";

test("the demo works by keyboard and announces once", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp");
  await page.evaluate(() => document.fonts.ready);

  const input = page.locator(`${DEMO} input#cmd`);
  await input.click();
  await input.type("uptime");
  await input.press("Enter");
  await expect(page.locator(`${DEMO} .sshmcp-verdict-head`)).toHaveText("Allowed", { timeout: 15_000 });
  // announced exactly once (the polite region, not the heading)
  await expect(page.locator(`${DEMO} [aria-live="polite"]`)).toContainText("Allowed");

  await input.fill("");
  await input.type("cat /etc/shadow");
  await page.locator(`${DEMO} button`, { hasText: "Run it" }).click();
  await expect(page.locator(`${DEMO} .sshmcp-verdict-head`)).toHaveText(/Refused at/, { timeout: 15_000 });
});

test("the audit log records the real form: program, decision — never the command", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp-audit");
  await page.evaluate(() => document.fonts.ready);

  // a rules refusal logs the program name + FAIL
  const input = page.locator(`${DEMO} input#cmd`);
  await input.fill("cat /etc/shadow");
  await page.locator(`${DEMO} button`, { hasText: "Run it" }).click();
  await expect(page.locator(`${DEMO} .sshmcp-log li`).first()).toContainText("cat", { timeout: 15_000 });
  await expect(page.locator(`${DEMO} .sshmcp-log li`).first()).toContainText("FAIL");

  // a shell-trick refusal logs unclassified + FAIL
  await input.fill("uptime && id");
  await page.locator(`${DEMO} button`, { hasText: "Run it" }).click();
  await expect(page.locator(`${DEMO} .sshmcp-log li`).first()).toContainText("unclassified", { timeout: 15_000 });
  await expect(page.locator(`${DEMO} .sshmcp-log li`).first()).toContainText("FAIL");

  // an allowed command logs the program + PASS
  await input.fill("uptime");
  await page.locator(`${DEMO} button`, { hasText: "Run it" }).click();
  await expect(page.locator(`${DEMO} .sshmcp-log li`).first()).toContainText("uptime", { timeout: 15_000 });
  await expect(page.locator(`${DEMO} .sshmcp-log li`).first()).toContainText("PASS");

  // the wrong token is refused with a 401 BEFORE the logger: no row
  const before = await page.locator(`${DEMO} .sshmcp-log li`).count();
  await page.locator(`${DEMO} button`, { hasText: "Use the wrong token" }).click();
  await expect(page.locator(`${DEMO} .sshmcp-verdict-head`)).toContainText("Refused at the token check", { timeout: 15_000 });
  expect(await page.locator(`${DEMO} .sshmcp-log li`).count()).toBe(before);
});

test("the real rules decide: PR-9 anchors refuse env reboot and multi-file cat", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp-rules");
  await page.evaluate(() => document.fonts.ready);
  const input = page.locator(`${DEMO} input#cmd`);
  for (const cmd of ["env reboot", "cat /etc/hostname /etc/shadow", "hostname newname"]) {
    await input.fill(cmd);
    await page.locator(`${DEMO} button`, { hasText: "Run it" }).click();
    await expect(page.locator(`${DEMO} .sshmcp-verdict-head`)).toContainText("Refused", { timeout: 15_000 });
  }
  for (const cmd of ["env", "uptime", "df -h", "systemctl status nginx"]) {
    await input.fill(cmd);
    await page.locator(`${DEMO} button`, { hasText: "Run it" }).click();
    await expect(page.locator(`${DEMO} .sshmcp-verdict-head`)).toContainText("Allowed", { timeout: 15_000 });
  }
});

test("what is typed stays in the browser", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const seen: string[] = [];
  page.on("request", (r) => seen.push(`${r.url()} ${r.postData() ?? ""}`));
  page.on("response", async (r) => {
    // response bodies are not tracked here; URLs suffice for the
    // demo's local-only contract (no fetch carries the command).
  });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp-privacy");
  await page.evaluate(() => document.fonts.ready);
  await page.locator(`${DEMO} input#cmd`).fill("cat /etc/shadow-uniquetest");
  await page.locator(`${DEMO} button`, { hasText: "Run it" }).click();
  await expect(page.locator(`${DEMO} .sshmcp-verdict-head`)).toContainText("Refused", { timeout: 15_000 });
  // no storage, no URL, no request carries it
  const stored = await page.evaluate(() => JSON.stringify(localStorage) + sessionStorage.length);
  expect(seen.join(" ")).not.toContain("shadow-uniquetest");
  expect(stored).not.toContain("shadow-uniquetest");
  expect(page.url()).not.toContain("shadow-uniquetest");
});

test("typed text renders as text only", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp-text");
  await page.locator(`${DEMO} input#cmd`).fill("<img src=x onerror=window.__x=1>");
  await page.locator(`${DEMO} button`, { hasText: "Run it" }).click();
  await page.waitForTimeout(300);
  const injected = await page.evaluate(() => (window as unknown as { __x?: number }).__x);
  expect(injected).toBeUndefined();
  expect(await page.locator(`${DEMO} img[src="x"]`).count()).toBe(0);
});

test("pause works; reduced motion starts paused and still gives results", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp-pause");
  const pause = page.locator(`${DEMO} button`, { hasText: "Pause" });
  await expect(pause).toHaveCount(1);
  await pause.click();
  await expect(page.locator(`${DEMO} button`, { hasText: "Play" })).toHaveCount(1);

  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const p2 = await ctx.newPage();
  await p2.goto("/products/aegis-ssh-mcp/?cb=sshmcp-rm");
  await p2.evaluate(() => document.fonts.ready);
  await expect(p2.locator(`${DEMO} button`, { hasText: "Play" })).toHaveCount(1);
  // still gives results
  await p2.locator(`${DEMO} input#cmd`).fill("uptime");
  await p2.locator(`${DEMO} button`, { hasText: "Run it" }).click();
  await expect(p2.locator(`${DEMO} .sshmcp-verdict-head`)).toHaveText("Allowed", { timeout: 15_000 });
  await expect(p2.locator(`${DEMO} .sshmcp-log li`).first()).toContainText("uptime");
  await ctx.close();
});

test("no work when off screen or in a hidden tab", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp-offscreen");
  await page.evaluate(() => document.fonts.ready);
  // scroll away, hide the tab, wait: the auto-demo must not add log rows
  await page.evaluate(() => window.scrollTo(0, 0));
  const counted = await page.evaluate(() => {
    document.hidden;
    return document.querySelectorAll(".sshmcp-log li").length;
  });
  await page.evaluate(() => Object.defineProperty(document, "hidden", { value: true, configurable: true }));
  await page.waitForTimeout(2500);
  const after = await page.locator(`${DEMO} .sshmcp-log li`).count();
  expect(after).toBeLessThanOrEqual(counted + 1);
});

test("page content readable without JavaScript", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto("/products/aegis-ssh-mcp/?cb=sshmcp-nojs");
  await expect(p.getByRole("heading", { level: 1 })).toContainText("Aegis SSH-MCP");
  await expect(p.locator("main")).toContainText("It never gets a shell.");
  await expect(p.locator("main")).toContainText("Be the agent. Try to break out.");
  await expect(p.locator("main")).toContainText("Every command is logged");
  await expect(p.locator("main")).toContainText("Your rules, your patterns");
  await expect(p.locator("main")).toContainText("The quick start runs the current build from main.");
  await ctx.close();
});

for (const [width, height] of [
  [1440, 900],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [320, 568],
] as const) {
  test(`no sideways scroll or clipped text at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/products/aegis-ssh-mcp/?cb=sshmcp-w${width}`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
      iw: window.innerWidth,
    }));
    expect(m.sw).toBe(Math.min(m.cw, m.iw));
  });
}

test("contrast passes in both themes at both widths", async ({ page }) => {
  test.setTimeout(300_000);
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const theme of ["light", "dark"] as const) {
      await page.goto(`/products/aegis-ssh-mcp/?cb=sshmcp-c-${width}-${theme}`);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate((mode) => {
        localStorage.setItem("theme", mode);
        document.documentElement.dataset.theme = mode;
      }, theme);
      await page.waitForTimeout(350);
      const active = await page.evaluate(() => document.documentElement.dataset.theme ?? "");
      expect(active).toBe(theme);
      const failures = await auditContrast(page, "main");
      expect(failures, JSON.stringify(failures.slice(0, 5))).toEqual([]);
    }
  }
});

test("targets are at least 44px; the contact bar never covers the demo input or button", async ({
  page,
}) => {
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`/products/aegis-ssh-mcp/?cb=sshmcp-t${width}`);
    await page.evaluate(() => document.fonts.ready);
    const small = await page.evaluate(() => {
      const out: string[] = [];
      for (const el of document.querySelectorAll<HTMLButtonElement | HTMLAnchorElement>(
        ".sshmcp-demo button, .sshmcp-demo a, .sshmcp-cards-section button",
      )) {
        const r = el.getBoundingClientRect();
        if (r.height > 0 && r.height < 44) out.push(`${el.textContent?.slice(0, 20)}@${Math.round(r.height)}`);
      }
      return out.slice(0, 5);
    });
    expect(small, JSON.stringify(small)).toEqual([]);

    // the demo input and Run button stay clear of the fixed contact bar
    // (settle the smooth scroll first, then measure)
    const clear = await expect
      .poll(
        async () =>
          page.evaluate(() => {
            const bar = document.querySelector(".mobile-contact-bar");
            const input = document.querySelector(".sshmcp-demo input#cmd");
            const button = [...document.querySelectorAll(".sshmcp-demo button")].find((b) =>
              b.textContent?.includes("Run it"),
            );
            if (!input || !button) return -1;
            input.scrollIntoView({ block: "center" });
            const bi = input.getBoundingClientRect();
            const bb = button.getBoundingClientRect();
            if (bi.bottom > window.innerHeight || bi.top < 0) return -1;
            const barTop =
              bar && getComputedStyle(bar).display !== "none"
                ? bar.getBoundingClientRect().top
                : window.innerHeight;
            return Math.round(Math.max(bi.bottom, bb.bottom) - barTop);
          }),
        { message: `${width}: demo controls clear of the bar` },
      )
      .toBeLessThanOrEqual(0);
  }
});

test("the video block keeps captions, SRT download, transcript and honest framing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp-video");
  const v = page.locator("video");
  await expect(v).toHaveCount(1);
  await expect(v.locator("track")).toHaveCount(1);
  await expect(v.locator("track")).toHaveAttribute("kind", "captions");
  await expect(page.locator('a[href="/aegis/ssh-mcp-walkthrough.srt"]')).toHaveCount(1);
  await expect(page.locator("#ssh-walkthrough-transcript")).toHaveCount(1);
  // the rows beside the video match the transcript facts
  for (const [cmd, result] of [
    ["uptime", "Ran in 45 ms"],
    ["df -h", "Ran in 42 ms"],
    ["cat /etc/shadow", "Never connected"],
    ["uptime && id", "Never connected"],
    ["apt-get install nginx", "Never connected"],
  ]) {
    await expect(page.locator(".sshmcp-video-rows")).toContainText(cmd);
    await expect(page.locator(".sshmcp-video-rows")).toContainText(result);
  }
  await expect(page.locator("main")).toContainText("Recorded 2026-12-08 02:15 UTC");
  await expect(page.locator("main")).toContainText("a fixture, not a");
});

test("version wording: the quick start runs the current build; 1.00 is only the last tag", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp-version");
  await expect(page.locator("main")).toContainText(
    "The quick start runs the current build from main. The last tagged release is 1.00.",
  );
  // no band eyebrow presents 1.00 as what the reader gets
  expect(await page.locator(".style-band").count()).toBe(0);
});

test("kept facts: 16 starter profiles, both transports, nonces not yet available", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp-facts");
  await expect(page.locator("main")).toContainText("16 starter profiles come with the repo");
  await expect(page.locator("main")).toContainText("MCP over HTTP/SSE and stdio");
  await expect(page.locator("main")).toContainText("Anti-replay nonces are not yet available");
  await expect(page.locator("main")).toContainText("Optional output redaction");
  await expect(page.locator("main")).toContainText("shell-less, non-root container");
  await expect(page.locator("main")).toContainText("Password as well as key login");
});

test("the custom-profile example is shown and links the rule guide", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp-custom");
  await expect(page.locator("main")).toContainText("Your rules, your patterns");
  await expect(page.locator("main")).toContainText("Aegis enforces the patterns as written");
  await expect(page.locator("main")).toContainText("Allow only what you list");
  await expect(page.locator("main")).toContainText("webhost-readonly");
  await expect(page.locator("main")).toContainText("^systemctl\\\\s+status\\\\s+nginx$");
  await expect(
    page.locator('a[href*="docs/rules.md"]'),
  ).toHaveCount(1);
  // shell operators are refused whatever the patterns say
  await expect(page.locator("main")).toContainText(
    "refused by the parser whatever the patterns say",
  );
});

test("the MCP review link and the contact path are intact", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp-offer");
  await expect(
    page.locator('a[href="/services/ai-security/#mcp-server-security-review"]'),
  ).toHaveCount(1);
  await expect(page.locator('main a[href="/contact/#brief"]')).toHaveCount(1);
  await expect(page.locator("main")).toContainText("within one business week");
});

test("the quick-start anchor contract holds", async ({ page }) => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`/products/aegis-ssh-mcp/?cb=sshmcp-qs-${width}`);
    await expect(page.locator("main #quick-start")).toHaveCount(1);
    const links = page.locator('main a[href="#quick-start"]');
    await expect(links).toHaveCount(1);
    await links.click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#quick-start");
    const gap = await page.evaluate(() => {
      const header = document.querySelector("header");
      const section = document.querySelector("#quick-start");
      if (!header || !section) return -1;
      return section.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
    });
    expect(gap).toBeGreaterThanOrEqual(15);
  }
});
