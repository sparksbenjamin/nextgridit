import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight, IconCheck } from "@tabler/icons-react";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { notFound } from "next/navigation";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { BandFacts } from "@/components/site-style/BandFacts";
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

// Batch 3 (site-alignment-copy-batch3.md): the record's description is
// split into paragraphs at sentence boundaries — never shortened, no
// paragraph over 60 words. Every local fact, price line and limit
// sentence stays.
function splitDescription(description: string): string[] {
  const sentences = description
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .filter((sentence) => sentence.trim().length > 0);
  const blocks: string[] = [];
  let current: string[] = [];
  let words = 0;
  for (const sentence of sentences) {
    const count = sentence.trim().split(/\s+/).length;
    if (words + count > 60 && current.length > 0) {
      blocks.push(current.join(" "));
      current = [];
      words = 0;
    }
    current.push(sentence.trim());
    words += count;
  }
  if (current.length > 0) {
    blocks.push(current.join(" "));
  }
  return blocks;
}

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
  const servicesOffered = industry.relatedServices
    .map(getService)
    .filter((service) => service !== undefined);

  return (
    <>
      <JsonLd
        id={`industry-breadcrumb-${industry.slug}`}
        data={breadcrumbSchema}
      />
      {/* Batch 3: the shared opening band — H1 and the record's summary
          sentence unchanged; the services the page itself lists are the
          fact panel (no generated values). */}
      <OpeningBand
        eyebrow="An approach that fits your organization"
        title={industry.title}
        headline={industry.summary}
        buttonLabel="Send a project brief"
        buttonHref="/contact/#brief"
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/industries/">Industries</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{industry.title}</span>
          </nav>
        }
        drawing={
          <BandFacts
            rows={[
              [
                "Services offered here",
                servicesOffered
                  .map((service) => service!.shortLabel)
                  .join(", "),
              ],
            ]}
          />
        }
      />
      <div className="page-shell container">
      <section className="detail-section">
        <p className="eyebrow mb-3">What the work looks like</p>
        <h2>Where we focus</h2>
        <ul className="check-list text-sm">
          {industry.needs.map((need) => (
            <li key={need}>
              <IconCheck size={18} aria-hidden="true" />
              <span>{need}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="detail-section">
        <p className="eyebrow mb-3">Our approach</p>
        <h2>How we help</h2>
        {splitDescription(industry.description).map((block) => (
          <p className="theme-copy" key={block.slice(0, 32)}>
            {block}
          </p>
        ))}
      </section>
      <section className="detail-section">
        <h2>Services for this sector</h2>
        <div className="resource-grid">
          {servicesOffered.map((service) => (
              <Link
                href={`/services/${service!.slug}/`}
                key={service!.slug}
                className="related-link"
              >
                <h3>{service!.title}</h3>
                <p>{service!.summary}</p>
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
    </>
  );
}
