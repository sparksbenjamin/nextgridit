import Link from "next/link";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconMapPin,
} from "@tabler/icons-react";
import { DefenseRings } from "@/components/sections/DefenseRings";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { SampleFindingSection } from "@/components/sections/SampleFindingSection";
import { AcknowledgmentWall } from "@/components/sections/AcknowledgmentWall";

// Copy lineage: C-HOME (2026-12-07), then R-835 (lead offer), then R-837
// (homepage refocus, Ben 2026-12-19): the page is hero → sample finding card →
// Microsoft acknowledgment → how an engagement works → about Ben with photo →
// final CTA, target ≤ 5,000 px at 1440. The AI provider tiles, the naming
// disclaimer, the pillars, testimonials, the service-finder tabs, the MSP
// story, the guides row and the Aegis feature moved off this page; their
// content keeps its own pages and is linked from here.
// readinessCta is no longer used on the homepage (R-837.1); it stays exported
// because the site nav renders it.
export const readinessCta = "Request a Security & AI Readiness Review";

// R-804: the 100+ figure was the only trust item with no corroboration on the
// page a visitor could reach from it — /about/ states "assessments of more
// than 100 medical offices" in the Regulated environments row (the same basis
// R-52/R-79 accepted), and /company-facts/ states no count. The item is now a
// link to that page, so the claim and its basis are one tap apart. Nothing
// else in the strip changes.
const trust = [
  { value: "20+", label: "years of professional IT experience" },
  {
    value: "100+",
    label: "medical offices assessed for HIPAA security",
    href: "/about/",
  },
  { label: "Open-source Aegis WAF and SSH-MCP", href: "/products/" },
  { label: "MSRC advisory credit for CVE-2025-33051", href: "/about/" },
];

// R-837.3: the engagement teaser condenses the four studio-process steps
// into three, reusing the existing step language (Content R-837 copy §3.4).
const engagementSteps = [
  {
    title: "Scope it",
    body: "Start with your environment, the problem, and what a useful result looks like.",
  },
  {
    title: "Do the work",
    body: "Implement, test, and document with the handoff built into the project.",
  },
  {
    title: "Hand it over",
    body: "Leave with verified access, usable records, and a clear way forward.",
  },
];

