import { JsonLd } from "@/components/content/JsonLd";
import { IconArrowRight } from "@tabler/icons-react";
import { BriefLink } from "@/components/content/BriefLink";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import Link from "next/link";
import {
  createBreadcrumbSchema,
  createCollectionPageSchema,
  createMetadata,
} from "@/lib/seo";
import { caseStudies } from "@/lib/site-data";

export const metadata = createMetadata({
  title: "Case Studies",
  description:
    "Representative examples of the kinds of infrastructure, cloud, camera, and security outcomes NextGridIT works toward.",
  path: "/case-studies/",
  socialImage: {
    url: "/og/case-studies.png",
    alt: "NextGridIT case studies — work in the field, written up plainly",
  },
});

export default function CaseStudiesPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Case Studies", path: "/case-studies/" },
  ]);
  // R-382: the hub is a collection of four studies, each now with its own page.
  // numberOfItems comes from the same array the cards render, so the schema
  // cannot drift from the visible count.
  const collectionSchema = createCollectionPageSchema({
    name: "NextGridIT Case Studies",
    description:
      "Representative examples of the kinds of infrastructure, cloud, camera, and security outcomes NextGridIT works toward.",
    path: "/case-studies/",
    items: caseStudies.map((study) => ({
      name: study.title,
      description: study.challenge,
      path: `/case-studies/${study.slug}/`,
    })),
  });

  return (
    <>
      <JsonLd id="case-studies-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="case-studies-collection-schema" data={collectionSchema} />
      {/* Batch 2: the shared dark opening band (H1 unchanged); the body
          is the hub opening line, PAGE COPY verbatim — its last sentence
          is the standing case-study honesty line and stays visible. */}
      <OpeningBand
        eyebrow="From the project files"
        title="Real problems. Clearer outcomes."
        headline="Four sanitized engagements, written up the same way each time."
        body="Four sanitized engagements, written up the same way each time: the situation, what was done, what the handover looked like. Synthetic or sanitized fixtures, at the revision stated, with the observed outcome recorded."
        buttonLabel="Bring your problem"
        buttonHref="/contact/#brief"
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Case Studies</span>
          </nav>
        }
      >
        <BriefLink />
      </OpeningBand>
      <div className="page-shell container">
      {/* Batch 2: a true index — title, one-line summary, the study's own
          first outcome line verbatim, and a link to the detail page. The
          full bodies live on the detail pages only. Each card keeps the
          #slug id so existing deep links still land. */}
      <nav aria-label="Case studies" className="case-study-index">
        {caseStudies.map((study, index) => (
          <Link
            key={study.slug}
            id={study.slug}
            href={`/case-studies/${study.slug}/`}
            className="case-study-card case-study-row"
            data-case-study-card={study.slug}
          >
            <p className="eyebrow">
              {study.kind === "engineering"
                ? "NextGrid Labs engineering case study"
                : `Project ${String(index + 1).padStart(2, "0")} / Sanitized client example`}
            </p>
            <h2 className="theme-heading">{study.title}</h2>
            <p className="case-study-summary">{study.challenge}</p>
            <p className="case-study-outcome">{study.outcomes[0]}</p>
            <span className="text-link">
              Read the full case study
              <IconArrowRight size={17} aria-hidden="true" />
            </span>
          </Link>
        ))}
      </nav>
      <ProjectCTA title="Have a similar challenge?" />
      </div>
    </>
  );
}
