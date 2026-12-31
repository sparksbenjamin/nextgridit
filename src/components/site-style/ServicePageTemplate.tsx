import type { ReactNode } from "react";
import Link from "next/link";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import {
  ClosingBand,
  FactRows,
  QuestionList,
  SectionHeading,
} from "@/components/site-style/Sections";
import { ServiceDrawing } from "@/components/site-style/ServiceDrawing";
import {
  SERVICE_BODY_COPY,
  type BodyBlock,
} from "@/components/site-style/service-body-copy";
import type { Service } from "@/lib/site-data";

// The shared service-page pattern (site-alignment-copy-batch1.md §4):
// every /services/[slug] page renders through this template. The band
// headline, band price line and button come from the per-service fills
// (Content's table, verbatim); everything else maps existing record fields
// — deliverables, process, pricing, faq — with no rewording. Prices,
// scopes, terms, URLs, titles, H1s and schemas do not change.

export type ServiceFill = {
  headline: string;
  priceLine: string;
  button: string;
  family?: "verification";
};

// Round 1 item 1: a drawing only where checking against a standard is
// the service (the four assessment pages); the others carry a fact panel.
const ASSESSMENT_PAGES = new Set([
  "hipaa-security-assessment",
  "vulnerability-assessment",
  "nist-800-171-readiness",
  "cybersecurity-services",
]);

export const SERVICE_FILLS: Record<string, ServiceFill> = {
  "cyber-insurance-readiness": {
    headline: "Your renewal questionnaire, answered with proof.",
    priceLine: "$1,500 fixed",
    button: "Bring your renewal questionnaire",
  },
  "msp-transition": {
    headline: "Leave your MSP with a plan and your access in hand.",
    priceLine: "$3,000–$8,000; entry review $1,500 fixed.",
    button: "Plan the transition",
  },
  "vendor-lockout-recovery": {
    headline: "Take your systems back from a provider who walked away.",
    priceLine: "$2,000–$6,000.",
    button: "Start the recovery",
  },
  "managed-it-co-managed-it": {
    headline: "The IT help you have, with the depth you're missing.",
    priceLine: "Scoped with a written plan — price before work starts.",
    button: "Scope the arrangement",
  },
  "hipaa-security-assessment": {
    headline: "A risk analysis your practice can actually act on.",
    priceLine: "$3,000 fixed; refresh $1,750.",
    button: "Start with the assessment",
    family: "verification",
  },
  "vulnerability-assessment": {
    headline: "Know what's exposed, and what to fix first.",
    priceLine: "$2,500–$6,000; external review $2,500 fixed.",
    button: "See what's exposed",
    family: "verification",
  },
  "nist-800-171-readiness": {
    headline: "CUI controls, readiness first.",
    priceLine: "$4,000–$10,000.",
    button: "Check your readiness",
    family: "verification",
  },
  "cybersecurity-services": {
    headline: "A clear picture of your security, in plain language.",
    priceLine: "Scoped with a written plan — price before work starts.",
    button: "Start with a scoping call",
    family: "verification",
  },
  "infrastructure-hardening": {
    headline: "Fix what the assessment found, in the right order.",
    priceLine: "$4,000–$10,000.",
    button: "Prioritize the fixes",
  },
  "it-consulting": {
    headline: "Straight answers about your IT, on your side of the table.",
    priceLine: "Scoped with a written plan — price before work starts.",
    button: "Ask the question",
  },
  "microsoft-365": {
    headline: "A Microsoft 365 tenant that is set up right.",
    priceLine: "$2,000–$6,000; security review $1,250 fixed.",
    button: "Review your tenant",
  },
  "network-wifi": {
    headline: "A network that works where your people actually are.",
    priceLine: "$3,000–$12,000.",
    button: "Scope the network",
  },
  "security-audits-pentesting": {
    headline: "Find out what a real attacker would reach.",
    priceLine: "$4,000–$12,000.",
    button: "Scope the test",
  },
  "vciso-security-leadership": {
    headline: "Security leadership without a full-time hire.",
    priceLine: "Scoped with a written plan — price before work starts.",
    button: "Talk to the vCISO",
  },
  "ransomware-response-recovery": {
    headline: "Know the first steps before ransomware hits.",
    priceLine: "Scoped with a written plan — price before work starts.",
    button: "Plan your recovery",
  },
  "camera-systems": {
    headline: "Cameras that watch what matters, and keep the footage.",
    priceLine: "$2,500–$10,000 labor; hardware quoted per project.",
    button: "Scope the system",
  },
  "private-ai": {
    headline: "AI that works for your business, where the data lives.",
    priceLine: "$3,000–$8,000.",
    button: "Scope the deployment",
  },
  "ai-security": {
    headline: "Limits on your AI that don't depend on the prompt.",
    priceLine: "Assessment $3,500 fixed; MCP review $2,500 fixed.",
    button: "Put guardrails on your AI",
  },
  "ai-red-team-testing": {
    headline: "Your AI systems, tested like an attacker would.",
    priceLine: "Scoped with a written plan — price before work starts.",
    button: "Scope the testing",
  },
  "staff-security-briefing": {
    headline: "Security your staff can actually use.",
    priceLine: "$750 per session.",
    button: "Book a briefing",
  },
  "coding-automation": {
    headline: "Make one task stop being manual.",
    priceLine: "$750 / $2,500 fixed.",
    button: "Tell us about the task",
  },
};

