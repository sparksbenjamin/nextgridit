import { expect, test } from "@playwright/test";

// R-804: the homepage trust strip carried "100+ medical offices assessed for HIPAA
// security" with nothing on the page to substantiate it — /company-facts/ states no
// count, and Review's journey read the string once on `/`. /about/ does state the same
// figure ("…including assessments of more than 100 medical offices", the basis R-52
// and R-79 accepted), so the item is now a link to that page: the claim and its basis
// sit one tap apart, and the figure is only allowed to stay while /about/ still
// carries it.
//
// The assertion is written so it holds whichever way the row is settled: if the string
// is on `/`, /about/ must carry the matching figure and the item must link to it; if
// it is not, its absence is asserted. The rest of the strip is pinned either way.

const FIGURE = "100+";
const CLAIM = "medical offices assessed for HIPAA security";
const ABOUT_BASIS = "assessments of more than 100 medical offices";

test.describe("R-804 hero trust claim", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the 100+ medical-offices claim is corroborated on /about/", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/?cb=r804", { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);

    const facts = await page.evaluate(
      ([figure, claim]) => {
        const strip = document.querySelector('ul[aria-label="Practice highlights"]');
        const items = strip ? [...strip.querySelectorAll("li")] : [];
        const claimItem = items.find((item) => (item.textContent || "").includes(claim)) ?? null;
        return {
          stripFound: Boolean(strip),
          itemCount: items.length,
          texts: items.map((item) => (item.textContent || "").replace(/\s+/g, " ").trim()),
          hasFigure: (document.body.innerText || "").includes(`${figure} ${claim}`),
          claimHref: claimItem?.querySelector("a")?.getAttribute("href") ?? null,
        };
      },
      [FIGURE, CLAIM] as const,
    );

    expect(facts.stripFound, "the hero trust strip renders").toBe(true);
    expect(facts.itemCount, "the trust strip keeps its items").toBe(4);
    expect(facts.texts.join(" | "), "the 20+ years item is untouched").toContain(
      "20+ years of professional IT experience",
    );
    expect(facts.texts.join(" | "), "the Aegis item is untouched").toContain(
      "MIT-licensed Aegis WAF and SSH-MCP",
    );
    expect(facts.texts.join(" | "), "the MSRC item is untouched").toContain(
      "MSRC advisory credit for CVE-2025-33051",
    );

    if (facts.hasFigure) {
      // The figure may only stay if the page it can be reached from states it too.
      expect(facts.claimHref, "the 100+ item links to the page that states the figure").toBe("/about/");
      const about = await page.request.get("/about/?cb=r804");
      expect(about.status(), "/about/ is reachable").toBe(200);
      const aboutText = (await about.text()).replace(/\s+/g, " ");
      expect(aboutText, "/about/ carries the matching figure").toContain(ABOUT_BASIS);
    } else {
      expect(facts.texts.join(" | "), "the claim is gone from the strip as well").not.toContain(CLAIM);
    }

    // No new claims ride along: the strip is the same four items, no metric/SLA/
    // certification/guarantee wording added.
    const stripText = facts.texts.join(" | ").toLowerCase();
    for (const banned of ["sla", "guarantee", "certified", "uptime", "% uptime"]) {
      expect(stripText, `the strip gained no "${banned}" claim`).not.toContain(banned);
    }
  });
});
