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
type PriceRow = {
  name?: string;
  text: string;
  detail?: string;
  detailList?: string[];
  limit?: string;
};
type DescriptionBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "prices"; items: string[] }
  | {
      kind: "rows";
      lead?: string;
      rows: PriceRow[];
      closing?: string;
    };

// Batch 3a round 2, item 4 (Content's anderson-greenville-price-rows
// handoff, PAGE COPY verbatim): Anderson's price region renders as a
// lead line, one row per package, the Readiness Review's own details
// and limit, and the closing line. Every word, price and limit is the
// live page's own.
const ANDERSON_ROWS: DescriptionBlock = {
  kind: "rows",
  rows: [
    {
      name: "Cyber Insurance Readiness Review",
      text: "$1,500 fixed",
      detail:
        "The Cyber Insurance Readiness Review is NextGridIT's lead offer for Anderson businesses with a policy: $1,500 fixed to walk your carrier's application or renewal questionnaire line by line, verify each control answer against real evidence, and deliver an underwriter-ready evidence pack, a prioritized fix list, and a one-hour walkthrough.",
      detailList: [
        "Multi-factor authentication on email and remote access",
        "Endpoint detection coverage",
        "Backups that have actually been restored",
        "A written incident response plan",
        "Staff training",
      ],
      limit:
        "What the review does not do is promise coverage, approval, or any premium outcome; those decisions belong to the carrier.",
    },
    {
      name: "Microsoft 365 Security Review",
      text: "$1,250 (read-only, up to 50 users)",
    },
    {
      name: "External Vulnerability Assessment",
      text: "$2,500 (one primary domain, up to 32 public IPs)",
    },
    {
      name: "HIPAA Security Risk Assessment",
      text:
        "$3,000 for one location with up to 15 workstations ($750 per additional location)",
    },
    {
      name: "Assessment refresh",
      text: "$1,750 when a risk analysis from the last 24 months exists",
    },
    {
      name: "Ad hoc work",
      text: "$125/hour with a one-hour remote minimum",
    },
  ],
  closing:
    "Up to the full assessment fee is credited toward a follow-on project booked within 60 days, capped at half the project fee, travel is included across Anderson County, and there is no retainer to buy.",
};

// Greenville: the first bullet held two packages; Content split it
// into two rows. The remaining rows are the live page's own sentences.
const GREENVILLE_ROWS: DescriptionBlock = {
  kind: "rows",
  rows: [
    {
      name: "HIPAA Security Risk Assessment",
      text:
        "$3,000 fixed for one location, up to 15 workstations ($750 per additional location; larger practices quoted inside the published $3,000-$7,000 range)",
    },
    {
      name: "Assessment refresh",
      text: "$1,750 when a risk analysis from the last 24 months exists",
    },
    {
      name: "Microsoft 365 Security Review",
      text: "$1,250 fixed — read-only, up to 50 users, with a prioritized fix list and a one-hour walkthrough.",
    },
    {
      name: "External Vulnerability Assessment",
      text: "$2,500 fixed for one primary domain, up to 32 public IPs.",
    },
    {
      name: "Cyber Insurance Readiness Review",
      text: "$1,500 fixed to walk your carrier's renewal questionnaire line by line and verify every control answer against real evidence.",
    },
  ],
};

// Greenville's lead-in sentence stays prose above the rows.
const GREENVILLE_LEAD =
  "Greenville engagements start where the money questions are concrete.";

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
  let descriptionBlocks: DescriptionBlock[] =
    location.slug === "seneca-sc"
      ? SENECA_BLOCKS.map((text) => ({ kind: "paragraph", text }))
      : splitDescription(location.description);
  if (location.slug === "anderson-sc") {
    const rowsBlock = ANDERSON_ROWS;
    // The rows block carries the Readiness Review's limit sentence and
    // the credit/travel/no-retainer closing line itself, so the
    // splitter's own paragraphs for them are dropped (fff38f5 review:
    // each rendered twice).
    const andersonReplaced = (block: DescriptionBlock) =>
      block.kind === "prices" ||
      (block.kind === "paragraph" &&
        (block.text.startsWith("The fixed prices run") ||
          block.text.startsWith("What the review does not do is promise") ||
          block.text.startsWith(
            "Up to the full assessment fee is credited",
          )));
    const insertAt = descriptionBlocks.findIndex(andersonReplaced);
    descriptionBlocks = descriptionBlocks.filter(
      (block) => !andersonReplaced(block),
    );
    descriptionBlocks.splice(
      insertAt === -1 ? descriptionBlocks.length : insertAt,
      0,
      rowsBlock,
    );
    // the structured block replaces the price region; keep page order by
    // re-inserting at the first price position
    const firstPrice = descriptionBlocks.findIndex(
      (block) => block.kind === "rows",
    );
    const rowsIdx = descriptionBlocks.indexOf(rowsBlock);
    if (firstPrice !== rowsIdx && firstPrice >= 0) {
      descriptionBlocks.splice(rowsIdx, 1);
      descriptionBlocks.splice(firstPrice, 0, rowsBlock);
    }
  }
  if (location.slug === "greenville-sc") {
    const rowsBlock = GREENVILLE_ROWS;
    descriptionBlocks = descriptionBlocks.flatMap((block) => {
      if (block.kind !== "prices") return [block];
      return [
        { kind: "paragraph", text: GREENVILLE_LEAD } as DescriptionBlock,
        rowsBlock,
      ];
    });
    // any prose sentences swallowed into the old price region stay
    // ahead of the rows via GREENVILLE_LEAD above.
  }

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
                "Services include",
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
          ) : block.kind === "prices" ? (
            <ul className="price-list" key={index}>
              {block.items.map((item) => (
                <li key={item.slice(0, 32)}>{item}</li>
              ))}
            </ul>
          ) : (
            <div className="price-rows" key={index}>
              {block.lead ? (
                <p className="theme-copy">{block.lead}</p>
              ) : null}
              <ul className="price-list">
                {block.rows.map((row) => (
                  <li key={row.name ?? row.text.slice(0, 32)}>
                    {row.name ? (
                      <span className="price-row-line">
                        <strong>{row.name}</strong> — {row.text}
                      </span>
                    ) : (
                      row.text
                    )}
                    {row.detail ? <p className="theme-copy">{row.detail}</p> : null}
                    {row.detailList ? (
                      <ul className="price-evidence">
                        {row.detailList.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    ) : null}
                    {row.limit ? (
                      <p className="theme-copy price-limit">{row.limit}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
              {block.closing ? (
                <p className="theme-copy price-closing">{block.closing}</p>
              ) : null}
            </div>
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
