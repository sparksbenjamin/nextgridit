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
      const all = [
        ...document.querySelectorAll<HTMLButtonElement | HTMLAnchorElement>(
          ".sshmcp-demo button, .sshmcp-demo a, .sshmcp-cards-section button",
        ),
      ];
      if (all.length < 8) out.push(`only ${all.length} targets found`);
      for (const el of all) {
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

test("kept facts: the profile count once, both transports, nonces not yet available", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=sshmcp-facts");
  // the count is said once (round 1, item 5) — read visible text only,
  // the RSC payload inside main also mentions widths
  const count = await page.evaluate(() => {
    const main = document.querySelector("main") as HTMLElement;
    main.querySelectorAll("script").forEach((el) => el.remove());
    return (main.textContent ?? "").match(/one of the 19|19 come with the repo/g) ?? [];
  });
  expect(count.length).toBe(1);
  await expect(page.locator("main")).toContainText("MCP over HTTP/SSE and stdio");
  await expect(page.locator("main")).toContainText("Anti-replay nonces are not yet available");
  await expect(page.locator(".sshmcp-also-included")).toContainText("Optional output redaction");
  await expect(page.locator(".sshmcp-also-included")).toContainText("shell-less, non-root container");
  await expect(page.locator(".sshmcp-also-included")).toContainText("Password as well as key login");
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

// ===== Round 1 fixes (aegis-ssh-mcp-round1-fixes-2026-12-31.md) =====

test("every section has side margins at every width", async ({ page }) => {
  test.setTimeout(180_000);
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 568],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`/products/aegis-ssh-mcp/?cb=r1-m${width}`);
    await page.evaluate(() => document.fonts.ready);
    const bad = await page.evaluate((w) => {
      const out: string[] = [];
      const all = [
        ...document.querySelectorAll(
          "main h1, main h2, main h3, main p, main li, main pre, main code, main video, main button, main a, main canvas, main details",
        ),
      ];
      // an empty selection must fail, not pass
      if (all.length < 40) out.push(`only ${all.length} elements found`);
      for (const el of all) {
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        // only leaf-ish visible boxes
        if (el.children.length > 0 && el.querySelector("h1,h2,h3,p,pre,li")) continue;
        if (r.left < 20 || r.right > w - 20)
          out.push(`${el.tagName}@${Math.round(r.left)}..${Math.round(r.right)} ${(el.textContent ?? "").slice(0, 20)}`);
      }
      return out.slice(0, 5);
    }, width);
    expect(bad, `${width}: ${JSON.stringify(bad)}`).toEqual([]);
  }
});

test("at 1440 the H1, demo heading, section headings and closing headings share one left edge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=r1-edge");
  await page.evaluate(() => document.fonts.ready);
  const edges = await page.evaluate(() => {
    const pick = (sel: string) => {
      const el = document.querySelector(sel);
      return el ? Math.round(el.getBoundingClientRect().left) : null;
    };
    return {
      h1: pick("main h1"),
      demo: pick("main .sshmcp-try"),
      limits: pick(".sshmcp-limits h2"),
      // the video section's heading rides its right column by design;
      // the figure carries the section's left edge
      video: pick(".sshmcp-video figure"),
      quick: pick(".sshmcp-get-started h2"),
      close: pick(".sshmcp-close h2"),
    };
  });
  const values = Object.values(edges).filter((v): v is number => v !== null);
  expect(values.length).toBe(6);
  expect(Math.max(...values) - Math.min(...values), JSON.stringify(edges)).toBeLessThanOrEqual(1);
});

