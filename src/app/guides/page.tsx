import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { formatGuideDate, getAllGuides } from "@/lib/guides";
import {
  createBreadcrumbSchema,
  createCollectionPageSchema,
  createMetadata,
} from "@/lib/seo";

export const dynamic = "force-static";

const title = "Guides and Field Notes";
const description =
  "Practical write-ups from NextGridIT on local-first networking, DNS, security baselines, and the infrastructure details that keep environments stable.";

export const metadata: Metadata = createMetadata({
  title,
  description,
  path: "/guides/",
  socialImage: {
    url: "/og/guides.png",
    alt: "NextGridIT guides and field notes — plain-language answers to security and IT questions",
  },
});

export default function GuidesPage() {
  const guides = getAllGuides();
  const featuredGuide = guides[0];
  const additionalGuides = guides.slice(1);

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides/" },
  ]);

  const collectionSchema = createCollectionPageSchema({
    name: title,
    description,
    path: "/guides/",
    items: guides.map((guide) => ({
      name: guide.title,
      description: guide.summary,
      path: `/guides/${guide.slug}/`,
    })),
  });

  return (
    <>
      <JsonLd id="guides-breadcrumb-schema" data={breadcrumbSchema} />
      {/* R-512: visible counterpart to the BreadcrumbList — same R-454 markup. */}
<JsonLd id="guides-collection-schema" data={collectionSchema} />
      {/* Batch 3: the shared opening band — H1 and intro words
          unchanged. */}
      <OpeningBand
        eyebrow="Guides & field notes"
        title="A clearer view of your technology."
        headline="Practical explanations of security, infrastructure, and the operational details that make business technology more dependable."
        buttonLabel="Send a project brief"
        buttonHref="/contact/#brief"
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Guides</span>
          </nav>
        }
      />
      <div className="page-shell container">
      {featuredGuide && (
        <ul className="featured-guide-list" role="list">
        <li role="listitem">
        <article className="featured-guide">
          <div>
            <p className="eyebrow">Start here</p>
            <p className="resource-meta mt-3">
              {featuredGuide.readingTimeMinutes} min read
            </p>
          </div>
          <div>
            <h2>{featuredGuide.title}</h2>
            <p className="max-w-prose">{featuredGuide.summary}</p>
            <Link
              className="text-link mt-3"
              href={`/guides/${featuredGuide.slug}/`}
            >
              Read the guide
              <IconArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </article>
        </li>
        </ul>
      )}
      <section aria-label="All guides">
        <ul className="resource-grid" role="list">
        {additionalGuides.map((guide) => (
          <li key={guide.slug} role="listitem">
          <article className="resource-card">
            <div className="resource-meta">
              <span>{formatGuideDate(guide.publishedAt)}</span>
              <span>{guide.readingTimeMinutes} min read</span>
            </div>
            <h2>
              <Link href={`/guides/${guide.slug}/`}>{guide.title}</Link>
            </h2>
            <p>{guide.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {guide.tags.map((tag) => (
                <span className="theme-chip px-2 py-1 text-xs" key={tag}>
                  {tag}
                </span>
              ))}
            </div>
            <Link className="text-link mt-3" href={`/guides/${guide.slug}/`}>
              Read the guide
              <IconArrowRight size={17} aria-hidden="true" />
            </Link>
          </article>
          </li>
        ))}
        </ul>
      </section>
      <p className="mt-8">
        Looking for the full library?{" "}
        <Link href="/resources/" className="text-link">
          All resources
        </Link>
      </p>
      <ProjectCTA title="Ready to put the ideas into practice?" />
    </div>
    </>
  );
}
