import Link from "next/link";
import { IconArrowRight, IconCheck, IconX } from "@tabler/icons-react";
import { JsonLd } from "@/components/content/JsonLd";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";

// R-832: the pricing page. Prices, scope boundaries, and terms are VERBATIM
// from vault "NextGridIT - Pricing and Packages 2026-12" via Content's copy
// (fleet-ops/handoffs/content-revenue-launch-2026-12-19.md §R-832, updated by
// §R-835 to put the Readiness Review first). Do not round, reword prices, or
// add packages here without the Orchestrator changing the pricing note. No
// AggregateRating, no review markup, no testimonials, no urgency.
export const metadata = createMetadata({
  title: "Pricing",
  description:
    "Fixed-price security and IT packages for Upstate SC businesses: HIPAA assessments, M365 and MSP reviews, vulnerability scans, AI guardrails, staff briefings.",
  path: "/pricing/",
});

type PricingPackage = {
  id: string;
  name: string;
  price: string;
  priceValue?: number;
  who: string;
  inScope: string[];
  notInScope: string[];
  turnaround?: string;
  ctaLabel: string;
  ctaPackage: string;
};

const packages: PricingPackage[] = [
  {
    // R-835: the lead offer is card 1.
    id: "cyber-insurance-readiness-review",
    name: "Cyber Insurance Readiness Review",
    price: "$1,500 fixed",
    priceValue: 1500,
    who: "Businesses with a cyber policy and a renewal date — an owner or office manager with a carrier questionnaire they can't answer with confidence.",
    inScope: [
      "Your carrier's application/renewal questionnaire walked line by line",
      "Each control answer verified against real evidence (MFA on email and remote access, EDR coverage, backup restore records, incident response plan, training)",
      "An underwriter-ready evidence pack, prioritized fix list, and 1-hour walkthrough",
      "Scope: one carrier application or renewal questionnaire, one policy, one organization of up to 25 employees at up to 2 locations, one identity platform (Microsoft 365 or Google Workspace). Additional questionnaires, locations, or a second platform are quoted at $125/hour and agreed before that work starts.",
    ],
    notInScope: [
      "Fixes (quoted from $2,000 or $125/h)",
      "Any promise of coverage, approval, or a premium outcome — those decisions belong to the carrier",
      "Annual renewal re-check available at $750",
    ],
    turnaround: "Typically 1-2 weeks, scoped to the renewal date.",
    ctaLabel: "Bring your renewal questionnaire",
    ctaPackage: "Cyber Insurance Readiness Review",
  },
  {
    id: "hipaa-security-risk-assessment",
    name: "HIPAA Security Risk Assessment",
    price: "$3,000 fixed",
    priceValue: 3000,
    who: "Small and mid-sized practices that need a security risk analysis a practice can actually act on.",
    inScope: [
      "One location, up to 15 workstations",
      "Documented risk analysis with a prioritized remediation plan",
    ],
    notInScope: [
      "Additional locations ($750 each)",
      "Larger practices are quoted inside the published $3,000–$7,000 range",
    ],
    turnaround: "Typically 2–3 weeks.",
    ctaLabel: "Start with the assessment",
    ctaPackage: "HIPAA Security Risk Assessment",
  },
  {
    id: "hipaa-assessment-refresh",
    name: "HIPAA Assessment Refresh",
    price: "$1,750 fixed",
    priceValue: 1750,
    who: "Practices with a prior risk analysis (any assessor) within 24 months and its documentation.",
    inScope: [
      "Updated risk analysis against the prior documentation",
      "Prioritized changes since",
    ],
    notInScope: [
      "A first-ever risk analysis (that is the package above)",
      "Remediation work",
    ],
    turnaround: "Typically 1–2 weeks.",
    ctaLabel: "Refresh your analysis",
    ctaPackage: "HIPAA Assessment Refresh",
  },
  {
    id: "microsoft-365-security-review",
    name: "Microsoft 365 Security Review",
    price: "$1,250 fixed",
    priceValue: 1250,
    who: "Organizations that depend on Microsoft 365 and want to know what is risky before spending on hardening.",
    inScope: [
      "Read-only tenant review, up to 50 users",
      "Prioritized fix list",
      "1-hour walkthrough",
    ],
    notInScope: [
      "Any changes to the tenant — the review is read-only",
      "Hardening work afterwards is quoted from $2,000 (published $2,000–$6,000 range)",
    ],
    turnaround: "Typically 1–2 weeks.",
    ctaLabel: "Review your tenant",
    ctaPackage: "Microsoft 365 Security Review",
  },
  {
    id: "msp-vendor-independence-review",
    name: "MSP / Vendor Independence Review",
    price: "$1,500 fixed",
    priceValue: 1500,
    who: "Businesses unsure who actually holds admin access, domains, licenses, backups, and documentation.",
    inScope: [
      "Who holds admin access, domains, licenses, backups and documentation",
      "Contract and exit-clause read",
      "Written transition plan",
    ],
    notInScope: [
      "Executing the transition (quoted inside the published $3,000–$8,000 MSP transition range)",
    ],
    turnaround: "Typically 2 weeks.",
    ctaLabel: "Find out who holds the keys",
    ctaPackage: "MSP / Vendor Independence Review",
  },
  {
    id: "external-vulnerability-assessment",
    name: "External Vulnerability Assessment",
    price: "$2,500 fixed",
    priceValue: 2500,
    who: "Organizations that want to know what an attacker can see from the outside.",
    inScope: [
      "External only, one primary domain, up to 32 public IPs",
      "Prioritized findings by real exploitability",
    ],
    notInScope: [
      "Internal scanning — quoted inside the published $2,500–$6,000 range",
    ],
    turnaround: "Typically 2 weeks.",
    ctaLabel: "See what's exposed",
    ctaPackage: "External Vulnerability Assessment",
  },
  {
    id: "ai-security-agent-guardrails-assessment",
    name: "AI Security & Agent Guardrails Assessment",
    price: "$3,500 fixed",
    priceValue: 3500,
    who: "Organizations running one AI tool or agent deployment (e.g. Copilot, a ChatGPT/Claude workspace, or one agent with system access).",
    inScope: [
      "Data-flow map, permission inventory, control validation",
      "Written policy with tested rollback",
    ],
    notInScope: [
      "Additional AI tools or agents (each is its own scope)",
      "Implementation work",
    ],
    turnaround: "Typically 3–4 weeks.",
    ctaLabel: "Put guardrails on your AI",
    ctaPackage: "AI Security & Agent Guardrails Assessment",
  },
  {
    id: "mcp-server-security-review",
    name: "MCP Server Security Review",
    price: "$2,500 fixed",
    priceValue: 2500,
    who: "Teams that built or deploy an MCP server or agent API and want an independent security review before it touches real systems.",
    inScope: [
      "One MCP server or agent API you built or deploy, up to 10 tools, remote",
      "Access and credentials, tool permissions, input handling, prompt-injection paths, logging",
      "Findings report, walkthrough call, and one retest of the reported findings within 30 days",
    ],
    notInScope: [
      "Third-party AI products your team adopted (Copilot, ChatGPT or Claude workspaces) — that is the AI Security & Agent Guardrails Assessment",
      "Any certification",
      "Written authorization from the owner is required before any testing",
    ],
    turnaround: "Typically 1–2 weeks, plus the retest inside 30 days.",
    ctaLabel: "Review your MCP server",
    ctaPackage: "MCP Server Security Review",
  },
  {
    id: "coding-automation",
    name: "Coding & Automation",
    price: "$750 / $2,500 fixed",
    priceValue: 750,
    who: "Small offices and solo operators with one named, bounded task — an automation, script, integration, or small internal tool — who want a fixed price before committing.",
    inScope: [
      "Automation Starter — one automation, script, or single integration, $750 fixed",
      "Custom Build — a small internal tool, dashboard, or multi-step agent pipeline, up to three integrations, up to four weeks, $2,500 fixed",
      "Acceptance tests agreed in writing before the build; the deliverable is what passes them",
    ],
    notInScope: [
      "Work that needs a development team, a compliance program, or multi-year system ownership",
      "Anything not in the agreed acceptance tests — quoted at $125/hour in 30-minute increments, agreed in writing before it starts",
      "Bugs found during acceptance testing are never a change — they are the work",
    ],
    turnaround: "Starter typically 1–2 weeks; Custom Build up to four weeks.",
    ctaLabel: "Tell us about the task",
    ctaPackage: "Coding & Automation",
  },
  {
    id: "staff-security-briefing",
    name: "Staff Security Briefing",
    price: "$750 per session",
    priceValue: 750,
    who: "Practices and manufacturers where staff have never had security explained to them in plain language.",
    inScope: [
      "60–90 minutes, up to 30 staff, on-site in the five-county area or remote",
      "Takeaway one-pager and attendance record",
    ],
    notInScope: [
      "Certification or compliance attestation — the attendance record is documentation for the organization's own files",
    ],
    turnaround: "Scheduled within 2 weeks of the scoping call.",
    ctaLabel: "Book a briefing",
    ctaPackage: "Staff Security Briefing",
  },
  {
    // A rate, not a fixed price: rendered as a plain paragraph, no Offer
    // JSON-LD (Content's §R-832 JSON-LD instruction allows this; the choice
    // is stated here and in the commit).
    id: "hourly-ad-hoc",
    name: "Hourly / ad hoc",
    price: "$125/hour",
    who: "Work that does not fit a package, scoped and agreed before it starts.",
    inScope: [
      "Remote 1-hour minimum; on-site 2-hour minimum",
    ],
    notInScope: [],
    ctaLabel: "Scope the work",
    ctaPackage: "OTHER",
  },
];

