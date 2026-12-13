import assert from "node:assert/strict";
import { test } from "node:test";
import { faqs, getService, siteConfig } from "../src/lib/site-data";
import { createServiceSchema } from "../src/lib/seo";

test("the canonical AI security service covers scoped guardrails without claiming a managed product", () => {
  const service = getService("ai-security");
  if (!service) throw new Error("/services/ai-security/ must resolve");
  assert.equal(service.slug, "ai-security");
  assert.equal(
    service.title,
    "AI Security & Agent Guardrails in Upstate South Carolina",
  );
  assert.match(service.metaTitle ?? "", /Upstate SC/);
  assert.equal(service.kicker, "AI Governance & Guardrails");
  assert.match(service.summary, /AI governance and agent guardrails/i);

  const copy = [
    service.title,
    service.summary,
    service.description,
    service.audience,
    ...service.outcomes,
    ...service.deliverables,
    ...service.process.flatMap((step) => [step.title, step.description]),
    service.pricing,
    service.delivery,
    ...service.faq.flatMap((item) => [item.question, item.answer]),
  ].join(" ");

  for (const deliverable of [
    "Data-flow and model-routing",
    "Agent permissions and tool inventory",
    "Scoped control validation",
    "Policy handoff",
    "rollback",
  ]) {
    assert.ok(copy.includes(deliverable), `service names ${deliverable}`);
  }
  for (const provider of ["Claude", "OpenAI", "Grok"]) {
    assert.ok(copy.includes(provider), `service names ${provider}`);
  }
  for (const option of ["hosted", "private", "hybrid"]) {
    assert.ok(copy.toLowerCase().includes(option), `service names ${option}`);
  }
  assert.match(copy, /no Aegis managed service SKU/i);
  assert.match(copy, /do not imply a partnership|does not imply a partnership/i);
  assert.match(copy, /no guarantee.*eliminates AI risk|not a certification/i);
  assert.match(
    service.delivery,
    /remote and scoped on-site work from Seneca/i,
  );
  for (const county of siteConfig.operatingCounties) {
    assert.ok(
      service.delivery.includes(county),
      `service delivery names ${county} County`,
    );
  }
  assert.ok(
    service.relatedPages?.some(
      (page) => page.href === "/case-studies/aegis-dns-policy-enforcement/",
    ),
    "service links the engineering case page",
  );
  assert.ok(
    service.relatedServices?.includes("private-ai"),
    "implementation remains a distinct related service",
  );
  assert.ok(service.faq.length >= 4);
});

test("the visible FAQ distinguishes AI security from AI implementation", () => {
  const question = faqs.find((item) =>
    item.question.toLowerCase().includes("ai security"),
  );
  if (!question) throw new Error("FAQ must distinguish AI security");
  assert.match(question.answer, /implementation chooses and configures/i);
  assert.match(question.answer, /governs how that work is allowed to operate/i);
  assert.match(question.answer, /separate scoped engagements/i);
});

test("the production AI security Service schema uses county AdministrativeArea and provider identity", () => {
  const service = getService("ai-security");
  if (!service) throw new Error("/services/ai-security/ must resolve");
  const schema = createServiceSchema({
    name: service.title,
    description: service.description,
    path: "/services/ai-security/",
    areaServed: service.serviceAreaSchema ?? [],
    serviceType: service.shortLabel,
  });

  assert.equal(
    schema["@id"],
    `${siteConfig.url}/services/ai-security/#service`,
  );
  assert.equal(schema["@type"], "Service");
  assert.equal(
    schema.provider["@id"],
    `${siteConfig.url}/#professionalservice`,
  );
  // R-500: the provider is a bare @id reference now; the complete
  // ProfessionalService node is emitted once by the layout's graph.
  assert.deepEqual(Object.keys(schema.provider), ["@id"]);
  assert.equal(schema.areaServed.length, 5);
  for (const area of schema.areaServed) {
    assert.equal(area["@type"], "AdministrativeArea");
    assert.match(area.name, /County$/);
    assert.equal(area.containedInPlace.name, "South Carolina");
  }
  assert.deepEqual(
    schema.areaServed.map((area) => area.name),
    [
      "Greenville County",
      "Spartanburg County",
      "Anderson County",
      "Pickens County",
      "Oconee County",
    ],
  );
});

test("other service pages keep City areaServed entries", () => {
  const schema = createServiceSchema({
    name: "Example",
    description: "Example service",
    path: "/services/example/",
    areaServed: ["Seneca", "Greenville"],
    serviceType: "Example",
  });
  assert.deepEqual(
    schema.areaServed.map((area) => area["@type"]),
    ["City", "City"],
  );
  assert.equal(schema["@id"], `${siteConfig.url}/services/example/#service`);
});