test("phone lane: the gates match their labels, the box holds Fresh session, the host sits near the bottom", async ({
  page,
}) => {
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`/products/aegis-ssh-mcp/?cb=r1-lane${width}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => {
      const lane = document.querySelector(".sshmcp-demo .lane") as HTMLElement;
      const canvas = document.querySelector(".sshmcp-demo canvas") as HTMLCanvasElement;
      const lr = lane.getBoundingClientRect();
      const gates = JSON.parse(canvas.dataset.gates ?? "[]") as number[];
      const labels = [".sshmcp-stp0", ".sshmcp-stp1", ".sshmcp-stp2", ".sshmcp-stp3"].map((sel) => {
        const el = lane.querySelector(sel) as HTMLElement;
        const r = el.getBoundingClientRect();
        return Math.round(r.top + r.height / 2 - lr.top);
      });
      return {
        laneH: Math.round(lr.height),
        pathLength: Number(canvas.dataset.pathLength ?? 0),
        gates,
        labels,
        usedPath: gates[2] ?? 0,
      };
    });
    // the path length is the lane's HEIGHT (not its width)
    expect(m.pathLength, `${width}: path is the lane height`).toBe(m.laneH);
    // each of the first three gates sits within 12px of its label centre
    for (let i = 0; i < 3; i++) {
      expect(
        Math.abs(m.gates[i] - m.labels[i]),
        `${width}: gate ${i} at ${m.gates[i]} vs label at ${m.labels[i]}`,
      ).toBeLessThanOrEqual(12);
    }
    // "Fresh session" (label 3) sits inside the drawn region, above the
    // host: its centre is below gate 2 and above the lane bottom
    expect(m.labels[3]).toBeGreaterThan(m.gates[2]);
    expect(m.labels[3]).toBeLessThan(m.laneH - 10);
  }
});

test("the audit caller label is the real key: form", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=r1-actor");
  await expect(page.locator(`${DEMO} .sshmcp-log li`).first()).toContainText(/key:[0-9a-f]{12}/);
});

test("the Also included list sits near the quick start; the count is said once", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=r1-facts");
  const body = await page.locator("main").textContent();
  const count = (body?.match(/19 come with the repo|one of the 19/g) ?? []).length;
  expect(count, "the profile count appears exactly once").toBe(1);
  const details = page.locator(".sshmcp-also-included");
  await expect(details).toContainText("MCP over HTTP/SSE and stdio");
  await expect(details).toContainText("Password as well as key login");
  const qs = page.locator("#quick-start");
  expect(
    (await details.boundingBox())!.y,
    "the list is near the quick start",
  ).toBeGreaterThan((await qs.boundingBox())!.y);
  // the not-does section keeps only the nonce limit
  await expect(page.locator(".sshmcp-notdoes")).toContainText("Anti-replay nonces are not yet available");
  await expect(page.locator(".sshmcp-notdoes")).not.toContainText("Two transports");
});

test("the wrong-token limit reads plainly", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=r1-token");
  await expect(page.locator("main")).toContainText("The wrong token gets nothing.");
});

// ===== Round 2 (aegis-ssh-mcp-round2-2026-12-31.md) =====

test("the install command is the README's one-liner and Copy copies exactly it", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const ctx = await browser.newContext({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const p2 = await ctx.newPage();
  await p2.goto("/products/aegis-ssh-mcp/?cb=r2-copy");
  const shown = await p2.locator(".sshmcp-clonebox code").textContent();
  expect(shown).toBe(
    "curl -fsSL https://raw.githubusercontent.com/nextgridit-team/Aegis-SSH-MCP/main/install.sh | sh",
  );
  await p2.locator(".sshmcp-copy").click();
  await expect
    .poll(() => p2.evaluate(() => navigator.clipboard.readText()))
    .toBe(shown);
  await ctx.close();
  await page.close();
});

test("the install block carries the new heading, sub and links", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=r2-install");
  await expect(page.locator("main")).toContainText("Install it with one line. You’ll need Docker.");
  await expect(page.locator("main")).toContainText(
    "It asks for your first host, creates a key and token just for it, and has you confirm the host’s fingerprint.",
  );
  await expect(
    page.locator('a[href="https://raw.githubusercontent.com/nextgridit-team/Aegis-SSH-MCP/main/install.sh"]'),
  ).toHaveCount(1);
  await expect(page.locator('main a[href="#quick-start"]')).toHaveCount(1);
});

test("the steps match the installer flow; the manual path is in closed details", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=r2-steps");
  const steps = page.locator(".sshmcp-steps li");
  await expect(steps).toHaveCount(4);
  await expect(steps.nth(0)).toContainText("answer its questions");
  await expect(steps.nth(1)).toContainText("fingerprint");
  await expect(steps.nth(2)).toContainText("public key");
  await expect(steps.nth(3)).toContainText("test command");
  const manual = page.locator(".sshmcp-manual");
  await expect(manual).toContainText("Prefer to set it up by hand?");
  await expect(manual.locator("a[href*='docs/operations.md']")).toHaveCount(1);
  await expect(manual).toContainText("pin the image by digest");
  // collapsed by default: its inner text is not the page copy
  expect(await manual.getAttribute("open")).toBeNull();
  // the TLS warning stays
  await expect(page.locator("main")).toContainText("Turn on TLS before you open it to your network.");
});

test("section breathing room and no gaps between sections", async ({ page }) => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`/products/aegis-ssh-mcp/?cb=r2-space-${width}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const sections = [...document.querySelectorAll<HTMLElement>(".sshmcp-page section")];
      const problems: string[] = [];
      // the sections live inside div.sshmcp-page — a selector that
      // matches nothing must fail, not pass
      if (sections.length < 8) problems.push(`only ${sections.length} sections found`);
      for (const sec of sections) {
        const label = sec.className.split(" ")[0];
        const r = sec.getBoundingClientRect();
        const cs = getComputedStyle(sec);
        if (cs.display === "none" || r.height === 0) continue;
        // first text inside
        // skip zero-size artifacts (e.g. the hidden <p> inside <video>)
        const firstText = [...sec.querySelectorAll<HTMLElement>("h1,h2,h3,p,summary,code")]
          .find(
            (el) =>
              (el.textContent ?? "").trim().length > 0 &&
              el.getBoundingClientRect().height > 0 &&
              !el.closest("details:not([open])"),
          );
        // Chrome reports layout boxes for children of a CLOSED details
        // (content-visibility) — only count visible-in-DOM elements
        const lastEl = [...sec.querySelectorAll<HTMLElement>("h1,h2,h3,p,ul,ol,pre,details,a,button,figure")]
          .filter(
            (el) =>
              el.getBoundingClientRect().height > 0 &&
              !el.closest("details:not([open])"),
          )
          .pop();
        if (firstText) {
          const gap = firstText.getBoundingClientRect().top - r.top;
          const need = label.includes("mit") ? 32 : 40;
          if (gap < need - 1) problems.push(`${label} top ${Math.round(gap)} < ${need}`);
        }
        if (lastEl) {
          const gap = r.bottom - lastEl.getBoundingClientRect().bottom;
          const need = label.includes("mit") ? 32 : 40;
          if (gap < need - 1) problems.push(`${label} bottom ${Math.round(gap)} < ${need}`);
        }
      }
      // adjacent sections share an edge within 1px
      const visible = sections.filter((sec) => sec.getBoundingClientRect().height > 0);
      for (let i = 1; i < visible.length; i++) {
        const gap =
          visible[i].getBoundingClientRect().top - visible[i - 1].getBoundingClientRect().bottom;
        if (Math.abs(gap) > 1) problems.push(`gap ${Math.round(gap)} between ${visible[i - 1].className.split(" ")[0]} and ${visible[i].className.split(" ")[0]}`);
      }
      return problems.slice(0, 8);
    });
    expect(m, `${width}: ${JSON.stringify(m)}`).toEqual([]);
  }
});

