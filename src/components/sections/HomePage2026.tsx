import Link from "next/link";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconCheck,
  IconMapPin,
} from "@tabler/icons-react";
import { NetworkGlobe } from "@/components/sections/NetworkGlobe";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { ServiceFinder } from "@/components/sections/ServiceFinder";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { SampleFindingSection } from "@/components/sections/SampleFindingSection";
import { AcknowledgmentWall } from "@/components/sections/AcknowledgmentWall";
import { getAllGuides } from "@/lib/guides";
import { caseStudies } from "@/lib/site-data";

// Copy package: assignments/homepage-ai-security-2026-12-07.md (C-HOME).
// Only the verified-safe column of the trust strip ships; the gated variants
// (C-VERIFY 1-3) land as one-line edits once Ben confirms them.
export const readinessCta = "Request a Security & AI Readiness Review";

// R-804: the 100+ figure was the only trust item with no corroboration on the page a
// visitor could reach from it — /about/ states "assessments of more than 100 medical
// offices" in the Regulated environments row (the same basis R-52/R-79 accepted), and
// /company-facts/ states no count. The item is now a link to that page, so the claim
// and its basis are one tap apart. Nothing else in the strip changes.
const trust = [
  { value: "20+", label: "years of professional IT experience" },
  {
    value: "100+",
    label: "medical offices assessed for HIPAA security",
    href: "/about/",
  },
  { label: "MIT-licensed Aegis WAF and SSH-MCP", href: "/products/" },
  { label: "MSRC advisory credit for CVE-2025-33051", href: "/about/" },
];

const pillars = [
  {
    eyebrow: "Assess",
    title: "Cybersecurity & Penetration Assessments",
    body: (
      <>
        Find what is exposed before someone else does. Scoped vulnerability
        assessments and penetration tests, ranked by real exploitability and
        business impact, with a remediation plan your team can execute. HIPAA
        and NIST 800-171 findings map to the requirements auditors and customers
        ask about.
      </>
    ),
    action: "Explore security assessments",
    href: "/services/cybersecurity-services/",
  },
  {
    eyebrow: "Implement",
    title: "Hosted and Local AI Implementation",
    body: (
      <>
        Start with a workflow, try representative tasks, and choose the
        combination that fits quality, data-handling needs, latency, and
        operating budget. NextGridIT configures Anthropic&rsquo;s Claude, OpenAI
        models, and xAI&rsquo;s Grok alongside models you run locally. A hosted
        model can carry a complex analysis when the organization permits that
        data to be sent, a local model can classify sensitive records close to
        the source, and a hybrid workflow can keep originals on-premises while
        sending only an approved excerpt. Before an agent gets access to real
        systems, review{" "}
        <Link href="/services/ai-security/" className="inline-link">
          AI security and agent guardrails
        </Link>
        .
      </>
    ),
    action: "Explore hosted and local AI",
    href: "/services/private-ai/",
  },
  {
    eyebrow: "Own",
    title: "Compliance & Independent MSP Transitions",
    body: (
      <>
        Prepare for{" "}
        <Link href="/compliance/" className="inline-link">
          HIPAA, NIST 800-171
        </Link>
        , and insurer or customer reviews with evidence that matches how your
        environment actually runs. Moving off an MSP? We audit what the provider
        controls, plan the cutover, and verify their access is removed — so you
        own the systems, credentials, and documentation at the end.
      </>
    ),
    action: "Plan an independent MSP transition",
    href: "/services/msp-transition/",
  },
];

