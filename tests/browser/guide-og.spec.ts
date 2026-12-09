import { expect, test } from "@playwright/test";
import { siteConfig } from "../../src/lib/site-data";

test("every guide emits its own absolute social card", async ({ page }) => {
  await page.goto("/guides/");
  const guides = await page.evaluate(() => [
    ...new Set(
      [...document.querySelectorAll('main a[href^="/guides/"]')].flatMap(
        (anchor) => {
          const href = anchor.getAttribute("href");
          return href && href !== "/guides/" && href.startsWith("/guides/")
            ? [href]
            : [];
        },
      ),
    ),
  ]);

  expect(guides.length).toBe(11);

  for (const guide of guides) {
    await page.goto(guide);
    const metadata = await page.evaluate(() => {
      const content = (selector: string) =>
        document.querySelector(selector)?.getAttribute("content") ?? "";
      return {
        ogImage: content('meta[property="og:image"]'),
        ogAlt: content('meta[property="og:image:alt"]'),
        twitterImage: content('meta[name="twitter:image"]'),
        twitterAlt: content('meta[name="twitter:image:alt"]'),
      };
    });

    expect(metadata.ogImage).toMatch(
      new RegExp(`^${siteConfig.url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/og/guides/.+\\.png$`),
    );
    expect(metadata.ogAlt.trim().length).toBeGreaterThan(0);
    expect(metadata.twitterAlt.trim().length).toBeGreaterThan(0);
    expect(metadata.twitterImage).toBe(metadata.ogImage);

    const path = new URL(metadata.ogImage).pathname;
    const image = await page.evaluate(async (src) => {
      const response = await fetch(src);
      if (!response.ok) return { status: response.status, width: 0, height: 0 };
      const bitmap = await createImageBitmap(await response.blob());
      return { status: response.status, width: bitmap.width, height: bitmap.height };
    }, path);

    expect(image.status).toBe(200);
    expect(image.width).toBe(1200);
    expect(image.height).toBe(630);
  }
});
