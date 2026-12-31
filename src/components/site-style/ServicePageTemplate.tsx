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
  family: keyof typeof import("./ServiceDrawing").FAMILIES;
};

export const SERVICE_FILLS: Record<string, ServiceFill> = {
  "cyber-insurance-readiness": {
    headline: "Your renewal questionnaire, answered with proof.",
    priceLine: "$1,500 fixed",
    button: "Bring your renewal questionnaire",
    family: "verification",
  },
  "msp-transition": {
    headline: "Leave your MSP with a plan and your access in hand.",
    priceLine: "$3,000–$8,000; entry review $1,500 fixed.",
    button: "Plan the transition",
    family: "transition",
  },
  "vendor-lockout-recovery": {
    headline: "Take your systems back from a provider who walked away.",
    priceLine: "$2,000–$6,000.",
    button: "Start the recovery",
    family: "transition",
  },
  "managed-it-co-managed-it": {
    headline: "The IT help you have, with the depth you're missing.",
    priceLine: "Scoped with a written plan — price before work starts.",
    button: "Scope the arrangement",
    family: "transition",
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
    family: "cleanup",
  },
  "it-consulting": {
    headline: "Straight answers about your IT, on your side of the table.",
    priceLine: "Scoped with a written plan — price before work starts.",
    button: "Ask the question",
    family: "transition",
  },
  "microsoft-365": {
    headline: "A Microsoft 365 tenant that is set up right.",
    priceLine: "$2,000–$6,000; security review $1,250 fixed.",
    button: "Review your tenant",
    family: "cleanup",
  },
  "network-wifi": {
    headline: "A network that works where your people actually are.",
    priceLine: "$3,000–$12,000.",
    button: "Scope the network",
    family: "network",
  },
  "security-audits-pentesting": {
    headline: "Find out what a real attacker would reach.",
    priceLine: "$4,000–$12,000.",
    button: "Scope the test",
    family: "verification",
  },
  "vciso-security-leadership": {
    headline: "Security leadership without a full-time hire.",
    priceLine: "Scoped with a written plan — price before work starts.",
    button: "Talk to the vCISO",
    family: "leadership",
  },
  "ransomware-response-recovery": {
    headline: "Know the first steps before ransomware hits.",
    priceLine: "Scoped with a written plan — price before work starts.",
    button: "Plan your recovery",
    family: "response",
  },
  "camera-systems": {
    headline: "Cameras that watch what matters, and keep the footage.",
    priceLine: "$2,500–$10,000 labor; hardware quoted per project.",
    button: "Scope the system",
    family: "network",
  },
  "private-ai": {
    headline: "AI that works for your business, where the data lives.",
    priceLine: "$3,000–$8,000.",
    button: "Scope the deployment",
    family: "ai",
  },
  "ai-security": {
    headline: "Limits on your AI that don't depend on the prompt.",
    priceLine: "Assessment $3,500 fixed; MCP review $2,500 fixed.",
    button: "Put guardrails on your AI",
    family: "ai",
  },
  "ai-red-team-testing": {
    headline: "Your AI systems, tested like an attacker would.",
    priceLine: "Scoped with a written plan — price before work starts.",
    button: "Scope the testing",
    family: "ai",
  },
  "staff-security-briefing": {
    headline: "Security your staff can actually use.",
    priceLine: "$750 per session.",
    button: "Book a briefing",
    family: "briefing",
  },
  "coding-automation": {
    headline: "Make one task stop being manual.",
    priceLine: "$750 / $2,500 fixed.",
    button: "Tell us about the task",
    family: "build",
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
  return (
    <>
      <OpeningBand
        eyebrow={service.kicker ?? service.shortLabel}
        title={service.title}
        headline={fill.headline}
        body={service.summary}
        priceLine={fill.priceLine}
        buttonLabel={fill.button}
        buttonHref={service.primaryCta?.href ?? "/contact/#brief"}
        limit="Scope, deliverables, and a clear quote are agreed before work begins."
        breadcrumb={breadcrumb}
        drawing={<ServiceDrawing family={fill.family} />}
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
          {/* The record's own description — it carries each service's
              limit sentences (R-288) and provider caveats, which must
              stay visible. The insurance page (the worked example) is the
              one exception: its copy ruling replaces the block. */}
          <p className="style-body">{service.description}</p>
          {service.deploymentNote && (
            <p className="style-body">
              {service.deploymentNote.text}{" "}
              <Link
                href={service.deploymentNote.href}
                className="text-link"
              >
                {service.deploymentNote.linkLabel}
              </Link>
              .
            </p>
          )}
          <ul className="style-check-list">
            {service.deliverables.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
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
          <p className="style-body">{service.pricing}</p>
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
          <p className="style-body">{service.delivery}</p>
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
