import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight, IconCheck } from "@tabler/icons-react";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { notFound } from "next/navigation";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { BandFacts } from "@/components/site-style/BandFacts";
import { LocationAreaMap } from "@/components/ui/LazyLocationAreaMap";
import {
  createBreadcrumbSchema,
  createFaqSchema,
  createItemListSchema,
  createMetadata,
  createPlaceSchema,
} from "@/lib/seo";
import {
  getLocation,
  getService,
  industries,
  locations,
} from "@/lib/site-data";

type Params = {
  slug: string;
};

// Batch 3 (site-alignment-copy-batch3.md): every county's description is
// split, never shortened — every local fact, price line and limit
// sentence stays. Round 1 fix 3: prose breaks at sentence ends into
// paragraphs of 60 words or less, and the sentences that carry a price
// render as a list, one package per row, wording unchanged (Content's
// rule was to keep every word, not to keep one block).
type DescriptionBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "prices"; items: string[] };

function splitDescription(description: string): DescriptionBlock[] {
  const sentences = description
    .split(/(?<=[.!?])\s+(?=[A-Z$])/)
    .filter((sentence) => sentence.trim().length > 0);
  const blocks: DescriptionBlock[] = [];
  let current: string[] = [];
  let words = 0;
  const flush = () => {
    if (current.length > 0) {
      blocks.push({ kind: "paragraph", text: current.join(" ") });
      current = [];
      words = 0;
    }
  };
  const flushPrices = (items: string[]) => {
    if (items.length > 0) {
      blocks.push({ kind: "prices", items });
    }
  };
  let priceItems: string[] = [];
  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    const count = trimmed.split(/\s+/).length;
    const isPrice = /\$[\d,]/.test(trimmed);
    if (isPrice) {
      flush();
      priceItems.push(trimmed);
      continue;
    }
    if (priceItems.length > 0) {
      // A price run ends at the first non-price sentence.
      flushPrices(priceItems);
      priceItems = [];
    }
    if (words + count > 60 && current.length > 0) {
      flush();
    }
    current.push(trimmed);
    words += count;
  }
  flushPrices(priceItems);
  flush();
  return blocks;
}

// Content's Seneca ruling: the record said "based here, the same person
// does the work" twice back to back; the PAGE COPY blocks collapse the
// pair. Nothing else dropped — every sentence is the record's own.
const SENECA_BLOCKS = [
  "NextGridIT is based in Seneca and provides on-site IT, security, and network services to businesses and organizations across Oconee County. The work covers MSP transitions, vendor lockout recovery, network and Wi-Fi deployment, camera systems, and security assessments.",
  "Because the practice is based here, scoping, site visits, and follow-up are handled by the same person who does the work — no dispatch queue.",
  "Engagements are scoped projects with a written plan and a defined finish: an assessment, a transition, a deployment, or a cleanup, with documentation handed over at the end. Remote work covers most administration and review; on-site days cover the parts that need hands on hardware.",
  "If your organization sits just outside Oconee County, nearby communities are served the same way, with travel agreed during scoping.",
];

// Batch 3a round 1: two city FAQ answers run past 60 words — split at
// sentence ends, no word changes (same rule as the FAQ page).
function splitAnswer(answer: string): string[] {
  const sentences = answer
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
  if (current.length > 0) blocks.push(current.join(" "));
  return blocks;
}

