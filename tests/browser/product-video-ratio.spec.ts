import { expect, test } from "@playwright/test";

// R-501: the WAF walkthrough poster is 1200x1740 (0.690) while the MP4 is 16:9,
// so with `height: auto` the poster state built a 1280x1856 box at 1440x900 —
// twice the viewport, control bar below the fold, elementFromPoint(null) where
// the controls render. The player box must carry the media's ratio from first
// paint, before any play().
test.describe("product walkthrough players reserve the media aspect ratio", () => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    for (const path of [
      "/products/aegis-waf/",
      "/products/aegis-ssh-mcp/",
    ] as const) {
      test(`${path} at ${width}x${height}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        const response = await page.goto(path);
        expect(response?.status(), `${path} status`).toBe(200);

        // Metadata only — never play(). videoWidth/videoHeight need
        // loadedmetadata, which `preload="metadata"` already triggers.
        await page.waitForFunction(() => {
          const video = document.querySelector("main video") as HTMLVideoElement | null;
          return Boolean(video && video.videoWidth > 0 && video.videoHeight > 0);
        });

        // The hit test only means anything with the player on screen: an
        // off-viewport point makes elementFromPoint return null whatever the
        // layout does. Scroll the player into view first, then measure.
        await page.locator("main video").scrollIntoViewIfNeeded();
        await page.waitForTimeout(150);

        const measured = await page.evaluate(() => {
          const video = document.querySelector("main video") as HTMLVideoElement;
          const rect = video.getBoundingClientRect();
          const hit = document.elementFromPoint(
            rect.left + rect.width / 2,
            rect.bottom - 18,
          );
          return {
            width: rect.width,
            height: rect.height,
            videoWidth: video.videoWidth,
            videoHeight: video.videoHeight,
            boxRatio: rect.width / rect.height,
            mediaRatio: video.videoWidth / video.videoHeight,
            hitIsVideo: hit === video,
            hitTag: hit ? hit.tagName : null,
            innerHeight: window.innerHeight,
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          };
        });

        expect(
          Math.abs(measured.boxRatio - measured.mediaRatio),
          `${path} @${width}: box ratio ${measured.boxRatio.toFixed(3)} vs media ${measured.mediaRatio.toFixed(3)}`,
        ).toBeLessThan(0.02);
        expect(
          measured.height,
          `${path} @${width}: player ${Math.round(measured.height)}px must fit the ${measured.innerHeight}px viewport`,
        ).toBeLessThanOrEqual(measured.innerHeight);
        expect(
          measured.hitIsVideo,
          `${path} @${width}: the control-bar hit test must land on the video (got ${measured.hitTag})`,
        ).toBe(true);
        expect(
          measured.scrollWidth,
          `${path} @${width}: no horizontal overflow`,
        ).toBeLessThanOrEqual(measured.innerWidth);
      });
    }
  }
});
