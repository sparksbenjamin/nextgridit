import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, test } from "node:test";
import worker from "../src/worker";
import { looksLikeDomain } from "../src/lib/surface-scan";

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
const env = {
  ASSETS: { fetch: async () => new Response("static asset") },
  TWENTY_API_URL: "https://crm.example.com/",
  TWENTY_API_KEY: "crm-key",
};
function post(path: string, payload: unknown, headers: Record<string, string> = {}) {
  return new Request(`https://www.nextgridit.com${path}`, {
    method: "POST", headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
}
const inquiry = { email: "visitor@example.com", company: "Example", details: "Please review our network." };

function mockTwenty(options: { failPeople?: number; existingPersonId?: string; failCompanies?: number; failOpportunities?: number } = {}) {
  const calls: { method: string; url: string; body?: Record<string, unknown> }[] = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    assert.ok(url.startsWith("https://crm.example.com/rest/"), `Unexpected destination: ${url}`);
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer crm-key");
    calls.push({ method, url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    if (method === "GET") {
      return Response.json({ data: { people: options.existingPersonId ? [{ id: options.existingPersonId }] : [] } });
    }
    if (url.endsWith("/rest/companies")) {
      if (options.failCompanies) return new Response("private-provider-details", { status: options.failCompanies });
      return Response.json({ data: { createCompany: { id: "company-1" } } });
    }
    if (url.endsWith("/rest/people")) {
      if (options.failPeople) return new Response("private-provider-details", { status: options.failPeople });
      return Response.json({ data: { createPerson: { id: "person-1" } } });
    }
    if (options.failOpportunities) return new Response("private-provider-details", { status: options.failOpportunities });
    return Response.json({ data: { createOpportunity: { id: "opportunity-1" } } });
  };
  return calls;
}

test("the form needs only the CRM and calls nothing else", async () => {
  const calls = mockTwenty();
  const response = await worker.fetch(post("/api/contact/", inquiry), env);
  assert.equal(response.status, 202);
  assert.match(((await response.json()) as { reference: string }).reference, /^NGI-\d{8}-[A-Z0-9]{6}$/);
  assert.deepEqual(calls.map((c) => new URL(c.url).pathname), ["/rest/companies", "/rest/people", "/rest/opportunities"]);
  assert.match(String(calls[2].body?.inquiryDetails), /Contact: .*visitor@example\.com/);
});

test("a returning visitor's second inquiry links to the existing person", async () => {
  const calls = mockTwenty({ failPeople: 400, existingPersonId: "person-existing" });
  const response = await worker.fetch(post("/api/contact", inquiry), env);
  assert.equal(response.status, 202);
  const lookup = calls.find((c) => c.method === "GET");
  assert.equal(new URL(lookup!.url).searchParams.get("filter"), 'emails.primaryEmail[eq]:"visitor@example.com"');
  assert.equal(calls.at(-1)?.body?.pointOfContactId, "person-existing");
});

test("a lead is still captured when company and person links both fail", async () => {
  const calls = mockTwenty({ failCompanies: 500, failPeople: 500 });
  const response = await worker.fetch(post("/api/contact", { ...inquiry, phone: "864-555-0100" }), env);
  assert.equal(response.status, 202);
  const lead = calls.at(-1)!;
  assert.ok(lead.url.endsWith("/rest/opportunities"));
  assert.equal("companyId" in lead.body!, false);
  assert.equal("pointOfContactId" in lead.body!, false);
  assert.match(String(lead.body?.inquiryDetails), /visitor@example\.com \| 864-555-0100/);
});

test("a failed lead write is reported to the visitor, never as success", async () => {
  mockTwenty({ failOpportunities: 500 });
  const response = await worker.fetch(post("/api/contact", inquiry), env);
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /private-provider-details/);
});

test("contact form creates a linked Twenty lead", async () => {
  const calls: string[] = [];
  const crmBodies: unknown[] = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    calls.push(url);
    crmBodies.push(init?.body ? JSON.parse(String(init.body)) : {});
    if (url.endsWith("/rest/companies")) {
      return Response.json({ data: { createCompany: { id: "company-1" } } });
    }
    if (url.endsWith("/rest/people")) {
      return Response.json({ data: { createPerson: { id: "person-1" } } });
    }
    if (url.endsWith("/rest/opportunities")) {
      return Response.json({ data: { createOpportunity: { id: "opportunity-1" } } });
    }
    throw new Error(`Unexpected request: ${url}`);
  };
  const response = await worker.fetch(
    post("/api/contact/", {
      ...inquiry,
      name: "Ben Sparks",
      phone: "864-555-0100",
      utmSource: "google",
      utmMedium: "organic",
      utmCampaign: "spring",
      landingPage: "/contact/",
      referrer: "https://www.google.com/",
    }),
    env,
  );
  assert.equal(response.status, 202);
  assert.equal(calls.length, 3);
  assert.deepEqual(crmBodies[0], { name: "Example" });
  assert.deepEqual((crmBodies[1] as { name: unknown }).name, {
    firstName: "Ben",
    lastName: "Sparks",
  });
  assert.equal(
    (crmBodies[1] as { emails: { primaryEmail: string } }).emails.primaryEmail,
    "visitor@example.com",
  );
  assert.equal((crmBodies[1] as { companyId: string }).companyId, "company-1");
  assert.equal((crmBodies[2] as { stage: string }).stage, "NEW");
  assert.equal((crmBodies[2] as { leadSource: string }).leadSource, "WEBSITE");
  assert.equal((crmBodies[2] as { consentOptIn: boolean }).consentOptIn, false);
  assert.equal("consentAt" in (crmBodies[2] as object), false);
  assert.equal((crmBodies[2] as { companyId: string }).companyId, "company-1");
  assert.equal(
    (crmBodies[2] as { pointOfContactId: string }).pointOfContactId,
    "person-1",
  );
  assert.equal((crmBodies[2] as { utmSource: string }).utmSource, "google");
  assert.match(
    (crmBodies[2] as { inquiryDetails: string }).inquiryDetails,
    /Please review our network/,
  );
});

test("structured brief fields map onto the Twenty opportunity", async () => {
  const crmBodies: unknown[] = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    crmBodies.push(init?.body ? JSON.parse(String(init.body)) : {});
    if (url.endsWith("/rest/companies")) {
      return Response.json({ data: { createCompany: { id: "company-1" } } });
    }
    if (url.endsWith("/rest/people")) {
      return Response.json({ data: { createPerson: { id: "person-1" } } });
    }
    if (url.endsWith("/rest/opportunities")) {
      return Response.json({ data: { createOpportunity: { id: "opportunity-1" } } });
    }
    throw new Error(`Unexpected request: ${url}`);
  };
  const response = await worker.fetch(
    post("/api/contact/", {
      email: "visitor@example.com",
      name: "Dana Smith",
      company: "Example",
      problem: "We need help leaving our MSP and owning our systems again.",
      phone: "864-555-0100",
      timeline: "this-quarter",
      provider: "msp",
      providerName: "Acme Managed",
      environment: "25 staff, hybrid M365, one server closet.",
      location: "Greenville",
      consent: true,
      utmSource: "google",
    }),
    env,
  );
  assert.equal(response.status, 202);
  const payload = (await response.json()) as { reference?: string };
  assert.match(payload.reference ?? "", /^NGI-\d{8}-[A-Z0-9]{6}$/);
  const person = crmBodies[1] as {
    phones?: { primaryPhoneNumber?: string };
  };
  assert.equal(person.phones?.primaryPhoneNumber, "8645550100");
  const opportunity = crmBodies[2] as Record<string, unknown>;
  assert.equal(opportunity.referenceId, payload.reference);
  assert.equal(opportunity.environmentSummary, "25 staff, hybrid M365, one server closet.");
  assert.equal(opportunity.timeline, "DAYS_90");
  assert.equal(opportunity.urgency, "NORMAL");
  assert.equal(opportunity.currentProvider, "An MSP - Acme Managed");
  assert.equal(opportunity.consentOptIn, true);
  assert.match(String(opportunity.consentAt), /^\d{4}-\d{2}-\d{2}T/);
  assert.match(
    String(opportunity.inquiryDetails),
    /^\[NGI-\d{8}-[A-Z0-9]{6}\]/,
  );
  assert.match(String(opportunity.inquiryDetails), /leaving our MSP/);
  assert.match(String(opportunity.inquiryDetails), /25 staff, hybrid M365/);
  assert.match(String(opportunity.inquiryDetails), /Location: Greenville/);
  assert.equal(opportunity.leadSource, "WEBSITE");
  assert.equal(opportunity.stage, "NEW");
});

