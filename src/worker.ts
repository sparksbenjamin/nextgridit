import { looksLikeDomain, type SurfaceScanResult } from "./lib/surface-scan";

type AssetBinding = {
  fetch(input: Request | URL | string, init?: RequestInit): Promise<Response>;
};

// R-830: this Worker no longer fronts HTML. wrangler.toml's run_worker_first
// lists only the paths that need code: /api/*, /analytics.js, /media/* and the
// /aegis legacy tree. Every other request is served straight from the asset
// layer, where out/_headers carries the site-wide headers (HSTS, the
// describedby Link, the frame-ancestors CSP, the text-surface charsets and the
// workers.dev noindex rule) and each exported page carries its own
// Content-Security-Policy as a <meta> baked in at build time. That is what
// keeps a page view off the Worker's 100k/day free-plan request quota.

type WorkerEnv = {
  ASSETS: AssetBinding;
  UMAMI_ORIGIN?: string;
  TWENTY_API_URL?: string;
  TWENTY_API_KEY?: string;
};

type ContactFormPayload = {
  company?: string;
  consent?: boolean;
  details?: string;
  email?: string;
  environment?: string;
  landingPage?: string;
  location?: string;
  name?: string;
  phone?: string;
  problem?: string;
  provider?: string;
  providerName?: string;
  referrer?: string;
  timeline?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmMedium?: string;
  utmSource?: string;
  utmTerm?: string;
  website?: string;
};

type SurfaceScanPayload = {
  domain?: string;
};

type NormalizedContactForm = {
  company: string;
  consent: boolean;
  details: string;
  email: string;
  environment: string;
  landingPage: string;
  location: string;
  name: string;
  phone: string;
  problem: string;
  provider: string;
  providerName: string;
  referrer: string;
  timeline: string;
  utmCampaign: string;
  utmContent: string;
  utmMedium: string;
  utmSource: string;
  utmTerm: string;
  website: string;
};

// Brief select values shared with the contact form; anything else is dropped.
const TIMELINE_OPTIONS = new Set([
  "no-deadline",
  "this-quarter",
  "date-event",
  "urgent",
]);
const PROVIDER_OPTIONS = new Set([
  "in-house",
  "msp",
  "nobody",
  "complicated",
]);
const TIMELINE_LABELS: Record<string, string> = {
  "no-deadline": "No deadline",
  "this-quarter": "This quarter",
  "date-event": "A date or event",
  urgent: "Urgent - something is broken",
};
const PROVIDER_LABELS: Record<string, string> = {
  "in-house": "In-house staff",
  msp: "An MSP",
  nobody: "Nobody in particular",
  complicated: "It's complicated",
};
// Maps brief timeline answers onto the existing Twenty timeline field values.
const TIMELINE_TO_TWENTY: Record<string, string> = {
  "no-deadline": "EXPLORING",
  "this-quarter": "DAYS_90",
  "date-event": "DAYS_30",
  urgent: "IMMEDIATE",
};

type NormalizedSurfaceScan = {
  domain: string;
};

type DnsJsonResponse = {
  Status?: number;
  Answer?: Array<{
    type?: number;
    data?: string;
  }>;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const JSON_HEADERS = {
  "cache-control": "no-store",
  "content-type": "application/json; charset=utf-8",
  "x-content-type-options": "nosniff",
};

class RequestPayloadError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function readJsonPayload(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new RequestPayloadError("Request body is required.", 400);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16384) {
        await reader.cancel();
        throw new RequestPayloadError("Request body is too large.", 413);
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    return JSON.parse(new TextDecoder().decode(bytes));
  } finally {
    reader.releaseLock();
  }
}

class ContactConfigError extends Error {}

class ContactValidationError extends Error {}

class SurfaceScanValidationError extends Error {}

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);

  Object.entries(JSON_HEADERS).forEach(([key, value]) => {
    if (!headers.has(key)) {
      headers.set(key, value);
    }
  });

  return new Response(JSON.stringify(body), {
    ...init,
    headers,
  });
}

function normalizeField(value: unknown, maxLength: number) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().slice(0, maxLength);
}

