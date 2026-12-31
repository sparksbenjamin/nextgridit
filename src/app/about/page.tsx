import { BriefLink } from "@/components/content/BriefLink";
import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight, IconBrandLinkedin, IconCheck } from "@tabler/icons-react";
import { JsonLd } from "@/components/content/JsonLd";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { BandFacts } from "@/components/site-style/BandFacts";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";

export const metadata: Metadata = createMetadata({
  title: "About",
  description:
    "IT security consulting in Upstate SC. MSP transitions, vendor lockout recovery, HIPAA assessments, and vulnerability remediation from 20+ years of experience.",
  path: "/about/",
});
const expertise = [
  [
    "Infrastructure & operations",
    "Network engineering, systems administration, Microsoft 365 and Azure, Active Directory, virtualization, and multi-site infrastructure. Professional experience includes a 4,000-account Microsoft 365 migration.",
  ],
  [
    "Security & research",
    "Vulnerability assessment, remediation planning, and security operations with Tenable.sc. Active research through Microsoft MSRC and HackerOne informs a practical approach to risk.",
  ],
  [
    "Regulated environments",
    "Hands-on experience with Medicaid compliance operations, HIPAA, PCI DSS, NIST 800-53, and MARS-E, including assessments of more than 100 medical offices.",
  ],
];
export default function AboutPage() {
  return (
    <>
      <JsonLd
        id="about-breadcrumb-schema"
        data={createBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "About", path: "/about/" },
        ])}
      />
      {/* Batch 2: the shared dark opening band (H1 and intro words
          unchanged); the trail rides inside the band. */}
      <OpeningBand
        eyebrow="About NextGridIT"
        title="Independent thinking. Hands-on experience."
        headline="Serious technical help, with clear scope and a documented handoff."
        body="Experienced infrastructure, security, and operations support for organizations that need serious technical help—with clear scope, useful documentation, and ownership that stays with you."
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">About</span>
          </nav>
        }
        drawing={
          <BandFacts
            rows={[
              ["Based in", "Seneca, South Carolina"],
              ["Experience", "20+ years of professional IT"],
              ["Research", "Microsoft MSRC and HackerOne"],
            ]}
          />
        }
      />
      <div className="page-shell container">
      <section className="detail-section founder-grid">
        <div className="founder-heading">
          <img
            src="/images/benjamin-sparks.png"
            alt="Benjamin Sparks, IT consultant and senior security analyst"
            width="170"
            height="170"
            loading="lazy"
            decoding="async"
            className="founder-portrait"
          />
          <p className="eyebrow">The person behind the work</p>
          <h2>Benjamin Sparks</h2>
          <p className="theme-copy max-w-prose">
            IT consultant & senior security analyst{" "}
            <br />
            Based in Seneca, South Carolina
          </p>
          <div className="founder-links">
            <BriefLink className="text-link" />
            <a
              className="text-link"
              href={siteConfig.founderLinkedin}
              target="_blank"
              rel="noopener noreferrer"
            >
              <IconBrandLinkedin size={17} aria-hidden="true" />
              LinkedIn
            </a>
          </div>
        </div>
        <div className="founder-bio">
          <p>
            NextGridIT draws on more than 20 years of professional experience
            across infrastructure, security, cloud migrations, support
            leadership, and compliance-aware operations.
          </p>
          <p>
            That breadth matters because most technology problems do not fit
            neatly into one category. A provider transition can become an
            identity problem. A camera deployment can expose a network problem.
            An assessment is only useful if there is a realistic way to act on
            it.
          </p>
          <p>
            The work is grounded in a simple principle: your organization should
            understand and control the systems it depends on. NextGridIT helps
            you get there through practical recommendations, hands-on work, and
            a documented handoff.
          </p>
          <p className="mt-4">
            <Link href="/process/" className="text-link">
              See how a project runs, from the first conversation to handoff
            </Link>
          </p>
          <div className="founder-name">
            <strong>20+ years of professional IT experience</strong>
            {/* R-162: "100+ certifications" had no named issuer anywhere on the
                site and is marked [VERIFY public] in the company vault, so it is
                replaced with the research credential the page already states. */}
            <span>
              Active security research through Microsoft MSRC and HackerOne,
              with public disclosure acknowledgments.
            </span>
          </div>
        </div>
      </section>
      <section className="detail-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">A broad view of the environment</p>
            <h2>Experience that connects the pieces.</h2>
          </div>
        </div>
        <div className="related-grid">
          {expertise.map(([title, description]) => (
            <article className="related-link" key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="case-studies" className="detail-section detail-columns">
        <div>
          <p className="eyebrow mb-3">How that translates into work</p>
          <h2>Clear outcomes. Accountable delivery.</h2>
          <p className="theme-copy max-w-prose">
            Projects include helping businesses{" "}
            <Link href="/services/msp-transition/" className="text-link">
              transition away from an MSP
            </Link>, recovering municipal infrastructure access after a vendor
            departure, strengthening Microsoft 365 environments, and
            prioritizing security findings for medical practices.
          </p>
          <Link href="/case-studies/" className="text-link mt-4">
            Read the sanitized case studies
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
          <p className="mt-4">
            For a plain summary of what NextGridIT is and offers, see the{" "}
            <Link href="/company-facts/" className="text-link">
              company facts
            </Link>.
          </p>
        </div>
        <ul className="check-list">
          <li>
            <IconCheck size={19} aria-hidden="true" />
            <span>Scope and deliverables agreed before work begins.</span>
          </li>
          <li>
            <IconCheck size={19} aria-hidden="true" />
            <span>Documentation your team can use after the engagement.</span>
          </li>
          <li>
            <IconCheck size={19} aria-hidden="true" />
            <span>
              Private environments and client information treated with care.
            </span>
          </li>
          <li>
            <IconCheck size={19} aria-hidden="true" />
            <span>
              On-site work across the Upstate, with remote support and project
              travel when appropriate.
            </span>
          </li>
        </ul>
      </section>
      <ProjectCTA />
      </div>
    </>
  );
}
