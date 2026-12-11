import { expect, test } from "@playwright/test";

test("product walkthroughs have audible audio and English captions", async ({ page }) => {
  await page.goto("/products/");
  const pages = await page.locator('main a[href^="/products/"]').evaluateAll((links) =>
    [...new Set(links.map((link) => (link as HTMLAnchorElement).pathname))],
  );
  let walkthroughs = 0;
  for (const path of pages) {
    await page.goto(path);
    for (const video of await page.locator("main video").all()) {
      await expect(video, path).toHaveJSProperty("muted", false);
      await expect(video, path).toHaveJSProperty("playsInline", true);
      await expect(video.locator('track[kind="captions"][srclang="en"]'), path).toHaveCount(1);
      const fractionWithAudio = await video.evaluate(async (element) => {
        const source = element.querySelector("source")?.src || (element as HTMLVideoElement).src;
        const response = await fetch(source);
        if (!response.ok) throw new Error(`Video returned HTTP ${response.status}`);
        const decoder = new OfflineAudioContext(1, 1, 24000);
        const audio = await decoder.decodeAudioData(await response.arrayBuffer());
        const samples = audio.getChannelData(0);
        const block = Math.round(audio.sampleRate / 10);
        let audible = 0;
        for (let offset = 0; offset < samples.length; offset += block) {
          let energy = 0;
          const end = Math.min(offset + block, samples.length);
          for (let index = offset; index < end; index++) energy += samples[index] ** 2;
          if (energy / (end - offset) > 0.0001) audible++;
        }
        return audible / Math.ceil(samples.length / block);
      });
      expect(fractionWithAudio, path).toBeGreaterThan(0.2);
      walkthroughs++;
    }
  }
  expect(walkthroughs).toBeGreaterThanOrEqual(5);
});
