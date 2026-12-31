import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import {
  ClosingBand,
  FactRows,
  QuestionList,
  SectionHeading,
} from "@/components/site-style/Sections";
import { InsuranceDrawing } from "@/components/site-style/InsuranceDrawing";
import {
  createBreadcrumbSchema,
  createFaqSchema,
  createMetadata,
  createServiceSchema,
} from "@/lib/seo";
import { getAllGuides } from "@/lib/guides";
import {
  getIndustry,
  getLocation,
  getService,
  siteConfig,
} from "@/lib/site-data";

// Site alignment Batch 1 (fleet-ops/handoffs/site-alignment-copy-batch1.md
// §1) with the visual fixes from insurance-page-visual-fixes-2026-12-31.md:
// the insurance readiness page as the worked example of the shared style.
// The record's long `description` stays as the metadata/summary source and
// is no longer printed as one block. Every price, scope and limit is the
// record's own wording — moved, never altered.

const service = getService("cyber-insurance-readiness")!;

export const metadata: Metadata = createMetadata({
  title: service.metaTitle ?? service.title,
  description: service.metaDescription ?? service.summary,
  path: "/services/cyber-insurance-readiness/",
});

const breadcrumbSchema = createBreadcrumbSchema([
  { name: "Home", path: "/" },
  { name: "Services", path: "/services/" },
  { name: service.title, path: "/services/cyber-insurance-readiness/" },
]);
const faqSchema = createFaqSchema(service.faq);
const serviceSchema = createServiceSchema({
  name: service.title,
  description: service.description,
  path: "/services/cyber-insurance-readiness/",
  areaServed: siteConfig.operatingCounties.map((county) => ({
    type: "AdministrativeArea" as const,
    name: `${county} County`,
  })),
  serviceType: service.shortLabel,
});

// The old template's guide matching, kept so the page's link set does not
// shrink (SEO map: internal links to protect).
const relatedGuides = getAllGuides()
  .filter((guide) => {
    const terms = `${service.shortLabel} ${service.technologies.join(" ")}`
      .toLowerCase()
      .split(/\W+/)
      .filter((term) => term.length > 3);
    return terms.some((term) =>
      `${guide.title} ${guide.tags.join(" ")}`.toLowerCase().includes(term),
    );
  })
  .slice(0, 3);