export function ServicePageTemplate({
  service,
  breadcrumb,
  children,
}: {
  service: Service;
  breadcrumb: ReactNode;
  children?: ReactNode;
}) {
  const fill = SERVICE_FILLS[service.slug];
  const showsOwnPrice = /\$[\d,]+/.test(service.pricing);
  const isAssessment = service.slug !== undefined && ASSESSMENT_PAGES.has(service.slug);
  // Round 1 item 1: only the four assessment pages carry the drawing; the
  // other sixteen carry a fact panel with only that record's own facts.
  const bandRight = isAssessment ? (
    <ServiceDrawing family="verification" />
  ) : (
    <div className="style-band-facts">
      <p className="style-band-facts-label">At a glance</p>
      <FactRows
        rows={[
          ...(showsOwnPrice
            ? [{ term: "Price", detail: fill.priceLine.replace(/\.$/, "") }]
            : []),
          ...(service.process.length > 0
            ? [
                {
                  term: "Typical time",
                  detail:
                    service.process[0]?.duration && service.process[service.process.length - 1]?.duration
                      ? `${service.process[0].duration} to ${service.process[service.process.length - 1].duration}`
                      : (service.process[0]?.duration ?? ""),
                },
              ]
            : []),
          ...(service.delivery
            ? [
                {
                  term: "Where",
                  // The first sentence of the record's delivery line — it
                  // already ends with its own period.
                  detail: service.delivery.split(/(?<=\.)\s/)[0].trim(),
                },
              ]
            : []),
          ...(service.deliverables.length > 0
            ? [
                {
                  term: "You receive",
                  detail: service.deliverables
                    .slice(0, 3)
                    .map((item) => item.split("—")[0].trim())
                    .join("; ")
                    .replace(/\.$/, "") + ".",
                },
              ]
            : []),
        ].filter((row) => row.detail && row.detail.length > 0)}
      />
    </div>
  );
  return (
    <>
      <OpeningBand
        eyebrow={service.kicker ?? service.shortLabel}
        title={service.title}
        headline={fill.headline}
        body={service.summary}
        priceLine={fill.priceLine.replace(/\.$/, "")}
        buttonLabel={fill.button}
        buttonHref={service.primaryCta?.href ?? "/contact/#brief"}
        limit="Scope, deliverables, and a clear quote are agreed before work begins."
        breadcrumb={breadcrumb}
        drawing={bandRight}
      >
        <p className="style-band-jumps">
          <a href="#scope" className="text-link">
            What you receive
          </a>
          <a href="#investment" className="text-link">
            {showsOwnPrice ? "Typical cost" : "How pricing works"}
          </a>
        </p>
      </OpeningBand>

      <div className="page-shell container">
        <section className="style-section" id="scope" aria-labelledby="what-you-get">
          <div id="what-you-get" />
          <SectionHeading>What you get</SectionHeading>
          <ul className="style-check-list">
            {service.deliverables.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {/* Round 1 order + body-copy handoff: the deliverables list
              first, then Content's split blocks under their own short
              heading — every limit, price, credential and source sentence
              is the record's own, blocks of at most 60 words. */}
          <div className="style-section-sub">
            <h3 className="style-h3">About this work</h3>
            {(SERVICE_BODY_COPY[service.slug] ?? [{ text: service.description }]).map(
              (block: BodyBlock, index: number) => {
                if ("subheading" in block) {
                  return (
                    <h4 className="style-h4" key={`h-${index}`}>
                      {block.subheading}
                    </h4>
                  );
                }
                if ("list" in block) {
                  return (
                    <ul className="style-check-list" key={`l-${index}`}>
                      {block.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  );
                }
                return (
                  <p className="style-body" key={`p-${index}`}>
                    {block.text}
                  </p>
                );
              },
            )}
            {service.deploymentNote && (
              <p className="style-body">
                {service.deploymentNote.text}{" "}
                <Link
                  href={service.deploymentNote.href}
                  className="text-link"
                >
                  {service.deploymentNote.linkLabel}
                </Link>
              </p>
            )}
          </div>
        </section>

        <section className="style-section" aria-labelledby="steps">
          <div id="steps" />
          <SectionHeading sideNote="Durations are typical.">
            Steps
          </SectionHeading>
          <ol className="style-steps">
            {service.process.map((step, index) => (
              <li key={step.title}>
                <div>
                  <span className="style-step-number">{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                  {step.duration && (
                    <span className="style-step-duration">{step.duration}</span>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section
          className="style-section style-panel"
          id="investment"
          aria-labelledby="price-and-limits"
        >
          <div id="price-and-limits" />
          <SectionHeading>
            {showsOwnPrice ? "Price and limits" : "How pricing works"}
          </SectionHeading>
          {/* Round 1 item 4: the record's pricing as short paragraphs,
              one per sentence — the strings do not split into clean fact
              rows across 21 records. */}
          {service.pricing
            .split(/(?<=\.)\s+(?=[A-Z$])/)
            .filter((sentence) => sentence.trim().length > 0)
            .map((sentence) => (
              <p className="style-body" key={sentence.slice(0, 32)}>
                {sentence.trim().replace(/\.$/, "")}.
              </p>
            ))}
          {service.pricingEntry && (
            <p className="style-body">
              <Link className="text-link" href={service.pricingEntry.href}>
                {service.pricingEntry.label}
              </Link>{" "}
              — the fixed entry package, on the pricing page.{" "}
              <Link className="text-link" href="/contact/">
                Talk through your scope
              </Link>
              .
            </p>
          )}
          {/* The record's delivery line, one short paragraph per
              sentence — same rule as the pricing text. */}
          {service.delivery
            .split(/(?<=\.)\s+(?=[A-Z])/)
            .filter((sentence) => sentence.trim().length > 0)
            .map((sentence) => (
              <p className="style-body" key={sentence.slice(0, 32)}>
                {sentence.trim()}
              </p>
            ))}
        </section>

        <section className="style-section" aria-labelledby="questions">
          <div id="questions" />
          <SectionHeading>Questions before you start</SectionHeading>
          <QuestionList items={service.faq} />
        </section>

        {children}
      </div>

      <ClosingBand
        line={`${service.shortLabel} starts with a free scoping call — scope, deliverables and a clear quote, agreed before work begins.`}
        note="Send a project brief and you’ll hear back within one business week. Prefer to talk now? Call (864) 780-0202."
        buttonLabel={fill.button}
        buttonHref={service.primaryCta?.href ?? "/contact/#brief"}
      />
    </>
  );
}

// Fact rows are used where a record's pricing splits cleanly; the insurance
// page (the worked example) overrides with its own exact rows.
export function serviceFactRows(service: Service) {
  void service;
  return [];
}
