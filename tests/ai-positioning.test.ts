import assert from "node:assert/strict";
import { test } from "node:test";
import { faqs, getService } from "../src/lib/site-data";

const providers = ["Claude", "OpenAI", "Grok"];

test("the canonical AI service presents hosted, local, and hybrid options without implying partnership", () => {
  const service = getService("private-ai");
  if (!service) throw new Error("/services/private-ai/ must keep resolving");
  assert.equal(service.slug, "private-ai");
  assert.equal(service.shortLabel, "AI Implementation");
  assert.equal(service.title, "Hosted and Local AI Implementation");

  const copy = [
    service.title,
    service.summary,
    service.description,
    service.audience,
    ...service.outcomes,
    ...service.deliverables,
    ...service.process.flatMap((step) => [step.title, step.description]),
    ...service.technologies,
    ...service.faq.flatMap((item) => [item.question, item.answer]),
  ]
    .join(" ")
    .toLowerCase();

  for (const provider of providers) {
    assert.ok(copy.includes(provider.toLowerCase()), `service copy names ${provider}`);
  }
  for (const option of ["hosted", "local", "hybrid"]) {
    assert.ok(copy.includes(option), `service copy names the ${option} option`);
  }
  assert.match(copy, /complex analysis/);
  assert.match(copy, /sensitive records/);
  assert.match(copy, /approved excerpt/);
  assert.match(copy, /do not imply a partnership/);
  assert.doesNotMatch(copy, /official partner|premier partner|trusted partner/);
  assert.deepEqual(service.relatedPages, [
    { href: "/local-first/", label: "Local-first systems" },
  ]);
});

test("the site FAQ answers the hosted-versus-local question", () => {
  const question = faqs.find((item) =>
    item.question.toLowerCase().includes("hosted ai"),
  );
  if (!question) throw new Error("FAQ must address hosted versus local AI");
  for (const provider of providers) {
    assert.ok(question.answer.includes(provider), `FAQ names ${provider}`);
  }
  assert.match(question.answer, /locally/);
  assert.match(question.answer, /do not imply a partnership/);
});
