import type { ReactNode } from "react";
import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { services, type Service } from "@/lib/site-data";

// The hub is generated from site-data.services, never from a hand-counted list.
// Named groups only decide presentation order; anything not named here still
// renders in the fallback group, so a future service cannot vanish from /services/.
const definedGroups = [
  {
    // R-835: the lead offer gets the first card on /services/.
    id: "lead-offer",
    label: "Cyber insurance readiness",
    title: "Renewal questionnaire due? Start here.",
    slugs: ["cyber-insurance-readiness"],
  },
  {
    id: "ai",
    label: "AI implementation & security",
    title: "Choose the deployment and the guardrails.",
    slugs: ["private-ai", "ai-security", "ai-red-team-testing"],
  },
  {
    id: "coding",
    label: "Coding & automation",
    title: "Make one task stop being manual.",
    slugs: ["coding-automation"],
  },
  {
    id: "networks",
    label: "Networks & cloud",
    title: "Make the everyday work better.",
    slugs: ["network-wifi", "microsoft-365", "camera-systems"],
  },
  {
    id: "security",
    label: "Security",
    title: "Understand the risk. Make a practical plan.",
    slugs: [
      "cybersecurity-services",
      "hipaa-security-assessment",
      "vulnerability-assessment",
      "infrastructure-hardening",
      "security-audits-pentesting",
      "nist-800-171-readiness",
      "vciso-security-leadership",
      "ransomware-response-recovery",
    ],
  },
  {
    id: "ownership",
    label: "Ownership",
    title: "Get your environment back under your control.",
    slugs: [
      "msp-transition",
      "vendor-lockout-recovery",
      "managed-it-co-managed-it",
      "it-consulting",
    ],
  },
] as const;

// The hub's price column (site-alignment copy batch 1 §2): exactly what
// /pricing/ or the record publishes today; services with no published
// price carry the house non-numeric sentence.
const HUB_PRICES: Record<string, string> = {
  "cyber-insurance-readiness": "$1,500 fixed",
  "msp-transition": "$3,000–$8,000 (entry: Independence Review $1,500 fixed)",
  "vendor-lockout-recovery": "$2,000–$6,000",
  "hipaa-security-assessment": "$3,000 fixed (refresh $1,750)",
  "vulnerability-assessment": "$2,500–$6,000 (external review $2,500 fixed)",
  "nist-800-171-readiness": "$4,000–$10,000",
  "infrastructure-hardening": "$4,000–$10,000",
  "microsoft-365": "$2,000–$6,000 (security review $1,250 fixed)",
  "network-wifi": "$3,000–$12,000",
  "security-audits-pentesting": "$4,000–$12,000",
  "camera-systems": "$2,500–$10,000 labor (hardware quoted per project)",
  "private-ai": "$3,000–$8,000",
  "ai-security": "Assessment $3,500 fixed; MCP Server Security Review $2,500 fixed",
  "coding-automation": "$750 / $2,500 fixed",
  "staff-security-briefing": "$750 per session",
};
const NO_PRICE = "Scoped with a written plan — price before work starts";

// Existing page wording, used only when site-data grows ahead of this file.
const fallbackGroup = {
  id: "more-services",
  label: "More services",
  title: "Find the service that fits the problem you need solved.",
};

export type ServiceGroup = {
  id: string;
  label: string;
  title: string;
  services: Service[];
};

export function getServiceGroups(): ServiceGroup[] {
  const bySlug = new Map(services.map((service) => [service.slug, service]));
  const named = new Set<string>();
  const groups: ServiceGroup[] = definedGroups.map((group) => {
    const resolved: Service[] = [];
    for (const slug of group.slugs) {
      const service = bySlug.get(slug);
      if (!service) continue;
      named.add(slug);
      resolved.push(service);
    }
    return {
      id: group.id,
      label: group.label,
      title: group.title,
      services: resolved,
    };
  });
  const remaining = services.filter((service) => !named.has(service.slug));
  if (remaining.length) {
    groups.push({ ...fallbackGroup, services: remaining });
  }
  return groups.filter((group) => group.services.length > 0);
}

