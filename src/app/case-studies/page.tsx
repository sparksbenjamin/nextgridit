import { JsonLd } from "@/components/content/JsonLd";
import { IconArrowRight, IconCheck } from "@tabler/icons-react";
import { BookingLink } from "@/components/content/BookingLink";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { PageIntro } from "@/components/content/PageIntro";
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
    <div className="page-shell container">
      <JsonLd id="case-studies-breadcrumb-schema" data={breadcrumbSchema} />
      {/* R-524: the hub declared Home / Case Studies and rendered no trail. */}
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Case Studies</span>
      </nav>
      <JsonLd id="case-studies-collection-schema" data={collectionSchema} />
      <PageIntro
        eyebrow="From the project files"
        title="Real problems."
        accent="Clearer outcomes."
        description="A look at the infrastructure, access, and security challenges NextGridIT helps resolve. These client examples are sanitized to protect private environments. The NextGrid Labs engineering case study is a public test record, not a client engagement."
      >
        <BookingLink />
      </PageIntro>
      {/* R-382: visible card index. Each card links to its study page; the
          inline sections below keep their #slug ids so existing deep links
          still land. */}
      <nav aria-label="Case studies" className="grid gap-6 sm:grid-cols-2">
        {caseStudies.map((study, index) => (
          <Link
            key={study.slug}
            href={`/case-studies/${study.slug}/`}
            className="case-study-card glass-panel border border-[var(--border)] p-8 hover:border-[var(--border-strong)]"
            data-case-study-card={study.slug}
          >
            <p className="eyebrow mb-3">
              {study.kind === "engineering"
                ? "NextGrid Labs engineering case study"
                : `Project ${String(index + 1).padStart(2, "0")} / Sanitized client example`}
            </p>
            <h2 className="theme-heading mb-4 text-xl font-bold">
              {study.title}
            </h2>
            <span className="text-link">
              Read the case study
              <IconArrowRight size={17} aria-hidden="true" />
            </span>
          </Link>
        ))}
      </nav>
      {caseStudies.map((study, index) => (
        <section id={study.slug} className="detail-section" key={study.slug}>
          <p className="eyebrow mb-3">
            {study.kind === "engineering"
              ? "NextGrid Labs engineering case study"
              : `Project ${String(index + 1).padStart(2, "0")} / Sanitized client example`}
          </p>
          <h2 className="mb-8 max-w-3xl">{study.title}</h2>
          <div className="detail-columns">
            <div>
              <h3 className="mb-3 text-lg">
                {study.kind === "engineering" ? "The question" : "The challenge"}
              </h3>
              <p className="theme-copy mb-6">{study.challenge}</p>
              <h3 className="mb-3 text-lg">
                {study.kind === "engineering" ? "The test" : "The work"}
              </h3>
              <p className="theme-copy">{study.approach}</p>
            </div>
            <aside className="detail-outcomes">
              <h3 className="mb-5 text-lg">
                {study.kind === "engineering"
                  ? "What it demonstrated"
                  : "What changed"}
              </h3>
              <ul className="check-list text-sm">
                {study.outcomes.map((item) => (
                  <li key={item}>
                    <IconCheck size={18} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
          {study.limits?.length ? (
            <div className="mt-8">
              <h3 className="mb-3 text-lg">What it does not show</h3>
              <ul className="plain-list">
                {study.limits.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {study.sources?.length ? (
            <div className="mt-6">
              <h3 className="mb-3 text-lg">Sources</h3>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {study.sources.map((source) => (
                  <a
                    key={source.href}
                    href={source.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link"
                  >
                    {source.label}
                    <IconArrowRight size={15} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          ) : null}
          <nav
            className="mt-6 flex flex-wrap gap-x-6 gap-y-2"
            aria-label="Related services and areas"
          >
            {study.relatedLinks.map((link) => (
              <Link key={link.path} href={link.path} className="text-link">
                {link.label}
                <IconArrowRight size={15} aria-hidden="true" />
              </Link>
            ))}
          </nav>
        </section>
      ))}
      <ProjectCTA title="Have a similar challenge?" />
    </div>
  );
}
