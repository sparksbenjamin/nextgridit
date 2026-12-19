import { expect, test } from "@playwright/test";

// R-500: every page that emits a Service node re-declared #professionalservice
// inline with only @type/name/url/telephone/email. That made the same @id appear
// twice with different bodies on all 20 /services/*/ pages, and the second copy
// dropped `address` (required for a LocalBusiness subtype) and `logo`. The full
// node now lives once in the layout graph and every other mention is a bare
// reference.
test("every service page defines #professionalservice exactly once", async ({
  page,
  request,
}) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status(), "sitemap").toBe(200);
  const xml = await sitemap.text();
  const servicePages = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => new URL(match[1]).pathname)
    .filter((path) => /^\/services\/[a-z0-9-]+\/$/.test(path));
  expect(servicePages.length, "20 /services/*/ pages in the sitemap").toBe(20);

  const bodies: string[] = [];

  for (const path of servicePages) {
    const response = await page.goto(path);
    expect(response?.status(), `${path} status`).toBe(200);

    const graph = await page.evaluate(() => {
      const nodes: Array<Record<string, unknown>> = [];
      for (const script of document.querySelectorAll(
        'script[type="application/ld+json"]',
      )) {
        const parsed = JSON.parse(script.textContent || "null");
        const walk = (value: unknown) => {
          if (Array.isArray(value)) {
            value.forEach(walk);
            return;
          }
          if (!value || typeof value !== "object") return;
          const record = value as Record<string, unknown>;
          if (typeof record["@graph"] !== "undefined") walk(record["@graph"]);
          if (typeof record["@type"] !== "undefined" || typeof record["@id"] !== "undefined") {
            nodes.push(record);
          }
          for (const [key, child] of Object.entries(record)) {
            if (key === "@graph") continue;
            if (child && typeof child === "object") walk(child);
          }
        };
        walk(parsed);
      }
      return nodes
        .filter(
          (node) =>
            node["@id"] === "https://www.nextgridit.com/#professionalservice",
        )
        .map((node) => ({ keys: Object.keys(node).sort(), json: JSON.stringify(node) }));
    });

    expect(graph.length, `${path}: mentions of #professionalservice`).toBeGreaterThan(0);

    const definitions = graph.filter((node) => node.keys.length > 1);
    expect(
      definitions.length,
      `${path}: exactly one node defines #professionalservice (found ${definitions.length})`,
    ).toBe(1);

    const definition = JSON.parse(definitions[0].json) as Record<string, unknown>;
    expect(definition["@type"], `${path}: @type`).toBeTruthy();
    expect(
      String(definition["@type"]),
      `${path}: ProfessionalService subtype`,
    ).toContain("ProfessionalService");
    expect(
      JSON.stringify(definition["address"] ?? null),
      `${path}: address present`,
    ).not.toBe("null");
    expect(definition["logo"], `${path}: logo present`).toBeTruthy();

    for (const reference of graph.filter((node) => node.keys.length === 1)) {
      expect(reference.keys, `${path}: bare reference keys`).toEqual(["@id"]);
    }

    bodies.push(definitions[0].json);
  }

  // One body sitewide: the shared @id must not differ between pages.
  const unique = new Set(bodies);
  expect(unique.size, "one #professionalservice body across every service page").toBe(1);
});