export default function CyberInsuranceReadinessPage() {
  return (
    <>
      <JsonLd id="breadcrumb-schema-cyber-insurance-readiness" data={breadcrumbSchema} />
      <JsonLd id="faq-schema-cyber-insurance-readiness" data={faqSchema} />
      <JsonLd id="service-schema-cyber-insurance-readiness" data={serviceSchema} />
      <OpeningBand
        eyebrow="Fixed-price review"
        title={service.title}
        headline="Your renewal questionnaire, answered with proof."
        body="Carriers now check answers against evidence, not just accept them. The Readiness Review walks your questionnaire line by line and verifies every control answer in your environment."
        priceLine="$1,500 fixed"
        buttonLabel="Bring your renewal questionnaire"
        buttonHref="/contact/#brief"
        limit="No promised coverage, approval, or premium outcome — those decisions belong to the carrier. What you get is answers that are true and provable. Scoping call free."
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/services/">Services</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{service.title}</span>
          </nav>
        }
      >
        <p className="style-band-jumps">
          <a href="#scope" className="text-link">
            What you receive
          </a>
          <a href="#investment" className="text-link">
            Typical cost
          </a>
        </p>
      </OpeningBand>
      <div className="style-band-right">
        <InsuranceDrawing />
      </div>

      <div className="page-shell container">
        <section className="style-section" id="scope" aria-labelledby="what-you-get">
          <div id="what-you-get" />
          <SectionHeading>What you get</SectionHeading>
          <ul className="style-check-list">
            {service.deliverables.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="style-section" aria-labelledby="why-now">
          <div id="why-now" />
          <SectionHeading>Why now</SectionHeading>
          <p className="style-body">
            Carriers and brokers now send questionnaires with specific
            technical questions — MFA on email and remote access, endpoint
            detection, a backup that has actually been restored, a written
            incident response plan, training — and the answers are
            increasingly checked against evidence.
          </p>
          <p className="style-body">
            The honest gap is usually not the controls themselves. It is the
            confidence to answer for them: the questionnaire asks questions
            nobody in the building can answer with proof.
          </p>
        </section>

        <section className="style-section" aria-labelledby="steps">
          <div id="steps" />
          <SectionHeading sideNote="Durations are typical, scoped to your renewal date.">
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

        <section className="style-section style-panel" aria-labelledby="price-and-limits">
          <div id="investment" />
          <div id="price-and-limits" />
          <SectionHeading>Price and limits</SectionHeading>
          <FactRows
            rows={[
              { term: "Readiness Review", detail: "$1,500 fixed" },
              {
                term: "Covers",
                detail:
                  "One carrier application or renewal questionnaire, one policy, one organization of up to 25 employees at up to 2 locations, one identity platform (Microsoft 365 or Google Workspace)",
              },
              {
                term: "Beyond that scope",
                detail:
                  "Additional questionnaires, locations, or a second platform: $125/hour, agreed before that work starts",
              },
              {
                term: "Fixes",
                detail:
                  "Quoted before work starts — from $2,000 for a scoped hardening project, or $125/hour ad hoc",
              },
              { term: "Annual renewal re-check", detail: "$750" },
              {
                term: "Assessment credit",
                detail:
                  "Up to the full assessment fee credited toward a follow-on project booked within 60 days, capped at half the project fee",
              },
              { term: "Delivery", detail: service.delivery },
            ]}
          />
          <p className="style-body">
            <Link
              className="text-link"
              href={service.pricingEntry?.href ?? "/pricing/"}
            >
              {service.pricingEntry?.label ?? "See the pricing page"}
            </Link>{" "}
            — the fixed entry package, on the pricing page.{" "}
            <Link className="text-link" href="/contact/">
              Talk through your scope
            </Link>
            .
          </p>
        </section>

        <section className="style-section" aria-labelledby="questions">
          <div id="questions" />
          <SectionHeading>Questions before you start</SectionHeading>
          <QuestionList items={service.faq} />
        </section>

        {/* Every link the old template carried, grouped (SEO map: internal
            links to protect; fix 9 of the visual handoff). */}
        <section className="style-section" aria-labelledby="related">
          <div id="related" />
          <SectionHeading>Relevant to your organization.</SectionHeading>
          <div className="style-related-groups">
            <div>
              <h3 className="style-related-label">Related services</h3>
              <ul>
                {(service.relatedServices ?? []).map((slug) => {
                  const related = getService(slug);
                  return (
                    related && (
                      <li key={slug}>
                        <Link href={`/services/${related.slug}/`} className="text-link">
                          {related.shortLabel}
                        </Link>
                      </li>
                    )
                  );
                })}
                {(service.relatedPages ?? []).length > 0 && (
                  <nav aria-label="Related pages">
                    <ul>
                      {(service.relatedPages ?? []).map((page) => (
                        <li key={page.href}>
                          <Link href={page.href} className="text-link">
                            {page.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </nav>
                )}
                {relatedGuides.map((guide) => (
                  <li key={guide.slug}>
                    <Link href={`/guides/${guide.slug}/`} className="text-link">
                      {guide.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="style-related-label">Who it is for</h3>
              <ul>
                {(service.relatedIndustries ?? []).map((slug) => {
                  const industry = getIndustry(slug);
                  return (
                    industry && (
                      <li key={slug}>
                        <Link href={`/industries/${slug}/`} className="text-link">
                          {industry.title}
                        </Link>
                      </li>
                    )
                  );
                })}
              </ul>
            </div>
            <div>
              <h3 className="style-related-label">Where we work</h3>
              <ul>
                {(service.relatedLocations ?? []).map((slug) => {
                  const location = getLocation(slug);
                  return (
                    location && (
                      <li key={slug}>
                        <Link href={`/service-areas/${slug}/`} className="text-link">
                          {location.city}, SC
                        </Link>
                      </li>
                    )
                  );
                })}
              </ul>
              <div className="style-related-chips">
                {service.technologies.map((technology) => (
                  <span key={technology} className="theme-chip px-3 py-1 text-xs">
                    {technology}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <p className="style-body">
            Not sure this is the right kind of work?{" "}
            <Link href="/project-fit/" className="text-link">
              Is this a fit for us?
            </Link>
          </p>
        </section>
      </div>

      <ClosingBand
        line="The scoping call is free — and if the review is not worth the money for your renewal, that call says so."
        buttonLabel="Bring your renewal questionnaire"
        buttonHref="/contact/#brief"
      />
    </>
  );
}