test("honeypot submissions do not reach the CRM", async () => {
  globalThis.fetch = async () => { throw new Error("No external request expected"); };
  const response = await worker.fetch(post("/api/contact", { ...inquiry, website: "bot" }), env);
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { ok: true });
});

test("unconfigured delivery returns 503 instead of reporting success", async () => {
  assert.equal((await worker.fetch(post("/api/contact", inquiry), { ASSETS: env.ASSETS })).status, 503);
});

test("delivery failures do not leak provider error bodies", async () => {
  globalThis.fetch = async () => new Response("private-provider-details", { status: 401 });
  const response = await worker.fetch(post("/api/contact", inquiry), env);
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /private-provider-details/);
});

for (const path of ["/api/contact", "/api/surface-scan"]) {
  test(`${path} rejects GET and unsupported content types`, async () => {
    assert.equal((await worker.fetch(new Request(`https://www.nextgridit.com${path}`), env)).status, 405);
    assert.equal((await worker.fetch(post(path, {}, { "content-type": "text/plain" }), env)).status, 415);
  });
  test(`${path} rejects cross-origin and oversized requests`, async () => {
    assert.equal((await worker.fetch(post(path, inquiry, { origin: "https://other.example" }), env)).status, 403);
    assert.equal((await worker.fetch(post(path, { data: "x".repeat(17000) }), env)).status, 413);
  });
  test(`${path} handles malformed JSON and invalid input`, async () => {
    const request = new Request(`https://www.nextgridit.com${path}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: "{",
    });
    assert.equal((await worker.fetch(request, env)).status, 400);
    assert.equal((await worker.fetch(post(path, null), env)).status, 400);
    assert.equal((await worker.fetch(post(path, {}), env)).status, 400);
  });
}

for (const [host, expected] of [
  ["example-com.mail.protection.outlook.com.", "Microsoft 365 mail routing"],
  ["aspmx.l.google.com.", "Google Workspace mail routing"],
  ["smtp.google.com.", "Google Workspace mail routing"],
  ["attacker-protection.outlook.com.example.net.", "Other mail provider"],
]) {
  test(`DNS provider classification: ${host}`, async () => {
    globalThis.fetch = async () => Response.json({ Status: 0, Answer: [
      { type: 5, data: "unrelated.google.com." }, { type: 15, data: `10 ${host}` },
    ] });
    const response = await worker.fetch(post("/api/surface-scan", { domain: "example.com" }), env);
    const result = await response.json() as Record<string, unknown>;
    assert.equal(response.status, 200);
    assert.equal(result.environment, expected);
    assert.deepEqual(result.mxRecords, [host.slice(0, -1)]);
    assert.equal("riskScore" in result, false);
  });
}

test("empty and null MX results are distinguished from resolver failures", async () => {
  for (const payload of [{ Status: 3 }, { Status: 0, Answer: [{ type: 15, data: "0 ." }] }]) {
    globalThis.fetch = async () => Response.json(payload);
    const response = await worker.fetch(post("/api/surface-scan", { domain: "example.com" }), env);
    assert.equal((await response.json() as { environment: string }).environment, "No mail exchanger found");
  }
  globalThis.fetch = async () => Response.json({ Status: 2 });
  assert.equal((await worker.fetch(post("/api/surface-scan", { domain: "example.com" }), env)).status, 502);
});

test("domain validation rejects bad labels, IPs, URL syntax, and overlong domains", () => {
  for (const domain of ["example.com", "mx.example.co.uk", "xn--bcher-kva.de"]) assert.equal(looksLikeDomain(domain), true);
  for (const domain of ["-bad.com", "bad-.com", "127.0.0.1", "https://example.com", "foo..com", "a".repeat(64) + ".com", "x.com/", "x".repeat(254)]) {
    assert.equal(looksLikeDomain(domain), false, domain);
  }
});

test("API misses return JSON; page requests are delegated to assets", async () => {
  const response = await worker.fetch(new Request("https://www.nextgridit.com/api/missing"), env);
  assert.equal(response.status, 404);
  assert.match(response.headers.get("content-type") ?? "", /application\/json/);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(await (await worker.fetch(new Request("https://www.nextgridit.com/about"), env)).text(), "static asset");
});


// R-830: the http→https upgrade left the Worker. The zone-level "Always Use
// HTTPS" setting (Ben-gated; flagged to the Orchestrator with R-830) owns
// plain-HTTP requests, so the Worker must not redirect or rewrite them.
test("plain-HTTP page requests pass through to the asset layer unredirected", async () => {
  for (const source of ["http://www.nextgridit.com/services/?ref=test", "http://nextgridit.com/services/?ref=test"]) {
    const response = await worker.fetch(new Request(source), env);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("location"), null);
    assert.equal(await response.text(), "static asset");
  }
});

test("the apex serves content directly instead of redirecting to www", async () => {
  const response = await worker.fetch(new Request("https://nextgridit.com/services/?ref=test"), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("location"), null);
  assert.equal(await response.text(), "static asset");
});

test("bot discovery files serve on the apex in one hop", async () => {
  for (const path of ["/llms.txt", "/llms-full.txt", "/robots.txt", "/sitemap.xml"]) {
    const response = await worker.fetch(new Request(`https://nextgridit.com${path}`), env);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("location"), null, path);
    assert.equal(response.headers.get("x-robots-tag"), null, path);
  }
});

// R-830: the Worker no longer sets X-Robots-Tag. The workers.dev preview
// noindex rule lives in public/_headers as a host-scoped absolute-URL rule,
// and no rule in that file may match a production host.
test("preview noindex is a static _headers rule that never touches production hosts", async () => {
  const headers = readFileSync(path.join(import.meta.dirname, "../public/_headers"), "utf8");
  assert.match(headers, /https:\/\/:version\.:subdomain\.workers\.dev\/\*\n  X-Robots-Tag: noindex, nofollow/);
  for (const line of headers.split("\n")) {
    if (line.startsWith("https://")) {
      assert.match(line, /^https:\/\/:version\.:subdomain\.workers\.dev\/\*$/, `unexpected absolute-URL rule: ${line}`);
    }
  }
  // The Worker itself must not stamp a noindex on anything it still serves.
  for (const host of ["preview.example.workers.dev", "localhost:8787", "www.nextgridit.com", "nextgridit.com"]) {
    const response = await worker.fetch(new Request(`https://${host}/media/products/exploit-detections/walkthrough.mp4`), env);
    assert.equal(response.headers.get("x-robots-tag"), null, host);
  }
});

test("Aegis WAF migration preserves query strings and normalizes product aliases on the same host", async () => {
  for (const host of ["nextgridit.com", "www.nextgridit.com"]) {
    for (const path of ["/aegis", "/aegis/", "/aegis.html", "/aegis/index.html", "/aegis/WAF", "/aegis/WAF/", "/aegis/waf/", "/aegis/WAF/index.html", "/aegis/WAF.html"]) {
      for (const method of ["GET", "HEAD"]) {
        const response = await worker.fetch(new Request(`http://${host}${path}?ref=github`, { method }), env);
        assert.equal(response.status, 308, `${host}${path}`);
        assert.equal(response.headers.get("location"), `https://${host}/products/aegis-waf/?ref=github`, `${host}${path}`);
      }
    }
    const secure = await worker.fetch(new Request(`https://${host}/aegis`), env);
    assert.equal(secure.headers.get("location"), `https://${host}/products/aegis-waf/`, host);
  }
  const preview = await worker.fetch(new Request("http://localhost:8790/aegis/"), env);
  assert.equal(preview.headers.get("location"), "http://localhost:8790/products/aegis-waf/");
  for (const host of ["www.nextgridit.com", "nextgridit.com"]) {
    for (const path of ["/products/aegis-waf/", "/aegis/social.png", "/aegis/overview.webp", "/aegis/another-project/"]) {
      const response = await worker.fetch(new Request(`https://${host}${path}`), env);
      assert.equal(response.status, 200, `${host}${path}`);
      assert.equal(response.headers.get("location"), null, `${host}${path}`);
    }
  }
});

// R-830: the Worker no longer rewrites the asset layer's trailing-slash
// normalization to 308. It passes the native 307 (or 404) through untouched;
// the one-hop destination is unchanged. 307 rather than 308 is the documented
// trade-off of serving pages without the Worker.
test("asset redirects and misses pass through the Worker untouched", async () => {
  for (const status of [307, 404]) {
    const response = await worker.fetch(new Request("https://www.nextgridit.com/media/x.mp4"), {
      ASSETS: { fetch: async () => new Response(null, { status, headers: status === 307 ? { location: "/media/x.mp4" } : {} }) },
    });
    assert.equal(response.status, status);
    if (status === 307) assert.equal(response.headers.get("location"), "/media/x.mp4");
  }
});

// R-830: the describedby Link, the charsets, the per-route CSP and the HTML
// ETag all moved to _headers and build-time markup. The Worker must not add
// any of them to what it still serves.
test("the Worker adds no response headers of its own to asset responses", async () => {
  const response = await worker.fetch(new Request("https://www.nextgridit.com/media/products/exploit-detections/walkthrough.mp4"), {
    ASSETS: { fetch: async () => new Response("asset", { headers: { "content-type": "video/mp4" } }) },
  });
  assert.equal(response.headers.get("link"), null);
  assert.equal(response.headers.get("content-security-policy"), null);
  assert.equal(response.headers.get("etag"), null);
  assert.equal(response.headers.get("content-type"), "video/mp4");
});

test("the analytics script proxies first-party from the configured origin", async () => {
  const calls: string[] = [];
  globalThis.fetch = async (input: RequestInfo | URL) => {
    calls.push(String(input));
    return new Response("/* umami */", { headers: { "content-type": "application/javascript" } });
  };
  const response = await worker.fetch(new Request("https://www.nextgridit.com/analytics.js"), {
    ...env,
    UMAMI_ORIGIN: "http://umami:3000",
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /javascript/);
  assert.equal(await response.text(), "/* umami */");
  assert.deepEqual(calls, ["http://umami:3000/script.js"]);
});

test("analytics beacons relay through /api/send to the configured origin", async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return new Response(null, { status: 200 });
  };
  const beacon = new Request("https://www.nextgridit.com/api/send", {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": "test-agent" },
    body: JSON.stringify({ type: "event", payload: { website: "id", name: "phone_click" } }),
  });
  const response = await worker.fetch(beacon, {
    ...env,
    UMAMI_ORIGIN: "https://analytics.nextgridit.com",
  });
  assert.equal(response.status, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://analytics.nextgridit.com/api/send");
  assert.equal(calls[0].init?.method, "POST");
  assert.equal(new Headers(calls[0].init?.headers).get("user-agent"), "test-agent");
  assert.equal(
    String(calls[0].init?.body),
    JSON.stringify({ type: "event", payload: { website: "id", name: "phone_click" } }),
  );
});

test("analytics paths stay inert when no origin is configured", async () => {
  const script = await worker.fetch(new Request("https://www.nextgridit.com/analytics.js"), env);
  assert.equal(await script.text(), "static asset");
  const beacon = await worker.fetch(
    new Request("https://www.nextgridit.com/api/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    }),
    env,
  );
  assert.equal(beacon.status, 404);
  assert.match(await beacon.text(), /API endpoint not found/);
});

// R-830: the charset and Link behaviour moved to _headers, so this pins the
// exact rules the asset layer will apply, while the Worker keeps its hands off.
test("the static _headers rules type the text surfaces and link every response to llms.txt", async () => {
  const headers = readFileSync(path.join(import.meta.dirname, "../public/_headers"), "utf8");
  for (const [name, needle] of [
    ["describedby Link", 'Link: </llms.txt>; rel="describedby"'],
    ["site-wide CSP", "Content-Security-Policy: frame-ancestors 'none'"],
    ["llms.txt charset", "/llms.txt\n  Content-Type: text/plain; charset=utf-8"],
    ["llms-full.txt charset", "/llms-full.txt\n  Content-Type: text/plain; charset=utf-8"],
    ["robots charset", "/robots.txt\n  Content-Type: text/plain; charset=utf-8"],
    ["markdown charset", "/*.md\n  Content-Type: text/markdown; charset=utf-8"],
    ["HTML charset", "/*/\n  Content-Type: text/html; charset=utf-8"],
  ] as const) {
    assert.ok(headers.includes(needle), `public/_headers is missing the ${name} rule`);
  }
});

// R-135 stays: the media the Worker still fronts must answer ranges.
test("media range requests are answered with 206 from the buffer", async () => {
  const body = new Uint8Array(4096).fill(7);
  const response = await worker.fetch(
    new Request("https://www.nextgridit.com/media/products/exploit-detections/walkthrough.mp4", {
      headers: { Range: "bytes=0-1023" },
    }),
    { ASSETS: { fetch: async () => new Response(body, { headers: { "content-type": "video/mp4" } }) } },
  );
  assert.equal(response.status, 206);
  assert.equal(response.headers.get("content-range"), "bytes 0-1023/4096");
  assert.equal(response.headers.get("accept-ranges"), "bytes");
  assert.equal(new Uint8Array(await response.arrayBuffer()).byteLength, 1024);
});