// Render order == schema order: both read this one list.
export function getOrderedServices(): Service[] {
  return getServiceGroups().flatMap((group) => group.services);
}

// R-720: the hub's breadcrumb rendered outside this shell, flush against the
// viewport edge (x=0) while every other hub's trail sits in the container.
export function ServicesPage2026({ breadcrumbs }: { breadcrumbs?: ReactNode }) {
  return (
    <>
      {/* Round 1 fixes 2+3: the shared dark opening band carries the lead
          offer (H1 and intro words unchanged); the green box is gone, so
          "Renewal questionnaire due" appears once. */}
      <OpeningBand
        eyebrow="Our expertise"
        title="IT services in Seneca and Upstate SC."
        headline="Renewal questionnaire due? Start here."
        body="Deploy AI hosted, locally, or in a hybrid pattern — or recover access, strengthen security, and build more dependable infrastructure. Find the service that fits the problem you need solved."
        buttonLabel="Start with the Readiness Review"
        buttonHref="/services/cyber-insurance-readiness/"
        breadcrumb={breadcrumbs}
        drawing={
          <div className="style-band-offer">
            <p className="style-band-offer-name">
              Cyber Insurance Readiness Review
            </p>
            <p className="style-band-offer-price">$1,500 fixed</p>
            <p className="style-band-offer-body">
              Walks your carrier’s questionnaire line by line and verifies
              every control answer with evidence.
            </p>
          </div>
        }
      />
      <div className="page-shell container">
      {getServiceGroups().map((group) => (
        <section key={group.id} id={group.id} className="service-group">
          {group.id === "lead-offer" ? (
            /* Round 1 fix 3 + c7b0e6f leftover 3: the offer lives in the
               opening band now, so the section carries the plain heading
               only — in the heading column, not the narrow label column. */
            <div className="service-group-heading service-group-heading-plain">
              <h2>{group.label}</h2>
            </div>
          ) : (
            <div className="service-group-heading">
              <p className="eyebrow">{group.label}</p>
              <h2>{group.title}</h2>
            </div>
          )}
          <ul className="service-catalog" role="list">
            {group.services.map((service) => (
              <li key={service.slug} role="listitem">
              <Link
                className="service-card service-card-row"
                // R-592: every hub card deep-links to its scope section. The
                // ai-security card used to point at the bare canonical intro
                // (41290f5), but that page has carried id="scope" since, and the
                // lone fragment-less card was the only inconsistency in the hub.
                href={`/services/${service.slug}/#scope`}
              >
                {/* Batch 1 §2 row shape: short label and price on the
                    left, one line under, link right. */}
                <span className="service-row-top">
                  <h3>{service.shortLabel}</h3>
                  <span className="service-row-price">
                    {HUB_PRICES[service.slug] ?? NO_PRICE}
                  </span>
                </span>
                <p>{service.summary}</p>
                <span className="text-link">
                  {service.slug === "ai-security"
                    ? "Explore the service"
                    : "See what’s included"}
                  <IconArrowRight size={17} aria-hidden="true" />
                </span>
              </Link>
              </li>
            ))}
          </ul>
          {group.id === "ai" ? (
            <p className="theme-copy mt-6 max-w-prose text-sm leading-relaxed">
              Claude, OpenAI, and Grok are named as providers we can work with;
              naming them does not imply a partnership or endorsement.
            </p>
          ) : null}
        </section>
      ))}
      <p className="mt-8 text-sm" style={{ color: "var(--muted)" }}>
        Planning a project in Greenville?{" "}
        <Link href="/service-areas/greenville-sc/" className="text-link">
          See the Greenville service area
        </Link>{" "}
        for local project context and the work that fits Greenville County.
      </p>
      <p className="mt-8 text-sm" style={{ color: "var(--muted)" }}>
        Not sure where your problem fits? Read the{" "}
        <Link href="/faq/" className="text-link">
          frequently asked questions
        </Link>{" "}
        or check{" "}
        <Link href="/project-fit/" className="text-link">
          what kind of work fits
        </Link>
        .
      </p>
      <ProjectCTA
        title="Not sure which service fits?"
        description="Start with your environment and the problem in front of you. We will help identify a useful next step."
      />
      </div>
    </>
  );
}
