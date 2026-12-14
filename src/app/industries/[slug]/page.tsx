import { BookingLink } from "@/components/content/BookingLink";
import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight, IconCheck } from "@tabler/icons-react";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/content/PageIntro";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import {
  getIndustry,
  getService,
  industries,
  relatedLocationsFor,
} from "@/lib/site-data";

type Params = {
  slug: string;
};

export function generateStaticParams() {
  return industries.map((industry) => ({ slug: industry.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const industry = getIndustry(slug);

  if (!industry) {
    return {};
  }

  return createMetadata({
    title: industry.metaTitle ?? industry.title,
    description: industry.metaDescription ?? industry.summary,
    path: `/industries/${industry.slug}/`,
  });
}

export default async function IndustryDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const industry = getIndustry(slug);

  if (!industry) {
    notFound();
  }

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Industries", path: "/industries/" },
    { name: industry.title, path: `/industries/${industry.slug}/` },
  ]);

  const relatedLocations = relatedLocationsFor(industry.relatedServices);

  return (
    <div className="page-shell container">
      <JsonLd
        id={`industry-breadcrumb-${industry.slug}`}
        data={breadcrumbSchema}
      />
      {/* R-526: schema is Home / Industries / <title>; the trail now matches. */}
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/industries/">Industries</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{industry.title}</span>
      </nav>
      <div className="detail-hero">
        <PageIntro
          eyebrow="An approach that fits your organization"
          title={industry.title}
          description={industry.summary}
        >
          <BookingLink className="button-primary" />
        </PageIntro>
        <aside className="detail-outcomes">
          <h2>Where we focus</h2>
          <ul className="check-list text-sm">
            {industry.needs.map((need) => (
              <li key={need}>
                <IconCheck size={18} aria-hidden="true" />
                <span>{need}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
      <section className="detail-section">
        <p className="eyebrow mb-3">Our approach</p>
        <h2>How we help</h2>
        <p>{industry.description}</p>
      </section>
      <section className="detail-section">
        <h2>Services for this sector</h2>
        <div className="resource-grid">
          {industry.relatedServices
            .map(getService)
            .filter((service) => service !== undefined)
            .map((service) => (
              <Link
                href={`/services/${service.slug}/`}
                key={service.slug}
                className="related-link"
              >
                <h3>{service.title}</h3>
                <p>{service.summary}</p>
                <span className="text-link">
                  Explore the service
                  <IconArrowRight size={17} aria-hidden="true" />
                </span>
              </Link>
            ))}
        </div>
      </section>
      <section className="detail-section">
        <p className="eyebrow mb-3">Local coverage</p>
        <h2>Service areas</h2>
        <p>
          On-site support across the Upstate, with remote work and project
          travel when appropriate.
        </p>
        <nav
          aria-label="Related service areas"
          className="mt-4 flex flex-wrap gap-5"
        >
          {relatedLocations.map((location) => (
            <Link
              className="text-link"
              key={location.slug}
              href={`/service-areas/${location.slug}/`}
            >
              {location.city}, SC
              <IconArrowRight size={16} aria-hidden="true" />
            </Link>
          ))}
        </nav>
        <p className="eyebrow mb-3 mt-8">Other industries we help</p>
        <nav aria-label="Other industries" className="flex flex-wrap gap-5">
          {industries
            .filter((sibling) => sibling.slug !== industry.slug)
            .map((sibling) => (
              <Link
                className="text-link"
                key={sibling.slug}
                href={`/industries/${sibling.slug}/`}
              >
                {sibling.title}
                <IconArrowRight size={16} aria-hidden="true" />
              </Link>
            ))}
        </nav>
      </section>
      <ProjectCTA />
    </div>
  );
}