function parseContactFormPayload(payload: unknown): NormalizedContactForm {
  if (payload === null || typeof payload !== "object") {
    throw new ContactValidationError("Invalid form payload.");
  }

  const candidate = payload as ContactFormPayload;
  const company = normalizeField(candidate.company, 200);
  const consent = candidate.consent === true;
  const email = normalizeField(candidate.email, 320).toLowerCase();
  // `details` is the legacy field name; the structured brief sends `problem`.
  const problem = normalizeField(candidate.problem, 5000) ||
    normalizeField(candidate.details, 5000);
  const details = problem;
  const environment = normalizeField(candidate.environment, 2000);
  const landingPage = normalizeField(candidate.landingPage, 500);
  const location = normalizeField(candidate.location, 120);
  const name = normalizeField(candidate.name, 120);
  const phone = normalizeField(candidate.phone, 40);
  const providerCandidate = normalizeField(candidate.provider, 40);
  const provider = PROVIDER_OPTIONS.has(providerCandidate) ? providerCandidate : "";
  const providerName = normalizeField(candidate.providerName, 120);
  const referrer = normalizeField(candidate.referrer, 500);
  const timelineCandidate = normalizeField(candidate.timeline, 40);
  const timeline = TIMELINE_OPTIONS.has(timelineCandidate) ? timelineCandidate : "";
  const utmCampaign = normalizeField(candidate.utmCampaign, 120);
  const utmContent = normalizeField(candidate.utmContent, 120);
  const utmMedium = normalizeField(candidate.utmMedium, 120);
  const utmSource = normalizeField(candidate.utmSource, 120);
  const utmTerm = normalizeField(candidate.utmTerm, 120);
  const website = normalizeField(candidate.website, 200);

  if (!email || !EMAIL_PATTERN.test(email)) {
    throw new ContactValidationError("Enter a valid email address.");
  }

  if (!problem || problem.length < 10) {
    throw new ContactValidationError("Add a little more project detail before sending.");
  }

  return {
    company,
    consent,
    details,
    email,
    environment,
    landingPage,
    location,
    name,
    phone,
    problem,
    provider,
    providerName,
    referrer,
    timeline,
    utmCampaign,
    utmContent,
    utmMedium,
    utmSource,
    utmTerm,
    website,
  };
}

function parseSurfaceScanPayload(payload: unknown): NormalizedSurfaceScan {
  if (payload === null || typeof payload !== "object") {
    throw new SurfaceScanValidationError("Invalid scan payload.");
  }

  const candidate = payload as SurfaceScanPayload;
  const domain = normalizeField(candidate.domain, 255).toLowerCase();

  if (!domain || !looksLikeDomain(domain)) {
    throw new SurfaceScanValidationError("Enter a valid domain such as example.com.");
  }

  return { domain };
}

// Reference IDs correlate the visitor's on-page confirmation with the Twenty
// opportunity (format from the CRM routing design).
function buildReferenceId(date = new Date()) {
  const random = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `NGI-${yyyy}${mm}${dd}-${random}`;
}

function describeBrief(form: NormalizedContactForm) {
  const lines = [form.problem];

  if (form.timeline) {
    lines.push(`Timeline: ${TIMELINE_LABELS[form.timeline]}`);
  }
  if (form.provider) {
    lines.push(
      `Current provider: ${PROVIDER_LABELS[form.provider]}${form.providerName ? ` - ${form.providerName}` : ""}`,
    );
  }
  if (form.environment) {
    lines.push(`Environment: ${form.environment}`);
  }
  if (form.location) {
    lines.push(`Location: ${form.location}`);
  }

  return lines.join("\n\n");
}

type TwentyRecordResponse = {
  data?: Record<string, { id?: string }>;
};

type TwentyPeopleResponse = {
  data?: { people?: { id?: string }[] };
};

type TwentyConfig = { apiKey: string; baseUrl: string };

function getTwentyConfig(env: WorkerEnv): TwentyConfig {
  const baseUrl = env.TWENTY_API_URL?.trim().replace(/\/+$/, "");
  const apiKey = env.TWENTY_API_KEY?.trim();

  if (!baseUrl || !apiKey) {
    throw new ContactConfigError("TWENTY_API_URL and TWENTY_API_KEY are required.");
  }

  return { apiKey, baseUrl };
}

// The four possible calls add up to less than the form's own 20 s limit, so a
// slow CRM reaches the visitor as an answer rather than a browser timeout.
const LINK_TIMEOUT_MS = 4000;
const LEAD_TIMEOUT_MS = 7000;

