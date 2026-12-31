import type { Metadata } from "next";
import { EditionArchive, EditionBody } from "@/components/fix-list/EditionBody";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { JsonLd } from "@/components/content/JsonLd";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import {
  getFixListEditions,
  getLatestFixListEdition,
} from "@/lib/fix-list";

// This Week's Fix List — the hub. SEO ruling (2026-12-28): indexable,
// always shows the current edition so the recurring "what should a small
// office patch this week" intent is answered at the URL people land on,
// plus the archive. latest.json and feed.xml are not HTML pages and stay
// out of the sitemap.
export const metadata: Metadata = createMetadata({
  title: "This Week's Fix List",
  description:
    "Three fixes a small office should make this week, cut from CISA's exploited-vulnerability list: what to patch, how to tell if it is yours, and how long it takes.",
  path: "/fix-list/",
});

export default function FixListHubPage() {
  const editions = getFixListEditions();
  const latest = getLatestFixListEdition();

  if (!latest) {
    // The hub itself always exists; this only happens before the first
    // edition lands (a skipped week gets no edition URL at all — SEO
    // ruling 3 — and the hub says why, not a stub page).
    return null;
  }

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "This Week's Fix List", path: "/fix-list/" },
  ]);

  return (
    <>
      <JsonLd id="fix-list-breadcrumbs" data={breadcrumbSchema} />
      <EditionBody edition={latest} undatedH1 />
      <div className="page-shell container">
        <EditionArchive editions={editions} current={latest.editionDate} />
        {/* Follow-up item 2: the closing band sits INSIDE the
          container, 64px after the archive. */}
        <ProjectCTA />
      </div>
    </>
  );
}