export function HomePage2026() {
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
            <p className="studio-hero-description">
              {/* Site-alignment finding 5.1: the service area was said three
                  times (eyebrow, this paragraph, studio-location line). It
                  stays twice — the counties move out of this paragraph. */}
              Security assessments, readiness reviews, and audit-ready
              infrastructure for regulated practices and growing businesses.
              Ben leads every engagement — no retainer, no vendor agenda.
            </p>
            {/* R-835/R-837: the Cyber Insurance Readiness lead offer (Ben,
                2026-12-19). R-837 replaces the hosted/local AI provider tiles
                and the "naming them does not imply..." disclaimer with this
                block — no provider names remain in the hero, so the
                disclaimer has nothing to govern. The AI offering stays
                reachable through the secondary link and its own pages. The
                package query rides before the hash so the #brief door still
                resolves; the brief form records it via landingPage
                attribution. */}
            <div className="hero-lead-offer" data-hero-cta>
              <p className="hero-lead-offer-label">Fixed-price review</p>
              <p className="hero-lead-offer-line">
                Cyber insurance renewal coming? The Readiness Review walks
                your carrier&rsquo;s questionnaire line by line and verifies
                every control answer with evidence — MFA, EDR, tested backups,
                incident response, training.
              </p>
              <p className="hero-lead-offer-note">
                $1,500 fixed. Fixes quoted before work starts. No promised
                coverage or premium outcome — just answers that are true and
                provable.
              </p>
              <div className="hero-lead-offer-actions">
                <Link
                  href="/contact/?package=Cyber%20Insurance%20Readiness%20Review#brief"
                  className="button-primary"
                >
                  Bring your renewal questionnaire
                  <IconArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link href="/services/private-ai/" className="text-link">
                  AI implementation — hosted and local
                  <IconArrowRight size={18} aria-hidden="true" />
                </Link>
              </div>
            </div>
            <p className="mt-4 max-w-[560px] text-sm leading-relaxed text-[var(--muted)]">
              New here?{" "}
              <Link className="text-link" href="/services/">
                Explore all services
              </Link>
              <span aria-hidden="true"> · </span>
              <Link className="text-link" href="/services/ai-security/">
                AI security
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
            <div className="studio-location">
              <p>
                <IconMapPin size={15} aria-hidden="true" />
                Based in Seneca. Remote and scoped on-site work across
                Greenville, Spartanburg, Anderson, Pickens and Oconee
                counties.
              </p>
              {/* Round 2 item 10: the R-441 service-areas link sits under the
                  sentence on its own line, so it never wraps mid-phrase. */}
              <Link className="text-link studio-location-link" href="/service-areas/">
                See the service areas
                <IconArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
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
          <DefenseRings />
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

      {/* R-837.3 section 2: the sample finding card, labeled illustrative.
          The eyebrow is the Content bridge; the card itself is the existing
          SampleFindingSection artifact with its redaction caption. */}
      <SampleFindingSection />

      {/* R-837.3 section 3: the Microsoft acknowledgment, unchanged. */}
      <AcknowledgmentWall />

      {/* Defense-rings release (2026-12-30): "Meet Aegis" band. One slim
          full-width band after the acknowledgment and before the engagement
          section — not in the hero and not above the $1,500 Readiness Review
          offer. The Aegis feature section was taken off this page in R-837;
          this is a band, not that section returning. */}
      <aside className="meet-aegis" aria-labelledby="meet-aegis-title">
        <div className="meet-aegis-inner site-shell">
          {/* A small still pixel drawing: an agent meeting a gate. Static, so
              it is still for reduced motion by construction. */}
<svg
            className="meet-aegis-drawing"
            viewBox="0 0 120 56"
            width="120"
            height="56"
            aria-hidden="true"
            focusable="false"
          >
            {/* Rings release (visual look, item 3): the products-page robot
                and gate shapes at full colour — an agent whose request is
                stopped by the gate, not the prompt. */}
            <rect x="22" y="10" width="4" height="4" fill="#c9df9c"/>
            <rect x="22" y="14" width="4" height="4" fill="#c9df9c"/>
            <rect x="6" y="18" width="4" height="4" fill="#c9df9c"/>
            <rect x="10" y="18" width="4" height="4" fill="#c9df9c"/>
            <rect x="14" y="18" width="4" height="4" fill="#c9df9c"/>
            <rect x="18" y="18" width="4" height="4" fill="#c9df9c"/>
            <rect x="22" y="18" width="4" height="4" fill="#c9df9c"/>
            <rect x="26" y="18" width="4" height="4" fill="#c9df9c"/>
            <rect x="30" y="18" width="4" height="4" fill="#c9df9c"/>
            <rect x="34" y="18" width="4" height="4" fill="#c9df9c"/>
            <rect x="38" y="18" width="4" height="4" fill="#c9df9c"/>
            <rect x="6" y="22" width="4" height="4" fill="#c9df9c"/>
            <rect x="38" y="22" width="4" height="4" fill="#c9df9c"/>
            <rect x="2" y="26" width="4" height="4" fill="#c9df9c"/>
            <rect x="6" y="26" width="4" height="4" fill="#c9df9c"/>
            <rect x="14" y="26" width="4" height="4" fill="#c9df9c"/>
            <rect x="18" y="26" width="4" height="4" fill="#c9df9c"/>
            <rect x="26" y="26" width="4" height="4" fill="#c9df9c"/>
            <rect x="30" y="26" width="4" height="4" fill="#c9df9c"/>
            <rect x="38" y="26" width="4" height="4" fill="#c9df9c"/>
            <rect x="42" y="26" width="4" height="4" fill="#c9df9c"/>
            <rect x="2" y="30" width="4" height="4" fill="#c9df9c"/>
            <rect x="6" y="30" width="4" height="4" fill="#c9df9c"/>
            <rect x="14" y="30" width="4" height="4" fill="#c9df9c"/>
            <rect x="18" y="30" width="4" height="4" fill="#c9df9c"/>
            <rect x="26" y="30" width="4" height="4" fill="#c9df9c"/>
            <rect x="30" y="30" width="4" height="4" fill="#c9df9c"/>
            <rect x="38" y="30" width="4" height="4" fill="#c9df9c"/>
            <rect x="42" y="30" width="4" height="4" fill="#c9df9c"/>
            <rect x="6" y="34" width="4" height="4" fill="#c9df9c"/>
            <rect x="38" y="34" width="4" height="4" fill="#c9df9c"/>
            <rect x="6" y="38" width="4" height="4" fill="#c9df9c"/>
            <rect x="18" y="38" width="4" height="4" fill="#c9df9c"/>
            <rect x="22" y="38" width="4" height="4" fill="#c9df9c"/>
            <rect x="26" y="38" width="4" height="4" fill="#c9df9c"/>
            <rect x="38" y="38" width="4" height="4" fill="#c9df9c"/>
            <rect x="6" y="42" width="4" height="4" fill="#c9df9c"/>
            <rect x="10" y="42" width="4" height="4" fill="#c9df9c"/>
            <rect x="14" y="42" width="4" height="4" fill="#c9df9c"/>
            <rect x="18" y="42" width="4" height="4" fill="#c9df9c"/>
            <rect x="22" y="42" width="4" height="4" fill="#c9df9c"/>
            <rect x="26" y="42" width="4" height="4" fill="#c9df9c"/>
            <rect x="30" y="42" width="4" height="4" fill="#c9df9c"/>
            <rect x="34" y="42" width="4" height="4" fill="#c9df9c"/>
            <rect x="38" y="42" width="4" height="4" fill="#c9df9c"/>
            <rect x="41" y="21" width="3" height="3" fill="#ff926a"/>
            <rect x="44" y="24" width="3" height="3" fill="#ff926a"/>
            <rect x="47" y="27" width="3" height="3" fill="#ff926a"/>
            <rect x="44" y="30" width="3" height="3" fill="#ff926a"/>
            <rect x="41" y="33" width="3" height="3" fill="#ff926a"/>
            <rect x="53" y="33" width="3" height="3" fill="#ff926a"/>
            <rect x="56" y="33" width="3" height="3" fill="#ff926a"/>
            <rect x="59" y="33" width="3" height="3" fill="#ff926a"/>
            <rect x="62" y="33" width="3" height="3" fill="#ff926a"/>
            <rect x="65" y="33" width="3" height="3" fill="#ff926a"/>
            <rect x="74" y="6" width="4" height="4" fill="#f1f6ec"/>
            <rect x="74" y="14" width="4" height="4" fill="#f1f6ec"/>
            <rect x="74" y="22" width="4" height="4" fill="#f1f6ec"/>
            <rect x="74" y="30" width="4" height="4" fill="#f1f6ec"/>
            <rect x="74" y="38" width="4" height="4" fill="#f1f6ec"/>
            <rect x="74" y="46" width="4" height="4" fill="#f1f6ec"/>
            <rect x="82" y="6" width="4" height="4" fill="#f1f6ec"/>
            <rect x="82" y="14" width="4" height="4" fill="#f1f6ec"/>
            <rect x="82" y="22" width="4" height="4" fill="#f1f6ec"/>
            <rect x="82" y="30" width="4" height="4" fill="#f1f6ec"/>
            <rect x="82" y="38" width="4" height="4" fill="#f1f6ec"/>
            <rect x="82" y="46" width="4" height="4" fill="#f1f6ec"/>
            <rect x="66" y="24" width="4" height="4" fill="#ff926a"/>
            <rect x="65" y="32" width="4" height="4" fill="#ff926a"/>
          </svg>
          <div>
            <h2 id="meet-aegis-title">Meet Aegis</h2>
            <p>
              Free, open-source security tools you host yourself. When an AI
              agent is involved, the limits live in the tool, not the prompt.
            </p>
          </div>
          <Link href="/products/" className="meet-aegis-link">
            Explore the Aegis tools
          </Link>
        </div>
      </aside>

      {/* R-837.3 section 4: how an engagement works / pricing teaser.
          R-832's /pricing/ is live in this candidate, so the teaser link
          points at the prices (the R-837 interim Readiness-Review target
          is retired in the same joint-release window). */}
      <section
        className="studio-section site-shell"
        aria-labelledby="home-engagement-title"
      >
        <div className="studio-section-heading" data-reveal>
          <div>
            <p className="eyebrow">Starting is a phone call and a fixed price.</p>
            <h2 id="home-engagement-title">How an engagement works.</h2>
          </div>
          <p>Every package is a fixed fee with a written scope — see the prices.</p>
        </div>
        <ol className="studio-process-list">
          {engagementSteps.map((step, index) => (
            <li key={step.title}>
              <span>0{index + 1}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="studio-engagement-links">
          <Link className="text-link" href="/pricing/">
            See the prices
            <IconArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link className="text-link" href="/services/">
            Not sure where you fit?
            <IconArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link className="text-link" href="/resources/">
            Browse resources
            <IconArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* R-837.3 section 5 + §2: about Ben with the real portrait. The §2
          working-model copy replaces "Direct Senior Engineering. Zero
          Retainer Bloat." and its paragraph; the section eyebrow is the §3
          bridge. */}
      <section className="studio-section site-shell studio-person" data-reveal>
        <div className="studio-person-intro">
          <p className="eyebrow">The person you&rsquo;d be working with.</p>
          <h2>You work with the senior engineer who does the work.</h2>
          <p>
            Ben Sparks leads every engagement and does the senior security and
            engineering work himself. For hands-on installs such as structured
            cabling, he brings in a small crew he trusts and supervises
            directly. Engagements are scoped project work — assessments,
            deployments, transitions, and readiness programs with a defined
            finish and documentation you keep. Where ongoing support makes
            sense, it is planned in blocks, not locked into a contract that is
            hard to leave.
          </p>
          <Link href="/about/" className="text-link">
            More about Benjamin
            <IconArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="consultant-card">
          <div className="consultant-card-top">
            {/* R-837.2: the real portrait replaces the "bs." monogram. The
                image is pre-sized (170x170, the same file /about/ uses) so
                there is no layout shift; the alt text matches /about/
                verbatim so the two surfaces agree. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/benjamin-sparks.png"
              alt="Benjamin Sparks, IT consultant and senior security analyst"
              width="170"
              height="170"
              loading="lazy"
              decoding="async"
              className="consultant-portrait"
            />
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
              Experience &amp; approach
              <IconArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* R-837.3 section 6: the final CTA (existing ProjectCTA, unchanged),
          with the link-outs for the tabs and the MSP story that moved off
          the homepage. */}
      <div className="site-shell">
        <section className="home-final-cta" aria-label="Start the conversation">
          <p className="eyebrow">
            Start with the questionnaire you already have.
          </p>
          <p className="home-msp-linkout">
            Not sure where you fit?{" "}
            <Link className="text-link" href="/services/">
              Explore all services
            </Link>
            <span aria-hidden="true"> · </span>
            Stuck with your current IT provider?{" "}
            <Link className="text-link" href="/services/msp-transition/">
              Read about the independent MSP transition
            </Link>
          </p>
        </section>
        <ProjectCTA
          title="What is getting in your way?"
          description="Tell us about your environment and what needs to work better. Start with a conversation about your project, the fit, and a practical next step."
        />
      </div>
    </div>
  );
}