async function callTwenty(config: TwentyConfig, path: string, timeoutMs: number, body?: unknown) {
  const response = await fetch(`${config.baseUrl}${path}`, {
    method: body === undefined ? "GET" : "POST",
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      authorization: `Bearer ${config.apiKey}`,
      "content-type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Twenty ${path.split("?")[0]} failed: ${response.status}`);
  }

  return (await response.json()) as unknown;
}

function splitContactName(form: NormalizedContactForm) {
  const fallback = form.email.split("@")[0]?.slice(0, 80) || "Website lead";
  const parts = (form.name || fallback).split(/\s+/).filter(Boolean);
  const firstName = (parts.shift() || fallback).slice(0, 80);
  const lastName = parts.join(" ").slice(0, 80);

  return { firstName, lastName };
}

function normalizeUsPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const national = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;

  return national.length === 10 ? national : "";
}

async function createCompany(form: NormalizedContactForm, config: TwentyConfig, reference: string) {
  if (!form.company) {
    return undefined;
  }

  try {
    const result = (await callTwenty(config, "/rest/companies", LINK_TIMEOUT_MS, {
      name: form.company,
    })) as TwentyRecordResponse;
    return result.data?.createCompany?.id;
  } catch (error) {
    console.error(`Company link failed for ${reference}.`, error);
    return undefined;
  }
}

async function findPersonByEmail(email: string, config: TwentyConfig) {
  const filter = encodeURIComponent(`emails.primaryEmail[eq]:${JSON.stringify(email)}`);
  const result = (await callTwenty(
    config,
    `/rest/people?filter=${filter}&limit=1`,
    LINK_TIMEOUT_MS,
  )) as TwentyPeopleResponse;

  return result.data?.people?.[0]?.id;
}

async function createOrFindPerson(
  form: NormalizedContactForm,
  config: TwentyConfig,
  reference: string,
  companyId?: string,
) {
  const personBody: Record<string, unknown> = {
    name: splitContactName(form),
    emails: { primaryEmail: form.email },
  };
  const phoneNumber = normalizeUsPhone(form.phone);

  if (phoneNumber) {
    personBody.phones = {
      primaryPhoneNumber: phoneNumber,
      primaryPhoneCountryCode: "US",
      primaryPhoneCallingCode: "+1",
    };
  }

  if (companyId) {
    personBody.companyId = companyId;
  }

  try {
    const result = (await callTwenty(config, "/rest/people", LINK_TIMEOUT_MS, personBody)) as TwentyRecordResponse;
    return result.data?.createPerson?.id;
  } catch (createError) {
    // Twenty keeps primary emails unique, so a returning visitor's create is
    // refused. Link the new inquiry to the person already on file.
    try {
      const existingId = await findPersonByEmail(form.email, config);
      if (existingId) {
        return existingId;
      }
    } catch (lookupError) {
      console.error(`Person lookup failed for ${reference}.`, lookupError);
    }

    console.error(`Person link failed for ${reference}.`, createError);
    return undefined;
  }
}

// The opportunity carries the visitor's contact details itself, so the lead can
// be answered even when the company or person link could not be made.
function describeLead(form: NormalizedContactForm, reference: string) {
  const contact = [form.name, form.company, form.email, form.phone].filter(Boolean).join(" | ");

  return `[${reference}]\nContact: ${contact}\n\n${describeBrief(form)}`;
}

async function createTwentyLead(form: NormalizedContactForm, config: TwentyConfig, reference: string) {
  const companyId = await createCompany(form, config, reference);
  const personId = await createOrFindPerson(form, config, reference, companyId);

  const opportunityBody: Record<string, unknown> = {
    name: (
      form.company
        ? `${form.company} - Website inquiry`
        : `Website inquiry - ${form.email}`
    ).slice(0, 200),
    stage: "NEW",
    leadSource: "WEBSITE",
    inquiryDetails: describeLead(form, reference),
    referenceId: reference,
    consentOptIn: form.consent,
  };

  if (form.consent) {
    opportunityBody.consentAt = new Date().toISOString();
  }
  if (form.environment) {
    opportunityBody.environmentSummary = form.environment;
  }
  if (form.timeline) {
    opportunityBody.timeline = TIMELINE_TO_TWENTY[form.timeline];
    opportunityBody.urgency = form.timeline === "urgent" ? "EMERGENCY" : "NORMAL";
  }
  if (form.provider) {
    opportunityBody.currentProvider = PROVIDER_LABELS[form.provider] +
      (form.providerName ? ` - ${form.providerName}` : "");
  }

  if (companyId) opportunityBody.companyId = companyId;
  if (personId) opportunityBody.pointOfContactId = personId;
  if (form.utmSource) opportunityBody.utmSource = form.utmSource;
  if (form.utmMedium) opportunityBody.utmMedium = form.utmMedium;
  if (form.utmCampaign) opportunityBody.utmCampaign = form.utmCampaign;
  if (form.utmTerm) opportunityBody.utmTerm = form.utmTerm;
  if (form.utmContent) opportunityBody.utmContent = form.utmContent;
  if (form.landingPage) opportunityBody.landingPage = form.landingPage;
  if (form.referrer) opportunityBody.referrer = form.referrer;

  // The opportunity is the lead. If this write fails, the visitor is told.
  await callTwenty(config, "/rest/opportunities", LEAD_TIMEOUT_MS, opportunityBody);
}