// Round 1 fix 5: which not-in-scope items are provisos or price notes
// ("Good to know") rather than exclusions ("Not included"). Words of
// each item are unchanged; only the label differs. Review checks this
// split.
const GOOD_TO_KNOW: string[] = [
  "Annual renewal re-check available at $750",
  "Written authorization from the owner is required",
  "Bugs found during acceptance testing",
  "Additional locations ($750 each)",
  "Larger practices are quoted",
];

const notIncluded = (pkg: PricingPackage): string[] =>
  pkg.notInScope.filter(
    (item) => !GOOD_TO_KNOW.some((note) => item.startsWith(note)),
  );

const goodToKnow = (pkg: PricingPackage): string[] =>
  pkg.notInScope.filter((item) =>
    GOOD_TO_KNOW.some((note) => item.startsWith(note)),
  );

const terms = [
  {
    label: "Assessment credit",
    body: "When you book a remediation or transition project within 60 days of your assessment, NextGridIT credits the lesser of the assessment fee you paid and half the project fee toward that project. The credit applies to one project, is not transferable, and cannot be combined with the MSP partner rate or any other discount.",
  },
  {
    label: "Payment",
    body: "Every package is 50% to schedule and 50% at delivery, net 15. The Staff Security Briefing is payable at booking.",
  },
  {
    label: "Travel",
    body: "Included within Greenville, Spartanburg, Anderson, Pickens and Oconee counties.",
  },
  {
    label: "MSP partner rate",
    body: "MSPs that resell an assessment to their own client pay 20% below list. The partner rate applies to assessments only, not remediation or transition projects. It cannot be combined with the assessment credit. The Staff Security Briefing is not offered at the partner rate. NextGridIT delivers under the arrangement agreed in writing.",
  },
  {
    label: "Scoping call",
    body: "Free, 30 minutes — a fit check and a straight answer about whether the work is worth the money.",
  },
  {
    label: "Out of scope on every proposal",
    body: "Not a certification, no guarantee of an audit outcome, no managed monitoring unless separately contracted.",
  },
];

