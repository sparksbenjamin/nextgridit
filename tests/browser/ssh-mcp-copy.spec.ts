import { expect, test } from "@playwright/test";

// R-523: /products/aegis-ssh-mcp/ published an internal task-list token in its
// limitation list. A visitor must never read a planning artifact like "TODO".
// A separate spec so the shared site.spec.ts stays free for the in-flight
// header and kit work.
for (const { width, height } of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`the Aegis SSH-MCP page publishes no internal task-list token at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const response = await page.goto("/products/aegis-ssh-mcp/");
    expect(response?.status(), "/products/aegis-ssh-mcp/").toBe(200);

    const state = await page.evaluate(() => {
      const main = document.querySelector("main");
      return {
        text: main?.innerText ?? "",
        h1: main?.querySelectorAll("h1").length ?? 0,
      };
    });

    expect(state.h1, `${width}px: one main heading`).toBe(1);
    expect(state.text, `${width}px: no TODO token in main copy`).not.toMatch(
      /\bTODO\b/i,
    );
    // The limitation itself must survive the rewording.
    expect(
      state.text,
      `${width}px: the anti-replay limitation is still stated`,
    ).toContain("Anti-replay nonces");
    expect(
      state.text,
      `${width}px: the limitation still says it is unavailable`,
    ).toMatch(/are not yet available/i);
  });
}
