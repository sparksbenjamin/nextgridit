import { expect, test } from "@playwright/test";

const walkthroughPages = [
  "/products/aegis-ssh-mcp/",
  "/products/aegis-dns/",
  "/products/aegis-ai-dlp/",
  "/products/dns-blocking/",
];

for (const path of walkthroughPages) {
  test(`${path} walkthrough has one captions track and an accessible name`, async ({
    page,
  }) => {
    await page.goto(path);

    const video = page.locator("video");
    await expect(video).toHaveCount(1);
    await expect(video.locator('track[kind="captions"]')).toHaveCount(1);
    await expect(video).toHaveAccessibleName(/\S+/);
  });
}

test("SSH-MCP turns captions on by default", async ({ page }) => {
  await page.goto("/products/aegis-ssh-mcp/");
  await expect
    .poll(() =>
      page
        .locator("video")
        .evaluate((video: HTMLVideoElement) => video.textTracks[0]?.mode),
    )
    .toBe("showing");
});
