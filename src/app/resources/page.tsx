import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight, IconDownload } from "@tabler/icons-react";
import { JsonLd } from "@/components/content/JsonLd";
import { PageIntro } from "@/components/content/PageIntro";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { getAllGuides } from "@/lib/guides";
import { getAllPolicies } from "@/lib/policies";
import {
  createBreadcrumbSchema,
  createCollectionPageSchema,
  createMetadata,
} from "@/lib/seo";

export const dynamic = "force-static";

const title = "Resources for small business IT";
const description =
  "Policy documents, field guides, and technology references published by NextGridIT for small businesses and the people who run their systems.";

export const metadata: Metadata = createMetadata({
  title,
  description,
  path: "/resources/",
});

const kitPath = "/resources/policy-starter-kit/";
const kitTitle = "Small Business IT Policy Starter Kit";
const kitDescription =
  "Practical AI, device, password, vendor access, offboarding, and MSP transition policy documents for small businesses.";
const technologiesPath = "/technologies/";
const technologiesTitle = "Technology expertise";
const technologiesDescription =
  "See the platforms, infrastructure, and system types commonly involved in NextGridIT projects.";

export default function ResourcesPage() {
  const guides = getAllGuides();
  const policies = getAllPolicies();

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Resources", path: "/resources/" },
  ]);


  const collectionSchema = createCollectionPageSchema({
    name: title,
    description,
    path: "/resources/",
    items: [
      {
        name: kitTitle,
        description: kitDescription,
        path: kitPath,
      },
      ...guides.map((guide) => ({
        name: guide.title,
        description: guide.summary,
        path: `/guides/${guide.slug}/`,
      })),
    ],
  });

  return (
    <div className="page-shell container">
      <JsonLd id="resources-breadcrumb-schema" data={breadcrumbSchema} />
      {/* R-512: visible counterpart to the BreadcrumbList — same R-454 markup. */}
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Resources</span>
      </nav>
      <JsonLd id="resources-collection-schema" data={collectionSchema} />
      <PageIntro
        eyebrow="Resources"
        title="Practical material you"
        accent="can put to work."
        description={description}
      />

      <section aria-label="Policy starter kit" className="detail-section">
        <p className="eyebrow">Start here</p>
        <h2>{kitTitle}</h2>
        <p className="theme-copy max-w-prose mt-3">{kitDescription}</p>
        <p className="resource-meta mt-3">
          {/* R-159: the kit ships PDFs; "and an editable copy" promised an asset
              that does not exist. State only the deliverable that is there. */}
          {policies.length} policy documents, each with a PDF
        </p>
        <div className="intro-actions">
          <Link className="button-primary" href={kitPath}>
            Open the policy starter kit
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link
            className="text-link"
            href={kitPath}
            aria-label={`${kitTitle} — policy documents`}
          >
            <IconDownload size={16} aria-hidden="true" />
            Policy documents
          </Link>
        </div>
      </section>

      <section aria-label="Guides and field notes" className="detail-section">
        <p className="eyebrow">Guides &amp; field notes</p>
        <h2>Write-ups on the details that keep systems dependable.</h2>
        <div className="resource-grid">
          {guides.map((guide) => (
            <article className="resource-card" key={guide.slug}>
              <div className="resource-meta">
                <span>{guide.readingTimeMinutes} min read</span>
              </div>
              <h3>
                <Link href={`/guides/${guide.slug}/`}>{guide.title}</Link>
              </h3>
              <p>{guide.summary}</p>
              <Link className="text-link mt-3" href={`/guides/${guide.slug}/`}>
                Read the guide
                <IconArrowRight size={17} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
        {/* R-338: the hub that indexes these articles was unreachable from the
            resources index; mirror the technology section's browse link. */}
        <Link className="text-link mt-3" href="/guides/">
          Browse all guides
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>

      <section aria-label="This Week's Fix List" className="detail-section">
        <p className="eyebrow">Weekly</p>
        <h2>This Week&rsquo;s Fix List</h2>
        <p className="theme-copy max-w-prose mt-3">
          A weekly list of what a small office should patch, cut from
          CISA&rsquo;s exploited-vulnerability catalog: what to patch, how to
          tell if it is yours, and how long it takes.
        </p>
        <Link className="text-link mt-3" href="/fix-list/">
          Read this week&rsquo;s list
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>

      <section aria-label="Technology reference" className="detail-section">
        <p className="eyebrow">Technology reference</p>
        <h2>{technologiesTitle}</h2>
        <p className="theme-copy max-w-prose mt-3">
          {technologiesDescription}
        </p>
        <Link className="text-link mt-3" href={technologiesPath}>
          Browse technology expertise
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>

      <section aria-label="Published research" className="detail-section">
        <p className="eyebrow">Research</p>
        <h2>Published research</h2>
        <p className="theme-copy max-w-prose mt-3">
          Exploit Detections — detection and mitigation research for
          defenders: a v1.0.0 detection package plus published methodology,
          gaps and mitigations with limitations stated.
        </p>
        <Link className="text-link mt-3" href="/products/exploit-detections/">
          Read the research
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>

      <ProjectCTA title="Need help applying any of this?" />
    </div>
  );
}