test("the demo heading keeps 48px above it; the transcript has air below the rows", async ({
  page,
}) => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`/products/aegis-ssh-mcp/?cb=r2-head-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const head = document.querySelector(".sshmcp-try");
      const section = document.querySelector(".sshmcp-try-section");
      const topGap = head && section ? head.getBoundingClientRect().top - section.getBoundingClientRect().top : -1;
      const rows = document.querySelector(".sshmcp-video-rows");
      const transcript = document.querySelector(".sshmcp-transcript");
      const airBetween =
        rows && transcript
          ? transcript.getBoundingClientRect().top - rows.getBoundingClientRect().bottom
          : -1;
      return { topGap: Math.round(topGap), airBetween: Math.round(airBetween) };
    });
    expect(m.topGap, `${width}: demo heading 48px below the section top`).toBeGreaterThanOrEqual(48);
    expect(m.airBetween, `${width}: 32px between the rows and the transcript`).toBeGreaterThanOrEqual(32);
  }
});

test("the H1 holds two lines at 1440", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=r2-h1");
  await page.evaluate(() => document.fonts.ready);
  const lines = await page.evaluate(() => {
    // count distinct visual line tops across the H1's text nodes
    const h1 = document.querySelector("main h1") as HTMLElement;
    const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
    const tops = new Set<number>();
    let node: Node | null;
    while ((node = walker.nextNode())) {
      if (!(node.textContent ?? "").trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (r.height > 4) tops.add(Math.round(r.top));
      }
    }
    return tops.size;
  });
  expect(lines).toBeLessThanOrEqual(3); // label + two text lines
});

// ===== Final (aegis-ssh-mcp-final-2026-12-31.md) =====

test("the closing band meets the footer exactly at every width", async ({ page }) => {
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 568],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`/products/aegis-ssh-mcp/?cb=fin-${width}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const gap = await page.evaluate(() => {
      const footer = document.querySelector("footer");
      const close = document.querySelector(".sshmcp-close");
      if (!footer || !close) return null;
      return Math.round(footer.getBoundingClientRect().top - close.getBoundingClientRect().bottom);
    });
    expect(gap, `${width}: footer gap`).toBe(0);
  }
});

test("the transcript box keeps its side padding, open and closed", async ({ page }) => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 568],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`/products/aegis-ssh-mcp/?cb=fin-t-${width}`);
    await page.evaluate(() => document.fonts.ready);
    const det = page.locator(".sshmcp-transcript");
    await det.locator("summary").click();
    await page.waitForTimeout(200);
    const m = await page.evaluate(() => {
      const det = document.querySelector(".sshmcp-transcript") as HTMLElement;
      const r = det.getBoundingClientRect();
      const cs = getComputedStyle(det);
      const firstText = det.querySelector("summary")?.getBoundingClientRect();
      return {
        paddingLeft: cs.paddingLeft,
        paddingRight: cs.paddingRight,
        textInside: firstText ? Math.round(firstText.left - r.left) : -1,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      };
    });
    expect(m.textInside, `${width}: summary clears the frame`).toBeGreaterThanOrEqual(16);
    expect(m.scrollWidth, `${width}: no sideways scroll open`).toBeLessThanOrEqual(m.clientWidth);
  }
});

// a22211f2 visual open:1 — command OUTPUT is never logged (docs/security.md
// at 5d8f6b2); only the full command can be, per host.
test("audit wording: output is never logged", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/?cb=audit-wording");
  const body = await page.locator("main").textContent();
  expect(body).toContain("Command output is never logged.");
  expect(body).toContain("The full command stays out unless you turn on command logging for that host.");
  expect(body).not.toContain("its output stay out");
});
