import { looksLikeDomain, type SurfaceScanResult } from "./lib/surface-scan";

type AssetBinding = {
  fetch(input: Request | URL | string, init?: RequestInit): Promise<Response>;
};

type CspManifest = {
  fallback: string;
  routes: Record<string, string>;
};

// R-116: the policy lives in the Worker, not in public/_headers, because
// Cloudflare Pages caps that file at 100 rules and 2,000 characters per line and
// rejects an over-limit file silently. The manifest is generated at build from
// each route's own inline script hashes and fetched once per isolate.
let cspManifest: CspManifest | null | undefined;

async function loadCspManifest(
  env: WorkerEnv,
  origin: string,
): Promise<CspManifest | null> {
  if (cspManifest !== undefined) return cspManifest;
  try {
    const response = await env.ASSETS.fetch(
      new URL("/_csp-manifest.json", origin).toString(),
    );
    cspManifest = response.ok
      ? ((await response.json()) as CspManifest)
      : null;
  } catch {
    cspManifest = null;
  }
  return cspManifest;
}

// The asset layer serves /x/, /x and /x/index.html for the same document; the
// manifest keys pages by their canonical trailing-slash path.
function cspRouteKey(pathname: string): string {
  if (pathname === "" || pathname === "/") return "/";
  if (pathname.endsWith("/index.html")) {
    return pathname.slice(0, -"index.html".length);
  }
  if (pathname.endsWith(".html")) return pathname;
  return pathname.endsWith("/") ? pathname : `${pathname}/`;
}

type WorkerEnv = {
  ASSETS: AssetBinding;
  UMAMI_ORIGIN?: string;
  CONTACT_FORM_FROM_EMAIL?: string;
  CONTACT_FORM_TO_EMAIL?: string;
  M365_CLIENT_ID?: string;
  M365_CLIENT_SECRET?: string;
  M365_TENANT_ID?: string;
  TWENTY_API_URL?: string;
  TWENTY_API_KEY?: string;
};

type ContactSecretKey =
  | "CONTACT_FORM_FROM_EMAIL"
  | "CONTACT_FORM_TO_EMAIL"
  | "M365_CLIENT_ID"
  | "M365_CLIENT_SECRET"
  | "M365_TENANT_ID";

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

function getRequiredEnvValue(env: WorkerEnv, key: ContactSecretKey) {
  const value = env[key];

  if (!value) {
    throw new ContactConfigError(`Missing required environment value: ${key}`);
  }

  return value;
}

async function getGraphAccessToken(env: WorkerEnv) {
  const tenantId = getRequiredEnvValue(env, "M365_TENANT_ID");
  const clientId = getRequiredEnvValue(env, "M365_CLIENT_ID");
  const clientSecret = getRequiredEnvValue(env, "M365_CLIENT_SECRET");

  const tokenResponse = await fetch(
    `https://login.microsoftonline.com/${encodeURIComponent(tenantId)}/oauth2/v2.0/token`,
    {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "client_credentials",
        scope: "https://graph.microsoft.com/.default",
      }),
    },
  );

  if (!tokenResponse.ok) {
    throw new Error(`Microsoft token request failed: ${tokenResponse.status}`);
  }

  const data = (await tokenResponse.json()) as { access_token?: string };

  if (!data.access_token) {
    throw new Error("Microsoft token response did not include an access token.");
  }

  return data.access_token;
}

// Reference IDs correlate the visitor acknowledgment, the notification email,
// and the Twenty opportunity (format from the CRM routing design).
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

function buildContactEmailBody(form: NormalizedContactForm, request: Request, reference: string) {
  const requestUrl = new URL(request.url);
  const submittedAt = new Date().toISOString();
  const ipAddress = request.headers.get("cf-connecting-ip") ?? "Unavailable";
  const userAgent = request.headers.get("user-agent") ?? "Unavailable";

  return [
    "New contact form submission from nextgridit.com",
    "",
    `Reference: ${reference}`,
    `Submitted at (UTC): ${submittedAt}`,
    `Page: ${requestUrl.origin}/contact/`,
    `Name: ${form.name || "Not provided"}`,
    `Company: ${form.company || "Not provided"}`,
    `Reply-to email: ${form.email}`,
    `Phone: ${form.phone || "Not provided"}`,
    `Source: ${form.utmSource || "direct"}`,
    `Medium: ${form.utmMedium || "none"}`,
    `Campaign: ${form.utmCampaign || "none"}`,
    `Landing page: ${form.landingPage || requestUrl.pathname}`,
    `Referrer: ${form.referrer || "none"}`,
    `IP address: ${ipAddress}`,
    `User agent: ${userAgent}`,
    "",
    "Project brief:",
    describeBrief(form),
  ].join("\n");
}