async function handleContactRequest(request: Request, env: WorkerEnv) {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        Allow: "OPTIONS, POST",
      },
    });
  }

  if (request.method !== "POST") {
    return jsonResponse(
      { error: "Method not allowed." },
      {
        status: 405,
        headers: {
          Allow: "OPTIONS, POST",
        },
      },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.split(";")[0].trim().toLowerCase() !== "application/json") {
    return jsonResponse(
      { error: "Use application/json when submitting the contact form." },
      { status: 415 },
    );
  }

  let form: NormalizedContactForm;

  try {
    const payload = await readJsonPayload(request);
    form = parseContactFormPayload(payload);
  } catch (error) {
    if (error instanceof RequestPayloadError) {
      return jsonResponse({ error: error.message }, { status: error.status });
    }
    if (error instanceof ContactValidationError) {
      return jsonResponse({ error: error.message }, { status: 400 });
    }

    return jsonResponse({ error: "Unable to read the contact form payload." }, { status: 400 });
  }

  // Quietly accept obvious bot submissions so the public endpoint is less useful to abuse.
  if (form.website) {
    return jsonResponse({ ok: true }, { status: 202 });
  }

  const reference = buildReferenceId();

  try {
    await createTwentyLead(form, getTwentyConfig(env), reference);

    return jsonResponse({ ok: true, reference }, { status: 202 });
  } catch (error) {
    if (error instanceof ContactConfigError) {
      return jsonResponse(
        { error: "Direct form delivery is not configured yet." },
        { status: 503 },
      );
    }

    console.error("Contact form delivery failed.", error);

    return jsonResponse(
      { error: "We could not deliver your message right now." },
      { status: 502 },
    );
  }
}

function extractMxHost(value: string) {
  const normalized = value.trim().toLowerCase();

  if (!normalized) {
    return "";
  }

  const parts = normalized.split(/\s+/);
  const host = parts[parts.length - 1] ?? "";

  return host.replace(/\.$/, "");
}

