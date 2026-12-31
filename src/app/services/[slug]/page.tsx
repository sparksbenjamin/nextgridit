import { BriefLink } from "@/components/content/BriefLink";
import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { IconArrowRight, IconCheck } from "@tabler/icons-react";
import { ServicePageTemplate } from "@/components/site-style/ServicePageTemplate";
import {
  createBreadcrumbSchema,
  createFaqSchema,
  createMetadata,
  createServiceSchema,
} from "@/lib/seo";
import {
  getCaseStudy,
  getIndustry,
  getLocation,
  getService,
  getTechnology,
  services,
  siteConfig,
} from "@/lib/site-data";
import { getAllGuides } from "@/lib/guides";

type Params = {
  slug: string;
};

const serviceArtwork: Record<string, "networks" | "security" | "handoff"> = {
  "network-wifi": "networks",
  "hipaa-security-assessment": "security",
  "vulnerability-assessment": "security",
  "nist-800-171-readiness": "security",
  "infrastructure-hardening": "security",
  "security-audits-pentesting": "security",
  "msp-transition": "handoff",
  "vendor-lockout-recovery": "handoff",
};

export function generateStaticParams() {
  return services.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = getService(slug);

  if (!service) {
    return {};
  }

  return createMetadata({
    title: service.metaTitle ?? service.title,
    description: service.metaDescription ?? service.summary,
    path: `/services/${service.slug}/`,
  });
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const service = getService(slug);

  if (!service) {
    notFound();
  }

  const aiSecurityLink = service?.aiSecurity?.link;

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Services", path: "/services/" },
    { name: service.title, path: `/services/${service.slug}/` },
  ]);

  const faqSchema = createFaqSchema(service.faq);
  const serviceSchema = createServiceSchema({
    name: service.title,
    description: service.description,
    path: `/services/${service.slug}/`,
    areaServed:
      service.serviceAreaSchema ??
      siteConfig.operatingCounties.map((county) => ({
        type: "AdministrativeArea" as const,
        name: `${county} County`,
      })),
    serviceType: service.shortLabel,
  });

  const relatedGuides = service.relatedGuides
    ? service.relatedGuides.flatMap((slug) => {
        const guide = getAllGuides().find((entry) => entry.slug === slug);
        return guide ? [guide] : [];
      })
    : getAllGuides()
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

  return (
    <ServicePageTemplate
      service={service}
      breadcrumb={
        <nav className="breadcrumbs breadcrumbs--service" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/services/">Services</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{service.title}</span>
        </nav>
      }
    >
      {service.aiSecurity && (
        <section className="detail-section style-section" id="ai-security">
          <p className="eyebrow mb-3">AI &amp; security assessments</p>
          <h2>{service.aiSecurity.title}</h2>
          <p className="theme-copy mb-6 max-w-prose">
            {service.aiSecurity.intro}
          </p>
          <div className="related-grid">
            {service.aiSecurity.areas.map((area) => (
              <article key={area.title} className="related-link">
                <h3>{area.title}</h3>
                <p>{area.copy}</p>
              </article>
            ))}
          </div>
          <h3 className="mt-8 mb-3 text-base">Deployment choices</h3>
          <ul className="check-list">
            {service.aiSecurity.deployment.map((item) => (
              <li key={item}>
                <IconCheck size={18} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="theme-soft mt-4 text-xs">
            {service.aiSecurity.providerNote}
          </p>
          {aiSecurityLink && (
            <Link className="text-link mt-5" href={aiSecurityLink.href}>
              {aiSecurityLink.label}
              <IconArrowRight size={17} aria-hidden="true" />
            </Link>
          )}
          {service.aiSecurity.links?.map((link) => (
            <Link className="text-link mt-5" href={link.href} key={link.href}>
              {link.label}
              <IconArrowRight size={17} aria-hidden="true" />
            </Link>
          ))}
        </section>
      )}
      {service.mcpReview && (
        <section className="detail-section style-section" id="mcp-server-security-review">
          <p className="eyebrow mb-3">{service.mcpReview.eyebrow}</p>
          <h2>{service.mcpReview.title}</h2>
          <p className="theme-copy mb-6 max-w-prose">
            {service.mcpReview.intro}
          </p>
          <ul className="check-list">
            {service.mcpReview.includes.map((item) => (
              <li key={item}>
                <IconCheck size={18} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="theme-copy mt-6 max-w-prose">
            {service.mcpReview.boundary}
          </p>
          <Link className="text-link mt-5" href={service.mcpReview.cta.href}>
            {service.mcpReview.cta.label}
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
        </section>
      )}
      {service.codingOffer && (
        <section className="detail-section style-section" id="the-two-sizes">
          <p className="eyebrow mb-3">Two fixed prices</p>
          <h2>The two sizes</h2>
          <p className="theme-copy mb-6 max-w-prose">
            {service.codingOffer.subheadline}
          </p>
          <div className="related-grid">
            {service.codingOffer.sizes.map((size) => (
              <article className="related-link" key={size.name}>
                <h3>
                  {size.name} — {size.price}
                </h3>
                <p>{size.copy}</p>
              </article>
            ))}
          </div>
          <div className="detail-columns mt-6">
            <div>
              <h3 className="mb-3 text-base">Paying for it</h3>
              <p className="theme-copy max-w-prose">{service.codingOffer.deposit}</p>
            </div>
            <div>
              <h3 className="mb-3 text-base">When the scope moves</h3>
              <p className="theme-copy max-w-prose">{service.codingOffer.changeRule}</p>
            </div>
          </div>
        </section>
      )}
      {service.codingOffer && (
        <section className="detail-section style-section" id="check-before-you-hire">
          <p className="eyebrow mb-3">Check first</p>
          <h2>{service.codingOffer.proofTitle}</h2>
          <ul className="check-list">
            {service.codingOffer.proofItems.map((item) => (
              <li key={item}>
                <IconCheck size={18} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="theme-copy mt-6 max-w-prose">
            {service.codingOffer.proofClosing}
          </p>
        </section>
      )}
      {service.relatedCaseStudies.map((slug) => {
        const study = getCaseStudy(slug);
        return (
          study && (
            <section key={slug} className="detail-section style-section featured-case">
              <div>
                <p className="eyebrow mb-3">From the project files</p>
                <h2>{study.title}</h2>
                <p>{study.challenge}</p>
                <Link
                  className="text-link"
                  href={`/case-studies/${study.slug}/`}
                >
                  Read the project story
                  <IconArrowRight size={17} aria-hidden="true" />
                </Link>
              </div>
              <ul className="case-outcomes">
                {study.outcomes.map((item) => (
                  <li className="case-outcome" key={item}>
                    <IconCheck size={18} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )
        );
      })}
      <section className="detail-section style-section">
        <p className="eyebrow mb-3">Good questions</p>
        <h2>Questions before you start</h2>
        <div className="faq-list">
          {service.faq.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="detail-section style-section">
        <h2>Relevant to your organization.</h2>
        <div className="related-grid">
          {service.relatedIndustries.map((slug) => {
            const industry = getIndustry(slug);
            return (
              industry && (
                <Link
                  className="related-link"
                  key={slug}
                  href={`/industries/${slug}/`}
                >
                  <h3>{industry.title}</h3>
                  <p>{industry.summary}</p>
                </Link>
              )
            );
          })}
        </div>
        <nav
          className="mt-6 flex flex-wrap gap-x-6 gap-y-2"
          aria-label="Related service areas"
        >
          {service.relatedLocations.map((slug) => {
            const location = getLocation(slug);
            return (
              location && (
                <Link
                  key={slug}
                  href={`/service-areas/${slug}/`}
                  className="text-link"
                >
                  {location.city}, SC
                  <IconArrowRight size={15} aria-hidden="true" />
                </Link>
              )
            );
          })}
        </nav>
        {service.relatedTechnologies?.length ? (
          <nav
            className="mt-6 flex flex-wrap gap-x-6 gap-y-2"
            aria-label="Related technology"
          >
            {service.relatedTechnologies.map((techSlug) => {
              const technology = getTechnology(techSlug);
              return (
                technology && (
                  <Link
                    key={techSlug}
                    href={`/technologies/${technology.slug}/`}
                    className="text-link"
                  >
                    {technology.name}
                    <IconArrowRight size={15} aria-hidden="true" />
                  </Link>
                )
              );
            })}
          </nav>
        ) : null}
        {service.relatedServices?.length ? (
          <nav
            className="mt-6 flex flex-wrap gap-x-6 gap-y-2"
            aria-label="Related services"
          >
            {service.relatedServices.map((serviceSlug) => {
              const related = getService(serviceSlug);
              return (
                related && (
                  <Link
                    key={serviceSlug}
                    href={`/services/${related.slug}/`}
                    className="text-link"
                  >
                    {related.shortLabel}
                    <IconArrowRight size={15} aria-hidden="true" />
                  </Link>
                )
              );
            })}
          </nav>
        ) : null}
        {service.relatedPages?.length ? (
          <nav
            className="mt-6 flex flex-wrap gap-x-6 gap-y-2"
            aria-label="Related pages"
          >
            {service.relatedPages.map((page) => (
              <Link key={page.href} href={page.href} className="text-link">
                {page.label}
                <IconArrowRight size={15} aria-hidden="true" />
              </Link>
            ))}
          </nav>
        ) : null}
        <p className="mt-6">
          Not sure this is the right kind of work?{" "}
          <Link href="/project-fit/" className="text-link">
            Is this a fit for us?
            <IconArrowRight size={15} aria-hidden="true" />
          </Link>
        </p>
      </section>
      {relatedGuides.length > 0 && (
        <section className="detail-section style-section">
          <h2>Useful reading.</h2>
          <div className="related-grid">
            {relatedGuides.map((guide) => (
              <Link
                className="related-link"
                key={guide.slug}
                href={`/guides/${guide.slug}/`}
              >
                <h3>{guide.title}</h3>
                <p>{guide.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
      <ProjectCTA title="Let’s work through your next step." />
    </ServicePageTemplate>
  );
}