async function sendContactEmail(form: NormalizedContactForm, request: Request, env: WorkerEnv, reference: string) {
  const sender = getRequiredEnvValue(env, "CONTACT_FORM_FROM_EMAIL");
  const recipient = getRequiredEnvValue(env, "CONTACT_FORM_TO_EMAIL");
  const accessToken = await getGraphAccessToken(env);
  const subject = `[${reference}] NextGridIT inquiry from ${form.company || form.name || "Website visitor"}`;
  const body = buildContactEmailBody(form, request, reference);

  const graphResponse = await fetch(
    `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(sender)}/sendMail`,
    {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        message: {
          subject,
          body: {
            contentType: "Text",
            content: body,
          },
          toRecipients: [
            {
              emailAddress: {
                address: recipient,
              },
            },
          ],
          replyTo: [
            {
              emailAddress: {
                address: form.email,
              },
            },
          ],
          internetMessageHeaders: [
            {
              name: "x-nextgridit-source",
              value: "website-contact-form",
            },
          ],
        },
        saveToSentItems: true,
      }),
    },
  );

  if (!graphResponse.ok) {
    throw new Error(`Microsoft Graph sendMail failed: ${graphResponse.status}`);
  }
}

type TwentyRecordResponse = {
  data?: Record<string, { id?: string }>;
};

