import { BriefLink } from "@/components/content/BriefLink";
import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { notFound } from "next/navigation";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import {
  getIndustry,
  getService,
  getTechnology,
  relatedLocationsFor,
  technologyCatalog,
} from "@/lib/site-data";

type Params = {
  slug: string;
};

export function generateStaticParams() {
  return technologyCatalog.map((technology) => ({ slug: technology.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const technology = getTechnology(slug);

  if (!technology) {
    return {};
  }

  return createMetadata({
    title: `${technology.name} Support`,
    description: `${technology.name} support from NextGridIT in Upstate SC. ${
      technology.metaDescription ?? technology.summary
    }`,
    path: `/technologies/${technology.slug}/`,
  });
}

export default async function TechnologyDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const technology = getTechnology(slug);

  if (!technology) {
    notFound();
  }

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Technologies", path: "/technologies/" },
    { name: technology.name, path: `/technologies/${technology.slug}/` },
  ]);

  const relatedServices = technology.relatedServices
    .map((serviceSlug) => getService(serviceSlug))
    .filter((item) => item !== undefined);

  // R-412: this template renders only the related-service summary, and the
  // private-ai summary names Claude, OpenAI and Grok. The caveat lives in the
  // service description the template never prints, so render it beside the
  // vendor-naming sentence whenever a rendered summary names an AI provider.
  const namesAiProvider = relatedServices.some((service) =>
    /Claude|OpenAI|Grok|Anthropic|xAI/.test(service.summary),
  );

  const relatedIndustries = technology.relatedIndustries
    .map((industrySlug) => getIndustry(industrySlug))
    .filter((item) => item !== undefined);

  const relatedLocations = relatedLocationsFor(
    technology.relatedServices,
  );

  return (
    <>
      <JsonLd
        id={`technology-breadcrumb-${technology.slug}`}
        data={breadcrumbSchema}
      />
      {/* R-526: the BreadcrumbList declares Home / Technologies / <name>; the
          visible trail had two crumbs and a middle label that did not match it.
          Batch 3b: the shared opening band — H1 and summary unchanged. */}
      <OpeningBand
        eyebrow={technology.category}
        title={`${technology.name} support.`}
        headline={technology.summary}
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/technologies/">Technologies</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{technology.name}</span>
          </nav>
        }
      >
        <BriefLink className="style-button style-button-primary" />
      </OpeningBand>
      <div className="page-shell container">
      {technology.overview?.length ? (
        <section className="detail-section">
          <p className="eyebrow mb-3">In practice</p>
          <h2>{technology.name} in your environment</h2>
          <div className="theme-copy max-w-prose space-y-4">
            {technology.overview.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>
      ) : null}
      <section className="detail-section">
        <p className="eyebrow mb-3">Where it fits</p>
        <h2>How it fits</h2>
        <p>
          {technology.fit ??
            `${technology.name} is one part of the wider system. NextGridIT helps plan, implement, and support it in the context of your infrastructure, security, and day-to-day operations.`}
        </p>
        <div className="resource-grid mt-8">
          {relatedServices.map((service) => (
            <Link
              className="related-link"
              href={`/services/${service.slug}/`}
              key={service.slug}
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
        {namesAiProvider ? (
          <p className="theme-copy mt-6 max-w-prose text-sm leading-relaxed">
            Provider names describe integrations NextGridIT can implement;
            naming them does not imply a partnership or endorsement.
          </p>
        ) : null}
        <Link href="/services/" className="text-link mt-6">
          All services
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
      <section className="detail-section detail-columns">
        <div>
          <h2>Sectors that use it</h2>
          <div>
            {relatedIndustries.map((industry) => (
              <Link
                className="related-link"
                href={`/industries/${industry.slug}/`}
                key={industry.slug}
              >
                <h3>{industry.title}</h3>
                <p>{industry.summary}</p>
              </Link>
            ))}
          </div>
        </div>
        <aside className="detail-aside">
          <h2>Local project support</h2>
          <p className="theme-copy text-sm">
            On-site work across the Upstate, with remote support when the
            project allows.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
            {relatedLocations.map((location) => (
              <Link
                className="text-link"
                href={`/service-areas/${location.slug}/`}
                key={location.slug}
              >
                {location.city}, SC
              </Link>
            ))}
          </div>
          <Link href="/technologies/" className="text-link mt-6">
            Explore all technologies
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
        </aside>
      </section>
      <ProjectCTA
        title={`Let’s make ${technology.name} work for your organization.`}
      />
    </div>
    </>
  );
}