async function lookupMxRecords(domain: string) {
  const dnsUrl = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`;
  const dnsResponse = await fetch(dnsUrl, {
    signal: AbortSignal.timeout(8000),
    headers: {
      accept: "application/dns-json",
    },
  });

  if (!dnsResponse.ok) {
    throw new Error(`DNS lookup failed with status ${dnsResponse.status}.`);
  }

  const payload = (await dnsResponse.json()) as DnsJsonResponse;

  if (payload.Status !== 0 && payload.Status !== 3) {
    throw new Error("DNS resolver could not complete the lookup.");
  }

  return (payload.Answer ?? [])
    .filter((answer) => answer.type === 15)
    .map((answer) => extractMxHost(answer.data ?? ""))
    .filter(Boolean);
}

function buildSurfaceScanResult(domain: string, mxRecords: string[]): SurfaceScanResult {
  let environment = mxRecords.length ? "Other mail provider" : "No mail exchanger found";
  if (mxRecords.some((host) => host.endsWith(".protection.outlook.com"))) {
    environment = "Microsoft 365 mail routing";
  } else if (mxRecords.some((host) => host === "smtp.google.com" || host.endsWith(".google.com") || host.endsWith(".googlemail.com"))) {
    environment = "Google Workspace mail routing";
  }

  return {
    domain,
    environment,
    mxRecords,
    summary: "This lookup checks public MX records only. Mail routing does not establish identity configuration, security controls, or a vulnerability. No security risk score or AI assessment is generated.",
  };
}

async function handleSurfaceScanRequest(request: Request) {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        Allow: "OPTIONS, POST",
      },
    });
  }

  if (request.method !== "POST") {
    return jsonResponse(
      { error: "Method not allowed." },
      {
        status: 405,
        headers: {
          Allow: "OPTIONS, POST",
        },
      },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.split(";")[0].trim().toLowerCase() !== "application/json") {
    return jsonResponse(
      { error: "Use application/json when submitting a surface scan." },
      { status: 415 },
    );
  }

  let scan: NormalizedSurfaceScan;

  try {
    const payload = await readJsonPayload(request);
    scan = parseSurfaceScanPayload(payload);
  } catch (error) {
    if (error instanceof RequestPayloadError) {
      return jsonResponse({ error: error.message }, { status: error.status });
    }
    if (error instanceof SurfaceScanValidationError) {
      return jsonResponse({ error: error.message }, { status: 400 });
    }

    return jsonResponse({ error: "Unable to read the scan payload." }, { status: 400 });
  }

  try {
    const mxRecords = await lookupMxRecords(scan.domain);
    const result = buildSurfaceScanResult(scan.domain, mxRecords);

    return jsonResponse(result, { status: 200 });
  } catch (error) {
    console.error("Surface scan failed.", error);

    return jsonResponse(
      { error: "We could not complete the surface scan right now." },
      { status: 502 },
    );
  }
}

// First-party analytics proxy (Umami): the tracker script is served from
// /analytics.js and its beacons relay through /api/send, both on this site's
// own origin, so nothing on the page contacts a third-party analytics
// endpoint. The origin is parameterized — production points at the public
// Umami host (activation waits on Ben's Cloudflare tunnel), local dev at the
// nexus stack via .dev.vars.
async function proxyUmami(request: Request, env: WorkerEnv, path: string): Promise<Response> {
  const origin = env.UMAMI_ORIGIN?.trim().replace(/\/+$/, "");
  if (!origin) {
    return jsonResponse({ error: "Analytics proxy is not configured." }, { status: 404 });
  }
  const incoming = new URL(request.url);
  const target = new URL(path + incoming.search, origin);
  // Forward only the headers Umami reads (user-agent and language feed its
  // stats); the beacon body is small JSON, so it is read rather than streamed.
  const headers = new Headers();
  for (const key of ["accept", "accept-language", "content-type", "user-agent"]) {
    const value = request.headers.get(key);
    if (value) headers.set(key, value);
  }
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const response = await fetch(target, {
    method: request.method,
    headers,
    body: hasBody ? await request.text() : undefined,
    signal: AbortSignal.timeout(5000),
  });
  return new Response(response.body, response);
}

// R-135: the ASSETS binding returns the whole object for a Range request, so a
// proxied video answered 200 with the full body and no Accept-Ranges — Safari
// and iOS cannot start or seek a progressive MP4 without 206. The Worker now
// resolves the range itself. Every first-party asset we ship is under 2 MB, so
// buffering the body to slice it is cheaper than the failed seeks it replaces.
type ByteRange = { start: number; end: number } | "unsatisfiable" | null;

function parseByteRange(header: string, size: number): ByteRange {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null; // multi-range or malformed: serve the full body
  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) return null;
  if (!rawStart) {
    const suffix = Number(rawEnd);
    if (!Number.isFinite(suffix) || suffix <= 0) return "unsatisfiable";
    return { start: Math.max(size - suffix, 0), end: size - 1 };
  }
  const start = Number(rawStart);
  if (!Number.isFinite(start) || start >= size) return "unsatisfiable";
  const end = rawEnd ? Math.min(Number(rawEnd), size - 1) : size - 1;
  if (end < start) return "unsatisfiable";
  return { start, end };
}

const worker = {
  async fetch(request: Request, env: WorkerEnv) {
    const url = new URL(request.url);

    // Both public hosts serve content directly: AI-agent browsers and other
    // bots that refuse cross-host redirects still get the apex, while page
    // canonicals, the sitemap, and robots keep www the indexed origin.
    const productionHosts = new Set(["www.nextgridit.com", "nextgridit.com"]);
    // The WAF page lives at /products/aegis-waf/ with every other product page.
    // Every legacy and alternate form redirects there in one hop; the search
    // string (including ?ref=github referral attribution) is preserved. Match
    // pages exactly so screenshots and future Aegis products remain separate.
    // R-830: the /aegis tree stays worker-first (wrangler.toml) because these
    // redirects are case-insensitive and the legacy media under /aegis/ needs
    // the Range handling below; a static _redirects file can do neither.
    if (["GET", "HEAD"].includes(request.method) &&
        /^\/aegis(?:\/(?:waf(?:\/index\.html|\.html|\/)?|index\.html)?|\.html)?$/i.test(url.pathname) &&
        url.pathname !== "/products/aegis-waf/") {
      url.pathname = "/products/aegis-waf/";
      // Same-host canonicalization only: the apex redirects to the apex, www to www.
      if (productionHosts.has(url.hostname)) {
        url.protocol = "https:";
        url.port = "";
      }
      return Response.redirect(url.toString(), 308);
    }

    if (env.UMAMI_ORIGIN && url.pathname === "/analytics.js" &&
        ["GET", "HEAD"].includes(request.method)) {
      return proxyUmami(request, env, "/script.js");
    }

    if (url.pathname.startsWith("/api/")) {
      if (env.UMAMI_ORIGIN && url.pathname === "/api/send") {
        return proxyUmami(request, env, "/api/send");
      }
      const origin = request.headers.get("origin");
      if (origin && origin !== url.origin) {
        return jsonResponse({ error: "Cross-origin requests are not allowed." }, { status: 403 });
      }
      if (url.pathname === "/api/surface-scan" || url.pathname === "/api/surface-scan/") {
        return handleSurfaceScanRequest(request);
      }
      if (url.pathname === "/api/contact" || url.pathname === "/api/contact/") {
        return handleContactRequest(request, env);
      }
      return jsonResponse({ error: "API endpoint not found." }, { status: 404 });
    }

    // R-830: the http→https upgrade moved out of the Worker. The zone's
    // "Always Use HTTPS" setting (Ben-gated, flagged to the Orchestrator with
    // R-830) owns plain-HTTP requests now; HSTS already covers returning
    // browsers.

    // Everything left is media the Worker fronts for Range support (R-135:
    // the ASSETS binding returns the whole object for a Range request, so a
    // proxied video answered 200 with the full body and Safari/iOS could not
    // start or seek). The body is read exactly once and every branch replies
    // from that buffer, because a consumed response cannot be returned again.
    const response = await env.ASSETS.fetch(request);
    if (!["GET", "HEAD"].includes(request.method) || response.status !== 200) {
      return response;
    }
    // The asset response's headers are immutable (wrangler/miniflare enforce
    // this), so copy them into a response this Worker owns before touching
    // anything. The body is still read exactly once and every branch replies
    // from that buffer or stream, because a consumed response cannot be
    // returned again.
    const headers = new Headers(response.headers);
    headers.set("Accept-Ranges", "bytes");
    const rangeHeader = request.headers.get("range");
    if (!rangeHeader) {
      if (request.method === "HEAD") {
        return new Response(null, {
          status: response.status,
          statusText: response.statusText,
          headers,
        });
      }
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }
    // The asset response carries the body as a stream without a readable
    // content-length header, so the size comes from the bytes themselves.
    const bytes = new Uint8Array(await response.arrayBuffer());
    let size = bytes.byteLength;
    if (size === 0 && request.method === "HEAD") {
      // A HEAD carries no body to measure. RFC 9110 says a HEAD must mirror
      // the GET, so resolve the length with one probe rather than answer
      // 416 with "bytes */0".
      const probe = await env.ASSETS.fetch(
        new Request(url.toString(), { method: "GET" }),
      );
      size = new Uint8Array(await probe.arrayBuffer()).byteLength;
    }
    if (size === 0) return new Response(null, { status: 200, headers });
    const range = parseByteRange(rangeHeader, size);
    if (range === "unsatisfiable") {
      headers.set("Content-Range", `bytes */${size}`);
      headers.delete("Content-Length");
      return new Response(null, { status: 416, headers });
    }
    if (range) {
      const slice = bytes.subarray(range.start, range.end + 1);
      headers.set("Content-Range", `bytes ${range.start}-${range.end}/${size}`);
      headers.set("Content-Length", String(slice.byteLength));
      return new Response(request.method === "HEAD" ? null : slice, {
        status: 206,
        headers,
      });
    }
    // Multi-range or malformed: serve the whole object from the buffer.
    headers.set("Content-Length", String(size));
    return new Response(request.method === "HEAD" ? null : bytes, {
      status: 200,
      headers,
    });
  },
};

export default worker;
