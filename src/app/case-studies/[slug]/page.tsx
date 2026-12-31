import { JsonLd } from "@/components/content/JsonLd";
import { IconArrowRight, IconCheck } from "@tabler/icons-react";
import { BriefLink } from "@/components/content/BriefLink";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { caseStudies } from "@/lib/site-data";

export const dynamic = "force-static";
export const dynamicParams = false;

type Params = { slug: string };

export function generateStaticParams() {
  return caseStudies.map((study) => ({ slug: study.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const study = caseStudies.find((entry) => entry.slug === slug);
  if (!study) return {};

  return createMetadata({
    title: study.title,
    description: study.metaDescription ?? study.challenge,
    path: `/case-studies/${study.slug}/`,
  });
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const study = caseStudies.find((entry) => entry.slug === slug);
  if (!study) notFound();

  const index = caseStudies.findIndex((entry) => entry.slug === study.slug);
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Case Studies", path: "/case-studies/" },
    { name: study.title, path: `/case-studies/${study.slug}/` },
  ]);

  return (
    <>
      <JsonLd id="case-study-breadcrumb-schema" data={breadcrumbSchema} />
      {/* Batch 3b: the shared opening band — H1 and the study's own
          challenge sentence unchanged. */}
      <OpeningBand
        eyebrow={
          study.kind === "engineering"
            ? "NextGrid Labs engineering case study"
            : `Project ${String(index + 1).padStart(2, "0")} / Sanitized client example`
        }
        title={study.title}
        headline={study.challenge}
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/case-studies/">Case Studies</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{study.title}</span>
          </nav>
        }
      >
        <BriefLink className="style-button style-button-primary" />
      </OpeningBand>
      <div className="page-shell container">
      <section className="detail-section">
        <div className="detail-columns">
          <div>
            <h2 className="mb-3 text-lg">
              {study.kind === "engineering" ? "The test" : "The work"}
            </h2>
            <p className="theme-copy">{study.approach}</p>
          </div>
          <aside className="detail-outcomes">
            <h2 className="mb-5 text-lg">
              {study.kind === "engineering"
                ? "What it demonstrated"
                : "What changed"}
            </h2>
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
            <h2 className="mb-3 text-lg">What it does not show</h2>
            <ul className="plain-list">
              {study.limits.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {study.sources?.length ? (
          <div className="mt-6">
            <h2 className="mb-3 text-lg">Sources</h2>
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
      <div className="mt-10">
        <Link href="/case-studies/" className="text-link">
          All case studies
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <ProjectCTA title="Have a similar challenge?" />
    </div>
    </>
  );
}