export function HomePage2026() {
  const study = caseStudies[0];
  const guides = getAllGuides().slice(0, 2);
  return (
    <div className="studio-home">
      <section className="connected-hero">
        <div className="site-shell connected-hero-layout">
          <div className="studio-hero-copy">
            <p className="eyebrow">
              Independent cybersecurity &amp; AI implementation — Upstate South
              Carolina
            </p>
            <h1>
              Senior security and IT help{" "}
              <br />
              <span>for Upstate SC businesses.</span>
            </h1>
            {/* R-835: Cyber Insurance Readiness is the lead offer (Ben,
                2026-12-19). The block sits directly under the H1 so the
                offer, its price, and its CTA are above the fold at 390 and
                1366; the hero's previous CTAs are demoted to text links
                below. The package query rides before the hash — the #brief
                door must stay a clean fragment, and the brief form records
                the query through its landingPage attribution. */}
            <div className="hero-lead-offer" data-hero-cta>
              <p className="hero-lead-offer-label">Lead offer</p>
              <p className="hero-lead-offer-line">
                Cyber insurance renewal coming? The Readiness Review walks
                your carrier&rsquo;s questionnaire line by line and verifies
                every answer with evidence — $1,500 fixed.
              </p>
              <Link
                href="/contact/?package=Cyber%20Insurance%20Readiness%20Review#brief"
                className="button-primary"
              >
                Bring your renewal questionnaire
                <IconArrowRight size={18} aria-hidden="true" />
              </Link>
              <p className="hero-lead-offer-note">
                Fixes quoted before work starts. No promised coverage or
                premium outcome — just answers that are true and provable.
              </p>
            </div>
            <p className="studio-hero-description">
              Security assessments, hosted and local AI implementation, and
              audit-ready infrastructure for regulated practices and growing
              businesses across Upstate South Carolina. Direct senior work — no
              retainer, no vendor agenda.
            </p>
            {/* R-506: the two tiles were inert text with no link anywhere inside
                them. Each tile is now one link to the page that substantiates it;
                the label strings are unchanged and the whole tile is the target. */}
            <ul className="hero-ai-choices" aria-label="Hosted and local AI options">
              <li>
                <Link className="hero-ai-choice" href="/services/private-ai/">
                  <span>Hosted</span>
                  <strong>Claude, OpenAI, Grok</strong>
                  <small>
                    Frontier capability when your data policy permits it.
                  </small>
                </Link>
              </li>
              <li>
                <Link className="hero-ai-choice" href="/local-first/">
                  <span>Local &amp; hybrid</span>
                  <strong>Models you run yourself</strong>
                  <small>Sensitive records stay close to the source.</small>
                </Link>
              </li>
            </ul>
            <p className="mt-3 max-w-[560px] text-xs leading-relaxed text-[var(--muted)]">
              Claude, OpenAI, and Grok are named as providers we can work with;
              naming them does not imply a partnership or endorsement.
            </p>
            {/* R-835: both hero actions are demoted to secondary text links —
                the lead offer block above now owns the primary button and
                the [data-hero-cta] hook that drives the mobile sticky bar. */}
            <div className="studio-hero-actions studio-hero-actions--secondary">
              <Link href="/contact/#brief" className="text-link">
                {readinessCta}
                <IconArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link
                href="/services/private-ai/"
                className="text-link"
              >
                Compare hosted and local AI
                <IconArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-4 max-w-[560px] text-sm leading-relaxed text-[var(--muted)]">
              New here?{" "}
              <Link className="text-link" href="/services/">
                Explore all services
              </Link>
              <span aria-hidden="true"> · </span>
              <Link className="text-link" href="/process/">
                How projects work
              </Link>
              <span aria-hidden="true"> · </span>
              <Link className="text-link" href="/guides/">
                All guides
              </Link>
            </p>
            <p className="studio-location">
              <IconMapPin size={15} aria-hidden="true" />
              Based in Seneca. Remote and scoped on-site work across Greenville,
              Spartanburg, Anderson, Pickens and Oconee counties.
            </p>
            <ul className="hero-trust-row" aria-label="Practice highlights">
              {trust.map((item) => (
                <li key={item.label}>
                  {item.href ? (
                    <Link
                      href={item.href}
                      className={item.value ? "trust-stat" : undefined}
                    >
                      {item.value ? (
                        <>
                          <strong>{item.value}</strong> {item.label}
                        </>
                      ) : (
                        item.label
                      )}
                    </Link>
                  ) : (
                    <>
                      <strong>{item.value}</strong> {item.label}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <NetworkGlobe />
        </div>
        <div className="connected-service-strip site-shell">
          <Link href="/services/cybersecurity-services/">
            <span>01</span> Assess &amp; test{" "}
            <IconArrowUpRight size={20} aria-hidden="true" />
          </Link>
          <Link href="/services/private-ai/">
            <span>02</span> AI implementation{" "}
            <IconArrowUpRight size={20} aria-hidden="true" />
          </Link>
          <Link href="/compliance/">
            <span>03</span> Compliance &amp; ownership{" "}
            <IconArrowUpRight size={20} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section
        className="studio-section site-shell home-pillars"
        aria-labelledby="home-pillars-title"
      >
        <div className="studio-section-heading" data-reveal>
          <div>
            <p className="eyebrow">Where to start</p>
            <h2 id="home-pillars-title">
              Security, AI, and independent ownership.
            </h2>
          </div>
          <p>
            Three ways in, each scoped as project work with a defined finish and
            documentation you keep.
          </p>
        </div>
        <p className="theme-copy studio-all-services">
          Serving Seneca, Clemson, Anderson, Easley and Greenville.{" "}
          <Link className="text-link" href="/service-areas/">
            See the service areas
            <IconArrowRight size={18} aria-hidden="true" />
          </Link>
        </p>
        <div className="pillar-grid">
          {pillars.map((pillar) => (
            <article className="pillar-card" key={pillar.title} data-reveal>
              <p className="eyebrow">{pillar.eyebrow}</p>
              <h3>{pillar.title}</h3>
              <p>{pillar.body}</p>
              <Link className="text-link" href={pillar.href}>
                {pillar.action}
                <IconArrowRight size={17} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section
        className="studio-section site-shell home-differentiator"
        data-reveal
      >
        <div className="differentiator-panel">
          <p className="eyebrow">The working model</p>
          <h2>Direct Senior Engineering. Zero Retainer Bloat.</h2>
          <p>
            You work with the person who does the work. No account managers, no
            junior bench, no per-user retainer that bills you whether anything
            improves. Engagements are scoped project work — assessments,
            deployments, transitions, and readiness programs with a defined
            finish and documentation you keep. Where ongoing support makes
            sense, it is planned in blocks, not locked into a contract that is
            hard to leave.
          </p>
        </div>
      </section>

      <div
        className="studio-credentials site-shell"
        role="group"
        aria-label="Professional experience"
      >
        <p>
          Independent advice. <br />
          <strong>Hands-on delivery.</strong>
        </p>
        <Link href="/about/" className="text-link">
          Meet your technical partner
          <IconArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>

      <TestimonialsSection />

      <section className="studio-section site-shell" id="find-your-fit">
        <div className="studio-section-heading" data-reveal>
          <div>
            <p className="eyebrow">Start with what is getting in your way</p>
            <h2>
              What needs to <br />
              work better?
            </h2>
          </div>
          <p>
            Whether you need a stronger network, a clearer view of your
            security, or a fresh start with your IT, there is a practical way
            forward.
          </p>
        </div>
        <ServiceFinder />
        <Link href="/services/" className="text-link studio-all-services">
          Explore all services
          <IconArrowRight size={18} aria-hidden="true" />
        </Link>
      </section>

      <section className="studio-case">
        <div className="site-shell" data-reveal>
          <div className="studio-case-intro">
            <p className="eyebrow">Selected work · IT provider transition</p>
            <span>Sanitized client example</span>
          </div>
          <div className="studio-case-grid">
            <div>
              <h2>
                A fresh start. <br />
                <span className="connected-highlight">
                  With the keys included.
                </span>
              </h2>
              <p>{study.challenge}</p>
              <Link className="text-link" href={`/case-studies/${study.slug}/`}>
                Read the project story
                <IconArrowRight size={19} aria-hidden="true" />
              </Link>
            </div>
            <div
              className="handoff-illustration"
              role="img"
              aria-label="A documented handoff includes access, systems knowledge, and usable records."
            >
              <div className="handoff-topline">
                <span>THE HANDOFF</span>
                <IconArrowUpRight size={20} aria-hidden="true" />
              </div>
              <div className="handoff-mark" aria-hidden="true">
                N<span>↗</span>
              </div>
              <div className="handoff-record">
                <IconCheck size={20} aria-hidden="true" />
                <span>Access & ownership</span>
              </div>
              <div className="handoff-record">
                <IconCheck size={20} aria-hidden="true" />
                <span>Systems & knowledge</span>
              </div>
              <div className="handoff-record">
                <IconCheck size={20} aria-hidden="true" />
                <span>Documentation & next steps</span>
              </div>
              <p>A finish your team can build on.</p>
            </div>
          </div>
          <div className="studio-case-outcomes">
            {study.outcomes.map((outcome, index) => (
              <div key={outcome}>
                <span>0{index + 1}</span>
                <p>{outcome}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <SampleFindingSection />

      <AcknowledgmentWall />

      <section className="studio-section site-shell studio-person" data-reveal>
        <div className="studio-person-intro">
          <p className="eyebrow">Experienced. Independent. Accountable.</p>
          <h2>
            The whole environment. <br />
            One technical partner.
          </h2>
          <p>
            Infrastructure, security, cloud, and operations rarely stay in their
            own lanes. Work with someone who understands how the pieces fit
            together.
          </p>
          <Link href="/about/" className="text-link">
            More about Benjamin
            <IconArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="consultant-card">
          <div className="consultant-card-top">
            <span className="consultant-monogram" aria-hidden="true">
              bs.
            </span>
            <span>
              Independent expertise. <br />
              Local understanding.
            </span>
          </div>
          <h3>Benjamin Sparks</h3>
          <p>IT consultant & senior security analyst</p>
          <p className="consultant-note">
            More than 20 years of professional experience across infrastructure,
            security, and compliance-aware operations.
          </p>
          <div className="consultant-card-links">
            <Link href="/about/">
              Experience & approach
              <IconArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="studio-process-band">
        <div className="site-shell studio-process-layout" data-reveal>
          <div>
            <p className="eyebrow">A clear finish line</p>
            <h2>
              Built properly. <br />
              Handed over completely.
            </h2>
            <Link href="/process/" className="text-link">
              How projects work
              <IconArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <ol className="studio-process-list">
            {[
              [
                "Understand",
                "Start with your environment, the problem, and what a useful result looks like.",
              ],
              [
                "Make a plan",
                "Agree on a clear scope, priorities, and deliverables before work begins.",
              ],
              [
                "Do the work",
                "Implement, test, and document with the handoff built into the project.",
              ],
              [
                "Hand it over",
                "Leave with verified access, usable records, and a clear way forward.",
              ],
            ].map(([title, description], index) => (
              <li key={title}>
                <span>0{index + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="studio-section site-shell">
        <div className="studio-section-heading" data-reveal>
          <div>
            <p className="eyebrow">Practical advice for business owners</p>
            <h2>A clearer view of your IT.</h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link className="text-link" href="/guides/">
              All guides
              <IconArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link className="text-link" href="/resources/">
              Browse resources
              <IconArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="studio-notes-grid">
          {guides.map((guide) => (
            <Link
              className="studio-note"
              href={`/guides/${guide.slug}/`}
              key={guide.slug}
            >
              <div>
                <span>{guide.readingTimeMinutes} min read</span>
                <IconArrowUpRight size={24} aria-hidden="true" />
              </div>
              <h3>{guide.title}</h3>
              <p>{guide.summary}</p>
              <span className="text-link">
                Read the guide
                <IconArrowRight size={17} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <div className="site-shell">
        <section
          className="aegis-home-feature"
          aria-labelledby="aegis-home-title"
        >
          <div>
            <p className="eyebrow">Open source from NextGridIT</p>
            <h2 id="aegis-home-title">Meet Aegis WAF.</h2>
            <p>
              A self-hosted web application firewall and reverse proxy. Manage
              application protection, TLS certificates, and traffic visibility
              on infrastructure you control.
            </p>
            <Link href="/products/aegis-waf/">
              Explore Aegis WAF
              <IconArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/aegis/overview-small.webp"
            width="720"
            height="450"
            alt="Aegis WAF dashboard with example application traffic from an isolated test deployment"
            loading="lazy"
          />
        </section>
        <ProjectCTA
          title="What is getting in your way?"
          description="Tell us about your environment and what needs to work better. Start with a conversation about your project, the fit, and a practical next step."
        />
      </div>
    </div>
  );
}
