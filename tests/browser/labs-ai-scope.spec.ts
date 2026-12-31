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

  // Labs-vs-products (2026-12-30): the tool cards moved off /labs/ — their
  // claims ("no shell", "declared set") now live on the product pages, so
  // this spec checks them there instead.
  const ssh = await (await page.request.get("/products/aegis-ssh-mcp/")).text();
  expect(ssh, "the SSH-MCP page still says no shell").toMatch(/no shell/i);
  const api = await (await page.request.get("/products/aegis-api-mcp/")).text();
  expect(api, "the API-MCP page still names its declared operations").toMatch(
    /only declared operations exist/i,
  );
});

test("exploit detections research is reachable from at least two hub pages", async ({
  page,
}) => {
  // SEO open:1 (bb8f7c8 review): after the Labs/Products split the research
  // page hung off a single Labs link. The resources index now carries a
  // Published research section as the second inbound link.
  const resources = await (
    await page.request.get("/resources/")
  ).text();
  const match = resources.match(
    /href="\/products\/exploit-detections\/"[^>]*>(?:[^<]*<[^>]*>)*\s*Read the research/,
  );
  expect(match, "the resources index links the published research").not.toBeNull();

  const labs = await (await page.request.get("/labs/")).text();
  expect(labs, "the labs page still links the research").toMatch(
    /href="\/products\/exploit-detections\/"/,
  );
});
