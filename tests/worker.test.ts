import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import worker from "../src/worker";
import { looksLikeDomain } from "../src/lib/surface-scan";

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
const env = {
  ASSETS: { fetch: async () => new Response("static asset") },
  CONTACT_FORM_FROM_EMAIL: "contact@example.com",
  CONTACT_FORM_TO_EMAIL: "owner@example.com",
  M365_TENANT_ID: "tenant",
  M365_CLIENT_ID: "client",
  M365_CLIENT_SECRET: "secret",
};
function post(path: string, payload: unknown, headers: Record<string, string> = {}) {
  return new Request(`https://www.nextgridit.com${path}`, {
    method: "POST", headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
}
const inquiry = { email: "visitor@example.com", company: "Example", details: "Please review our network." };

test("contact delivers through Graph with a fixed recipient and visitor reply-to", async () => {
  const calls: string[] = [];
  globalThis.fetch = async (input, init) => {
    calls.push(String(input));
    if (calls.length === 1) return Response.json({ access_token: "token" });
    const body = JSON.parse(String(init?.body));
    assert.equal(body.message.toRecipients[0].emailAddress.address, env.CONTACT_FORM_TO_EMAIL);
    assert.match(body.message.subject, /^\[NGI-\d{8}-[A-Z0-9]{6}\] NextGridIT inquiry from Example$/);
    assert.equal(body.message.replyTo[0].emailAddress.address, inquiry.email);
    assert.match(body.message.body.content, /Please review our network/);
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer token");
    return new Response(null, { status: 202 });
  };
  const response = await worker.fetch(post("/api/contact/", inquiry), env);
  assert.equal(response.status, 202);
  const payload = (await response.json()) as { ok: boolean; reference?: string };
  assert.equal(payload.ok, true);
  assert.match(payload.reference ?? "", /^NGI-\d{8}-[A-Z0-9]{6}$/);
  assert.equal(calls.length, 2);
});

test("contact form creates a Twenty lead when CRM sync is configured", async () => {
  const calls: string[] = [];
  const crmBodies: unknown[] = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    calls.push(url);
    if (url.includes("login.microsoftonline.com")) {
      return Response.json({ access_token: "token" });
    }
    if (url.includes("graph.microsoft.com")) {
      return new Response(null, { status: 202 });
    }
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
  const crmEnv = {
    ...env,
    TWENTY_API_URL: "https://crm.example.com/",
    TWENTY_API_KEY: "crm-key",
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
    crmEnv,
  );
  assert.equal(response.status, 202);
  assert.equal(calls.length, 5);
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
    if (url.includes("login.microsoftonline.com")) {
      return Response.json({ access_token: "token" });
    }
    if (url.includes("graph.microsoft.com")) {
      return new Response(null, { status: 202 });
    }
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
    { ...env, TWENTY_API_URL: "https://crm.example.com/", TWENTY_API_KEY: "crm-key" },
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

test("honeypot submissions do not send mail", async () => {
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


test("production hosts upgrade to https on their own host without losing path or query", async () => {
  for (const source of ["http://www.nextgridit.com/services/?ref=test", "http://nextgridit.com/services/?ref=test"]) {
    const response = await worker.fetch(new Request(source), env);
    assert.equal(response.status, 308);
    assert.equal(response.headers.get("location"), source.replace("http://", "https://"));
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

test("preview assets carry noindex while production assets remain indexable", async () => {
  const productionHosts = ["www.nextgridit.com", "nextgridit.com"];
  for (const host of ["preview.example.workers.dev", "localhost:8787", ...productionHosts]) {
    const response = await worker.fetch(new Request(`https://${host}/about/`), env);
    assert.equal(
      response.headers.get("x-robots-tag"),
      productionHosts.includes(host) ? null : "noindex, nofollow",
      host,
    );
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

test("asset normalization is permanent and missing pages keep their 404", async () => {
  for (const status of [307, 404]) {
    const response = await worker.fetch(new Request("https://www.nextgridit.com/about"), {
      ASSETS: { fetch: async () => new Response(null, { status, headers: status === 307 ? { location: "/about/" } : {} }) },
    });
    assert.equal(response.status, status === 307 ? 308 : 404);
    if (status === 307) assert.equal(response.headers.get("location"), "/about/");
  }
});

test("served pages carry the llms.txt describedby link header", async () => {
  for (const host of ["www.nextgridit.com", "nextgridit.com"]) {
    const response = await worker.fetch(new Request(`https://${host}/about/`), env);
    assert.equal(response.headers.get("link"), '</llms.txt>; rel="describedby"', host);
  }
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

test("the describedby link header appends to, never replaces, existing Link rules", async () => {
  const canonical = '<https://www.nextgridit.com/resources/policy-starter-kit/ai-acceptable-use-policy/>; rel="canonical"';
  const response = await worker.fetch(
    new Request("https://www.nextgridit.com/resources/policy-starter-kit/ai-acceptable-use-policy.pdf"),
    { ASSETS: { fetch: async () => new Response("pdf", { headers: { link: canonical } }) } },
  );
  assert.equal(
    response.headers.get("link"),
    `${canonical}, </llms.txt>; rel="describedby"`,
  );
});

test("llms text surfaces declare their utf-8 charset", async () => {
  const assetsEnv = {
    ...env,
    ASSETS: {
      fetch: async (request: Request) => {
        const path = new URL(request.url).pathname;
        if (path === "/llms.txt" || path === "/llms-full.txt") {
          return new Response("llms", { headers: { "content-type": "text/plain" } });
        }
        if (path === "/llms/about.md" || path === "/contact.md") {
          return new Response("# heading", { headers: { "content-type": "text/markdown" } });
        }
        if (path === "/already-typed.txt") {
          return new Response("typed", { headers: { "content-type": "text/plain; charset=UTF-8" } });
        }
        if (path === "/policies/example.pdf") {
          return new Response("pdf", { headers: { "content-type": "application/pdf" } });
        }
        return new Response("<html>", { headers: { "content-type": "text/html; charset=utf-8" } });
      },
    },
  };
  for (const [path, expected] of [
    ["/llms.txt", "text/plain; charset=utf-8"],
    ["/llms-full.txt", "text/plain; charset=utf-8"],
    ["/llms/about.md", "text/markdown; charset=utf-8"],
    ["/contact.md", "text/markdown; charset=utf-8"],
  ] as const) {
    const response = await worker.fetch(new Request(`https://www.nextgridit.com${path}`), assetsEnv);
    assert.equal(response.headers.get("content-type"), expected, path);
    assert.match(response.headers.get("link") ?? "", /describedby/, path);
  }
});

test("content types that already declare a charset, and non-text assets, pass through unchanged", async () => {
  const canonical = '<https://www.nextgridit.com/policies/example/>; rel="canonical"';
  const assetsEnv = {
    ...env,
    ASSETS: {
      fetch: async (request: Request) => {
        const path = new URL(request.url).pathname;
        if (path === "/already-typed.txt") {
          return new Response("typed", { headers: { "content-type": "text/plain; charset=UTF-8" } });
        }
        if (path === "/policies/example.pdf") {
          return new Response("pdf", { headers: { "content-type": "application/pdf", link: canonical } });
        }
        return new Response("<html>", { headers: { "content-type": "text/html; charset=utf-8" } });
      },
    },
  };
  const typed = await worker.fetch(new Request("https://www.nextgridit.com/already-typed.txt"), assetsEnv);
  assert.equal(typed.headers.get("content-type"), "text/plain; charset=UTF-8");
  const pdf = await worker.fetch(new Request("https://www.nextgridit.com/policies/example.pdf"), assetsEnv);
  assert.equal(pdf.headers.get("content-type"), "application/pdf");
  assert.equal(pdf.headers.get("link"), `${canonical}, </llms.txt>; rel="describedby"`);
  const html = await worker.fetch(new Request("https://www.nextgridit.com/about/"), assetsEnv);
  assert.equal(html.headers.get("content-type"), "text/html; charset=utf-8");
});