// Batch 1 §3: the cards grouped by need; the lead card stays first.
const PRICING_GROUPS: Array<{ label: string; ids: string[] }> = [
  { label: "Compliance and risk", ids: ["hipaa-security-risk-assessment", "hipaa-assessment-refresh", "external-vulnerability-assessment"] },
  { label: "Microsoft 365 and vendors", ids: ["microsoft-365-security-review", "msp-vendor-independence-review"] },
  { label: "AI", ids: ["ai-security-agent-guardrails-assessment", "mcp-server-security-review"] },
  { label: "Builds and briefings", ids: ["coding-automation", "staff-security-briefing"] },
  { label: "Everything else", ids: ["hourly-ad-hoc"] },
];

export default function PricingPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Pricing", path: "/pricing/" },
  ]);
  // One Offer per fixed-price card; name and price match the card exactly.
  // The hourly/ad-hoc card is a rate and ships as a plain paragraph, so it
  // carries no Offer. No AggregateRating, no review markup.
  const offerSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "NextGridIT fixed-price packages",
    itemListElement: [
      packages[0],
      ...PRICING_GROUPS.flatMap((group) =>
        group.ids
          .map((id) => packages.find((pkg) => pkg.id === id))
          .filter((pkg): pkg is PricingPackage => Boolean(pkg)),
      ),
    ]
      .filter((pkg) => pkg.priceValue !== undefined)
      .map((pkg, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Offer",
          name: pkg.name,
          price: pkg.priceValue,
          priceCurrency: "USD",
          url: `${siteConfig.url}/pricing/#${pkg.id}`,
          availability: "https://schema.org/InStock",
        },
      })),
  };

  return (
    <>
      <JsonLd id="pricing-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="pricing-offer-schema" data={offerSchema} />
      {/* Round 1 fixes 1+2: the start-here line without the customer
          behaviour claim (Content's claim-audit replacement), and the
          shared dark opening band — H1, intro words and breadcrumbs
          unchanged. The right half carries three fact rows from the
          page's own Terms; the full Terms stay below. */}
      <OpeningBand
        eyebrow="Fixed prices"
        title="Pricing"
        headline="Every package is a fixed fee with a written scope."
        body="Every package below is a fixed fee with a written scope — you know the number before the work starts. If a package is not the right fit, the free scoping call says so. Up to the full assessment fee is credited toward a follow-on project booked within 60 days, capped at half the project fee."
        buttonLabel="Book the free scoping call"
        buttonHref="/contact/#brief"
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Pricing</span>
          </nav>
        }
        drawing={
          <div className="style-band-facts pricing-band-facts">
            <p className="style-band-facts-label">At a glance</p>
            <dl className="style-fact-rows">
              <div className="style-fact-row">
                <dt>Scoping call</dt>
                <dd>Free, 30 minutes</dd>
              </div>
              <div className="style-fact-row">
                <dt>Payment, most packages</dt>
                <dd>50% to schedule, 50% at delivery, net 15</dd>
              </div>
              <div className="style-fact-row">
                <dt>Travel</dt>
                <dd>Included in Greenville, Spartanburg, Anderson, Pickens and Oconee counties</dd>
              </div>
            </dl>
          </div>
        }
      />
      <div className="page-shell container">
      {/* Round 1 fix 1: Content's claim-audit replacement, exactly. */}
      <p className="pricing-start-here">
        Not sure where to start? If your cyber policy is coming up for
        renewal, start with the Readiness Review.
      </p>
      <div className="pricing-grid">
        {[packages[0]].map((pkg) => (
          <article className="pricing-card pricing-card-lead" key={pkg.id} id={pkg.id}>
            <p className="pricing-start-tag">Start here</p>
            <h2>{pkg.name}</h2>
            <p className="pricing-price">{pkg.price}</p>
            <p className="pricing-who">{pkg.who}</p>
            <ul className="check-list">
              {pkg.inScope.slice(0, 3).map((item) => (
                <li key={item}>
                  <IconCheck size={18} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {/* The most important limit stays visible on the card. */}
            <ul className="pricing-exclusions">
              {pkg.notInScope
                .filter((item) => item.includes("Any promise"))
                .map((item) => (
                  <li key={item}>
                    <IconX size={16} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
            </ul>
            {pkg.turnaround && <p className="pricing-turnaround">{pkg.turnaround}</p>}
            <Link
              href={`/contact/?package=${encodeURIComponent(pkg.ctaPackage)}#brief`}
              className="button-primary pricing-cta"
            >
              {pkg.ctaLabel}
              <IconArrowRight size={18} aria-hidden="true" />
            </Link>
            {/* Scope and limits: closed details, still in the HTML, opens
                without JavaScript. Round 1 fix 5: two small labels —
                "Not included" for exclusions, "Good to know" for the
                rest. */}
            <details className="pricing-scope-limits">
              <summary>Scope and limits</summary>
              {pkg.inScope.slice(3).length > 0 && (
                <>
                  <p className="pricing-scope-label">Good to know</p>
                  <ul className="check-list">
                    {pkg.inScope.slice(3).map((item) => (
                      <li key={item}>
                        <IconCheck size={18} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {notIncluded(pkg).length > 0 && (
                <>
                  <p className="pricing-scope-label">Not included</p>
                  <ul className="pricing-exclusions">
                    {notIncluded(pkg).map((item) => (
                      <li key={item}>
                        <IconX size={16} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {goodToKnow(pkg).length > 0 && (
                <>
                  <p className="pricing-scope-label">Good to know</p>
                  <ul className="pricing-exclusions pricing-good-to-know">
                    {goodToKnow(pkg).map((item) => (
                      <li key={item}>
                        <IconX size={16} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </details>
          </article>
        ))}
      </div>
      {PRICING_GROUPS.map((group) => (
        <section className="pricing-group" key={group.label} aria-labelledby={`pricing-${group.label.replace(/[^a-z]/gi, "")}`}>
          <h2 id={`pricing-${group.label.replace(/[^a-z]/gi, "")}`} className="pricing-group-label">
            {group.label}
          </h2>
          <div className="pricing-grid">
            {group.ids.map((id) => {
              const pkg = packages.find((entry) => entry.id === id);
              if (!pkg) return null;
              return (
                <article className="pricing-card" key={pkg.id} id={pkg.id}>
                  <h3>{pkg.name}</h3>
                  <p className="pricing-price">{pkg.price}</p>
                  <p className="pricing-who">{pkg.who}</p>
                  {pkg.inScope.length > 0 && (
                    <ul className="check-list">
                      {pkg.inScope.slice(0, 3).map((item) => (
                        <li key={item}>
                          <IconCheck size={18} aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {pkg.turnaround && <p className="pricing-turnaround">{pkg.turnaround}</p>}
                  <Link
                    href={`/contact/?package=${encodeURIComponent(pkg.ctaPackage)}#brief`}
                    className="button-primary pricing-cta"
                  >
                    {pkg.ctaLabel}
                    <IconArrowRight size={18} aria-hidden="true" />
                  </Link>
                  {(pkg.inScope.length > 3 || pkg.notInScope.length > 0) && (
                    <details className="pricing-scope-limits">
                      <summary>Scope and limits</summary>
                      {pkg.inScope.length > 3 && (
                        <>
                          <p className="pricing-scope-label">Good to know</p>
                          <ul className="check-list">
                            {pkg.inScope.slice(3).map((item) => (
                              <li key={item}>
                                <IconCheck size={18} aria-hidden="true" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                      {notIncluded(pkg).length > 0 && (
                        <>
                          <p className="pricing-scope-label">Not included</p>
                          <ul className="pricing-exclusions">
                            {notIncluded(pkg).map((item) => (
                              <li key={item}>
                                <IconX size={16} aria-hidden="true" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                      {goodToKnow(pkg).length > 0 && (
                        <>
                          <p className="pricing-scope-label">Good to know</p>
                          <ul className="pricing-exclusions pricing-good-to-know">
                            {goodToKnow(pkg).map((item) => (
                              <li key={item}>
                                <IconX size={16} aria-hidden="true" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </details>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}
      <section className="pricing-terms" aria-labelledby="pricing-terms-title">
        <h2 id="pricing-terms-title">Terms</h2>
        <dl>
          {terms.map((term) => (
            <div key={term.label}>
              <dt>{term.label}</dt>
              <dd>{term.body}</dd>
            </div>
          ))}
        </dl>
        <p className="theme-copy">
          Rather talk it through first?{" "}
          <Link className="text-link" href="/contact/#brief">
            Book the free scoping call
          </Link>
          .
        </p>
      </section>
      <ProjectCTA
        title="Know which package fits?"
        description="Bring the questionnaire, the tenant, or the problem — the scoping call confirms the fit and the fixed number before anything starts."
      />
      </div>
    </>
  );
}
