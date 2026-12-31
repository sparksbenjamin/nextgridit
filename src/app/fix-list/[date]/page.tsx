import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { EditionArchive, EditionBody } from "@/components/fix-list/EditionBody";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { JsonLd } from "@/components/content/JsonLd";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import {
  formatFixListDate,
  getFixListEdition,
  getFixListEditions,
} from "@/lib/fix-list";

// One edition per week, dated by its Wednesday publish date. Every page
// is built from one data file in content/fix-list/ — a normal week is a
// new data file and no new code. params is a Promise in this Next version;
// await it in both the page and generateMetadata.
type Params = { date: string };

export function generateStaticParams(): Params[] {
  return getFixListEditions().map((edition) => ({
    date: edition.editionDate,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { date } = await params;
  const edition = getFixListEdition(date);
  if (!edition) {
    return createMetadata({
      title: "This Week's Fix List",
      description: "A weekly list of what a small office should patch.",
      path: `/fix-list/${date}/`,
    });
  }
  const quiet = edition.quietWeek
    ? "A quiet week: CISA added nothing a small office runs."
    : "What a small office should patch this week, cut from CISA's exploited-vulnerability list.";
  return createMetadata({
    title: `This Week's Fix List — ${formatFixListDate(edition.editionDate)}`,
    description: `${quiet} What to patch, how to tell if it is yours, and how long it takes.`,
    path: `/fix-list/${edition.editionDate}/`,
  });
}

export default async function FixListEditionPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { date } = await params;
  const edition = getFixListEdition(date);
  if (!edition) {
    notFound();
  }

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "This Week's Fix List", path: "/fix-list/" },
    { name: formatFixListDate(edition.editionDate), path: `/fix-list/${edition.editionDate}/` },
  ]);

  return (
    <>
      <JsonLd id="fix-list-edition-breadcrumbs" data={breadcrumbSchema} />
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link className="text-link" href="/fix-list/">
          All editions
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </nav>
      <EditionBody edition={edition} />
      <div className="page-shell container">
        <EditionArchive editions={getFixListEditions()} current={edition.editionDate} />
      </div>
      {/* Batch 3b round 1, item 3: the standard closing band, existing
          words only. */}
      <ProjectCTA />
    </>
  );
}
