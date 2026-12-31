import { JsonLd } from "@/components/content/JsonLd";
import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import {
  createBreadcrumbSchema,
  createCollectionPageSchema,
  createMetadata,
} from "@/lib/seo";
import { getService, locations } from "@/lib/site-data";

export const metadata = createMetadata({
  title: "Service Areas in Upstate SC",
  description:
    "NextGridIT service areas across Greenville, Spartanburg, Anderson, Pickens and Oconee counties in South Carolina, through remote and scoped on-site work.",
  path: "/service-areas/",
});

export default function ServiceAreasPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Service Areas", path: "/service-areas/" },
  ]);
  const collectionSchema = createCollectionPageSchema({
    name: "NextGridIT Service Areas",
    description:
      "Primary local service coverage across Greenville, Spartanburg, Anderson, Pickens, and Oconee counties, South Carolina, through remote and scoped on-site work from Seneca.",
    path: "/service-areas/",
    items: locations.map((location) => ({
      name: `${location.city}, South Carolina`,
      description: location.summary,
      path: `/service-areas/${location.slug}/`,
    })),
  });

  return (
    <>
          <OpeningBand
        eyebrow="Local knowledge. Practical support."
        title="Service areas in Upstate SC."
        headline="Based in Seneca, with remote and scoped on-site work across Greenville, Spartanburg, Anderson, Pickens, and Oconee counties. Remote support and travel are available when the project calls for them."
        buttonLabel="Send a project brief"
        buttonHref="/contact/#brief"
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Service Areas</span>
          </nav>
        }
      />
<div className="page-shell container">
      <JsonLd id="service-areas-breadcrumb-schema" data={breadcrumbSchema} />
      {/* R-515: visible counterpart to the BreadcrumbList — the R-454 markup. */}
<JsonLd id="service-areas-collection-schema" data={collectionSchema} />
      {/* Batch 3a round 1: the shared opening band — H1 and intro
          words unchanged. */}
      <div className="resource-grid">
        {locations.map((location) => (
          <article key={location.slug} className="resource-card">
            <p className="eyebrow">{location.county}</p>
            <h2>
              <Link href={`/service-areas/${location.slug}/`}>
                {location.city}, SC
              </Link>
            </h2>
            <p>{location.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {location.relatedServices
                .slice(0, 3)
                .map(getService)
                .filter((service) => service !== undefined)
                .map((service) => (
                  <Link
                    className="theme-chip px-3 py-1 text-xs"
                    key={service.slug}
                    href={`/services/${service.slug}/`}
                  >
                    {service.shortLabel}
                  </Link>
                ))}
            </div>
            <Link
              href={`/service-areas/${location.slug}/`}
              className="text-link mt-3"
            >
              Explore local services
              <IconArrowRight size={17} aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>
      <p className="mt-8 text-sm" style={{ color: "var(--muted)" }}>
        Planning work in Greenville County?{" "}
        <Link href="/service-areas/greenville-sc/" className="text-link">
          See the Greenville service area
        </Link>{" "}
        for county context, local project types, and common questions.
      </p>
      <ProjectCTA
        title="Planning work in the Upstate—or beyond?"
        description="Share your location, timeline, and the systems involved. We will help you determine the right approach for the project."
      />
    </div>
    </>
  );
}
