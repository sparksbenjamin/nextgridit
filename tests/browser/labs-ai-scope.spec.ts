import { expect, test } from "@playwright/test";

// R-392: the /labs/ AI scope panel said "Local AI" / "self-hosted" only and
// promised that source material, telemetry and client data could not "leave the
// controlled environment" — a blanket no-egress claim the rest of the site does
// not make (/local-first/ and /project-fit/ name hosted, local and hybrid with
// the provider non-implication caveat). Own spec file: disjoint from site.spec.ts.
test("the labs AI scope names hosted, local and hybrid without an egress promise", async ({
  page,
}) => {
  await page.goto("/labs/?cb=r392-ai-scope");
  await page.evaluate(() => document.fonts.ready);

  const state = await page.evaluate(() => {
    const main = document.querySelector("main");
    const sections = [...(main?.querySelectorAll("section") ?? [])];
    const panel = sections.find((section) =>
      (section.textContent ?? "").includes("AI for Research"),
    );
    return {
      mainText: (main as HTMLElement | null)?.innerText ?? "",
      panelText: (panel?.textContent ?? "").replace(/\s+/g, " ").trim(),
    };
  });

  expect(state.panelText, "the AI scope panel renders").not.toBe("");
  expect(state.panelText).toMatch(/hybrid/i);
  expect(state.panelText).toMatch(/hosted/i);
  expect(state.panelText).toMatch(/local/i);
  expect(state.panelText).toMatch(/Claude/);
  expect(state.panelText).toMatch(/does not imply a partnership or endorsement/i);

  // No blanket data-residency promise anywhere in the page body.
  expect(state.mainText).not.toMatch(/cannot leave/i);
  expect(state.mainText).not.toMatch(/leave the controlled environment/i);

  // The untouched product claims stay.
  expect(state.mainText).toMatch(/no shell/i);
  expect(state.mainText).toMatch(/declared set/i);
});