async function createTwentyRecord(env: WorkerEnv, path: string, body: unknown) {
  const baseUrl = env.TWENTY_API_URL?.trim().replace(/\/+$/, "");
  const apiKey = env.TWENTY_API_KEY?.trim();

  if (!baseUrl || !apiKey) {
    return null;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Twenty ${path} failed: ${response.status}`);
  }

  return (await response.json()) as TwentyRecordResponse;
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

async function createTwentyLead(form: NormalizedContactForm, env: WorkerEnv, reference: string) {
  if (!env.TWENTY_API_URL?.trim() || !env.TWENTY_API_KEY?.trim()) {
    return;
  }

  let companyId: string | undefined;

  if (form.company) {
    const company = await createTwentyRecord(env, "/rest/companies", {
      name: form.company,
    });
    companyId = company?.data?.createCompany?.id;
  }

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

  const person = await createTwentyRecord(env, "/rest/people", personBody);
  const personId = person?.data?.createPerson?.id;

  if (!companyId && !personId) {
    return;
  }

  const opportunityBody: Record<string, unknown> = {
    name: (
      form.company
        ? `${form.company} - Website inquiry`
        : `Website inquiry - ${form.email}`
    ).slice(0, 200),
    stage: "NEW",
    leadSource: "WEBSITE",
    inquiryDetails: `[${reference}]\n${describeBrief(form)}`,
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

  await createTwentyRecord(env, "/rest/opportunities", opportunityBody);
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
    await sendContactEmail(form, request, env, reference);

    // Email delivery is the source of truth for the inquiry. CRM sync failures
    // are logged but never turn a delivered inquiry into a visible error.
    try {
      await createTwentyLead(form, env, reference);
    } catch (error) {
      console.error(`Contact form CRM sync failed for ${reference}.`, error);
    }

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

// R-417: HTML documents are served with `public, max-age=0, must-revalidate`
// but no validator, so every navigation refetches the whole document (GET / was
// 151,225 B with no ETag while hashed chunks and /llms.txt already answered
// 304). Derive a strong ETag from the exported document body — identical bytes
// give an identical tag — set it on the HTML response, and answer a matching
// If-None-Match with 304 and no body. Only text/html is touched: hashed
// /_next/static/** keeps its immutable policy and media, the kit PDFs, the OG
// image and /llms.txt keep whatever validator the asset layer gives them.
async function withHtmlValidator(
  request: Request,
  response: Response,
  probeBody?: () => Promise<ArrayBuffer>,
): Promise<Response> {
  const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
  if (
    response.status !== 200 ||
    !contentType.includes("text/html") ||
    !["GET", "HEAD"].includes(request.method)
  ) {
    return response;
  }

  // A HEAD carries no body to hash; RFC 9110 says it must mirror the GET, so
  // resolve the tag from one probe request rather than hashing empty bytes.
  const body =
    request.method === "HEAD" && probeBody
      ? await probeBody()
      : await response.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", body);
  const etag = `"${Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")}"`;

  const headers = new Headers(response.headers);
  headers.set("ETag", etag);
  // R-427: the edge weakens this tag to W/"…" whenever it compresses the
  // document, so a browser reload sends the weak form back. RFC 9110 compares
  // If-None-Match with the weak function, and `*` matches any existing
  // representation; both are honoured here or a real reload always refetched
  // the whole document.
  const vary = headers.get("Vary");
  if (!vary) {
    headers.set("Vary", "Accept-Encoding");
  } else if (!/accept-encoding/i.test(vary)) {
    headers.set("Vary", `${vary}, Accept-Encoding`);
  }

  const weakTag = (value: string) =>
    value.trim().replace(/^W\//i, "").replace(/^"(.*)"$/, "$1");
  const digestValue = weakTag(etag);
  const ifNoneMatch = request.headers.get("If-None-Match");
  const matchesExisting = (() => {
    if (!ifNoneMatch) return false;
    if (ifNoneMatch.trim() === "*") return true;
    return ifNoneMatch
      .split(",")
      .some((candidate) => weakTag(candidate) === digestValue);
  })();
  if (matchesExisting) {
    headers.delete("Content-Length");
    return new Response(null, { status: 304, headers });
  }

  if (request.method === "HEAD") {
    return new Response(null, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

const worker = {
  async fetch(request: Request, env: WorkerEnv) {
    const url = new URL(request.url);

    // Both public hosts serve content directly: AI-agent browsers and other
    // bots that refuse cross-host redirects still get the apex, while page
    // canonicals, the sitemap, and robots keep www the indexed origin. Keep
    // preview URLs crawlable so search engines can see the noindex header.
    const productionHosts = new Set(["www.nextgridit.com", "nextgridit.com"]);
    // The WAF page lives at /products/aegis-waf/ with every other product page.
    // Every legacy and alternate form redirects there in one hop; the search
    // string (including ?ref=github referral attribution) is preserved. Match
    // pages exactly so screenshots and future Aegis products remain separate.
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
    // Same-host HTTPS upgrade only; no production host redirects to another host.
    if (productionHosts.has(url.hostname) &&
        url.protocol !== "https:" &&
        ["GET", "HEAD"].includes(request.method)) {
      url.protocol = "https:";
      url.port = "";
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

    // Let the asset service handle slash/index.html redirects and true 404s.
    let response = await env.ASSETS.fetch(request);
    // Asset URL normalization is permanent; preserve its validated destination.
    if (response.status === 307 && response.headers.has("Location")) {
      response = new Response(response.body, {
        status: 308,
        headers: response.headers,
      });
    }
    // llmstxt.org v2.1 discovery wiring: served documents are described by
    // /llms.txt. Appended so the asset layer's PDF canonical Link rules stay.
    const described = new Response(response.body, response);
    described.headers.append("Link", '</llms.txt>; rel="describedby"');
    // The asset layer types its text surfaces without a charset parameter, so
    // readers default to a legacy 8-bit encoding and mojibake the em-dashes —
    // and every HTML page is served as bare `text/html`, which is a
    // conformance gap even though <meta charSet> keeps rendering correct.
    // Declare the encoding on all three; other content types pass through.
    const contentType = described.headers.get("content-type");
    if (contentType) {
      const bareType = contentType.split(";")[0].trim().toLowerCase();
      if (
        (bareType === "text/html" ||
          bareType === "text/plain" ||
          bareType === "text/markdown") &&
        !/charset\s*=/i.test(contentType)
      ) {
        described.headers.set("content-type", `${bareType}; charset=utf-8`);
      }
    }
    if (!productionHosts.has(url.hostname)) {
      described.headers.set("X-Robots-Tag", "noindex, nofollow");
    }
    // R-116: per-route CSP on the HTML response. Unknown paths and the 404
    // document get the manifest's fallback, which carries no script or default
    // directive so it cannot break a page it was not computed for.
    if (
      ["GET", "HEAD"].includes(request.method) &&
      contentType &&
      contentType.split(";")[0].trim().toLowerCase() === "text/html"
    ) {
      const manifest = await loadCspManifest(env, url.origin);
      const policy = manifest
        ? manifest.routes[cspRouteKey(url.pathname)] ?? manifest.fallback
        : null;
      if (policy) described.headers.set("Content-Security-Policy", policy);
    }
    // R-135: honour Range ourselves. The asset layer ignores it, so a player
    // had to re-download the whole file to seek and iOS refused to start.
    if (["GET", "HEAD"].includes(request.method) && described.status === 200) {
      described.headers.set("Accept-Ranges", "bytes");
      const rangeHeader = request.headers.get("range");
      if (rangeHeader) {
        // The asset response carries the body as a stream without a readable
        // content-length header, so the size comes from the bytes themselves.
        // The body is read exactly once; every path below replies from this
        // buffer, because a consumed response cannot be returned again.
        const bytes = new Uint8Array(await described.arrayBuffer());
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
        const headers = new Headers(described.headers);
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
      }
    }
    return withHtmlValidator(request, described, () =>
      env.ASSETS.fetch(new Request(url.toString(), { method: "GET" })).then(
        (probe) => probe.arrayBuffer(),
      ),
    );
  },
};

export default worker;