export function generateStaticParams() {
  return locations.map((location) => ({ slug: location.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const location = getLocation(slug);

  if (!location) {
    return {};
  }

  return createMetadata({
    title: `IT Support & Security in ${location.city}, SC`,
    description: location.metaDescription ?? location.summary,
    path: `/service-areas/${location.slug}/`,
  });
}

export default async function ServiceAreaDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const location = getLocation(slug);

  if (!location) {
    notFound();
  }

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Service Areas", path: "/service-areas/" },
    { name: `${location.city}, SC`, path: `/service-areas/${location.slug}/` },
  ]);
  const placeSchema = createPlaceSchema({
    city: location.city,
    county: location.county,
    description: location.description,
    path: `/service-areas/${location.slug}/`,
    latitude: location.coordinates[1],
    longitude: location.coordinates[0],
  });
  const localServicesSchema = createItemListSchema({
    name: `Common NextGridIT services in ${location.city}, South Carolina`,
    path: `/service-areas/${location.slug}/`,
    items: location.relatedServices
      .map((serviceSlug) => getService(serviceSlug))
      .filter((service) => service !== undefined)
      .map((service) => ({
        name: service.title,
        description: service.summary,
        path: `/services/${service.slug}/`,
      })),
  });
  const faqSchema = createFaqSchema(location.faq);

  const relatedIndustries = industries.filter((industry) =>
    industry.relatedServices.some((serviceSlug) =>
      location.relatedServices.includes(serviceSlug),
    ),
  );

  // Seneca renders Content's PAGE COPY blocks as plain paragraphs.
  const descriptionBlocks: DescriptionBlock[] =
    location.slug === "seneca-sc"
      ? SENECA_BLOCKS.map((text) => ({ kind: "paragraph", text }))
      : splitDescription(location.description);

  return (
    <>
      <JsonLd
        id={`service-area-breadcrumb-${location.slug}`}
        data={breadcrumbSchema}
      />
      <JsonLd id={`service-area-place-${location.slug}`} data={placeSchema} />
      <JsonLd
        id={`service-area-services-${location.slug}`}
        data={localServicesSchema}
      />
      <JsonLd id={`service-area-faq-${location.slug}`} data={faqSchema} />
      {/* Batch 3: the shared opening band — H1 and the record's summary
          unchanged; the county and the services the page lists are the
          fact panel. */}
      <OpeningBand
        eyebrow="Upstate South Carolina"
        title={`IT services in ${location.city}.`}
        headline={location.summary}
        buttonLabel="Send a project brief"
        buttonHref="/contact/#brief"
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/service-areas/">Service Areas</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{location.city}, SC</span>
          </nav>
        }
        drawing={
          <BandFacts
            rows={[
              ["County", `${location.county}, South Carolina`],
              [
                "Services offered here",
                location.relatedServices
                  .map(getService)
                  .filter((service) => service !== undefined)
                  .map((service) => service!.shortLabel)
                  .join(", "),
              ],
            ]}
          />
        }
      />
      <div className="page-shell container">
      <section className="detail-section">
        <h2>Work in {location.city}</h2>
        {descriptionBlocks.map((block, index) =>
          block.kind === "paragraph" ? (
            <p className="theme-copy" key={index}>
              {block.text}
            </p>
          ) : (
            <ul className="price-list" key={index}>
              {block.items.map((item) => (
                <li key={item.slice(0, 32)}>{item}</li>
              ))}
            </ul>
          ),
        )}
        <div className="resource-grid mt-6">
          {location.relatedServices
            .map(getService)
            .filter((service) => service !== undefined)
            .map((service) => (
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
        <Link className="text-link mt-4" href="/services/">
          See all services
        </Link>
      </section>
      <section className="detail-section detail-columns">
        <div>
          <p className="eyebrow mb-3">In the neighborhood</p>
          <h2>{location.city} and the surrounding area.</h2>
          <p className="theme-copy">
            Serving organizations in {location.county}. Nearby communities
            include {location.nearbyCities.join(", ")}. This map shows the
            general area; contact us to discuss your specific site.
          </p>
          <div className="mt-6">
            <h3 className="mb-3 text-lg">Local project types</h3>
            <ul className="check-list text-sm">
              {location.focus.map((item) => (
                <li key={item}>
                  <IconCheck size={18} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6">
            <h3 className="mb-3 text-lg">Organizations we work with</h3>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {relatedIndustries.map((industry) => (
                <Link
                  className="text-link"
                  href={`/industries/${industry.slug}/`}
                  key={industry.slug}
                >
                  {industry.title}
                </Link>
              ))}
            </div>
          </div>
          <div className="mt-8">
            <p className="eyebrow mb-3">Other service areas we cover</p>
            <nav aria-label="Other service areas" className="flex flex-wrap gap-5">
              {locations
                .filter((sibling) => sibling.slug !== location.slug)
                .map((sibling) => (
                  <Link
                    className="text-link"
                    key={sibling.slug}
                    href={`/service-areas/${sibling.slug}/`}
                  >
                    {sibling.city}, SC
                    <IconArrowRight size={16} aria-hidden="true" />
                  </Link>
                ))}
            </nav>
          </div>
        </div>
        <LocationAreaMap currentSlug={location.slug} />
      </section>
      <section className="detail-section">
        <h2>Common questions.</h2>
        <div className="faq-list">
          {location.faq.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              {splitAnswer(item.answer).map((block) => (
                <p key={block.slice(0, 32)}>{block}</p>
              ))}
            </details>
          ))}
        </div>
      </section>
      <ProjectCTA title={`Planning a project in ${location.city}?`} />
      </div>
    </>
  );
}
