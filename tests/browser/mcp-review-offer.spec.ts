// R-846: the MCP Server Security Review ($2,500, CFO decisions item 10)
// ships as a section on /services/ai-security/, a pricing row, and links
// from the SSH-MCP and API-MCP product pages. The CFO's boundary rule is
// part of the approval: the copy must keep adopted third-party AI tools
// and governance needs on the $3,500 Guardrails Assessment.
import { expect, test } from "@playwright/test";

const SECTION = "/services/ai-security/#mcp-server-security-review";

test("the ai-security service page carries the MCP review section with the CFO boundary rule", async ({
  page,
}) => {
  await page.goto(`/services/ai-security/?cb=r846-mcp-review`);
  const section = page.locator("#mcp-server-security-review");
  await expect(section).toHaveCount(1);
  await expect(section.locator("h2")).toContainText(
    "MCP Server Security Review — $2,500 fixed",
  );
  await expect(section).toContainText(
    "One MCP server or agent API you built or deploy, up to 10 tools, remote.",
  );
  await expect(section).toContainText(
    "one retest of the reported findings within 30 days",
  );
  await expect(section).toContainText(
    "Written authorization from the owner before any testing. Not a certification.",
  );
  // Boundary rule verbatim: adopted tools and governance needs route to
  // the Guardrails Assessment, not this review.
  await expect(section).toContainText(
    "If the AI tool is a third-party product your team adopted (Copilot, a ChatGPT or Claude workspace), or you need data-flow mapping, permission inventory, policy and tested rollback, that is the AI Security & Agent Guardrails Assessment.",
  );
  await expect(
    section.locator('a[href="/pricing/#mcp-server-security-review"]'),
  ).toHaveCount(1);
});

test("the pricing page carries the MCP Server Security Review card at $2,500", async ({
  page,
}) => {
  await page.goto(`/pricing/?cb=r846-mcp-review`);
  const card = page.locator("#mcp-server-security-review");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("$2,500 fixed");
  await expect(card).toContainText(
    "One MCP server or agent API you built or deploy, up to 10 tools, remote",
  );
  await expect(card).toContainText(
    "Written authorization from the owner is required before any testing",
  );
  // The card repeats the boundary so a buyer comparing cards lands on the
  // right offer.
  await expect(card).toContainText("AI Security & Agent Guardrails Assessment");
  const schema = JSON.parse(
    await page.locator("#pricing-offer-schema").innerText(),
  );
  const offer = schema.itemListElement.find(
    (item: { item: { name: string } }) =>
      item.item.name === "MCP Server Security Review",
  );
  expect(offer?.item.price).toBe(2500);
});

test("the SSH-MCP and API-MCP product pages link to the review section", async ({
  page,
}) => {
  for (const path of ["/products/aegis-ssh-mcp/", "/products/aegis-api-mcp/"]) {
    await page.goto(`${path}?cb=r846-mcp-review`);
    const link = page.locator(`main a[href="${SECTION}"]`);
    await expect(link, `${path} links the review section`).toHaveCount(1);
    await expect(link).toContainText("MCP Server Security Review");
  }
});
