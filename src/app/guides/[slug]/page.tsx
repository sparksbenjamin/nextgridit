import { ReadingContents } from "@/components/content/ReadingContents";
import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { notFound } from "next/navigation";
import { MarkdownContent } from "@/components/content/MarkdownContent";
import {
  formatGuideDate,
  getAllGuides,
  getGuideBySlug,
  getRelatedGuides,
} from "@/lib/guides";
import {
  createArticleSchema,
  createBreadcrumbSchema,
  createMetadata,
} from "@/lib/seo";

export const dynamic = "force-static";
export const dynamicParams = false;

type Params = {
  slug: string;
};

export function generateStaticParams() {
  return getAllGuides().map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);

  if (!guide) {
    return {};
  }

  return createMetadata({
    title: guide.metaTitle ?? guide.title,
    description: guide.metaDescription ?? guide.summary,
    path: `/guides/${guide.slug}/`,
    article: {
      publishedTime: guide.publishedAt,
      modifiedTime: guide.updatedAt ?? guide.publishedAt,
      tags: guide.tags,
    },
    socialImage: {
      url: `/og/guides/${guide.slug}.png`,
      alt: guide.title,
    },
  });
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);

  if (!guide) {
    notFound();
  }

  const relatedGuides = getRelatedGuides(guide.slug);
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides/" },
    { name: guide.title, path: `/guides/${guide.slug}/` },
  ]);
  const articleSchema = createArticleSchema({
    title: guide.title,
    description: guide.metaDescription ?? guide.summary,
    path: `/guides/${guide.slug}/`,
    datePublished: guide.publishedAt,
    dateModified: guide.updatedAt ?? guide.publishedAt,
    keywords: guide.tags,
  });

  return (
    <div className="page-shell container mx-auto min-h-[70vh] px-4 py-24">
      <JsonLd id={`guide-breadcrumb-${guide.slug}`} data={breadcrumbSchema} />
      {/* R-512: visible counterpart to the BreadcrumbList — same R-454 markup. */}
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/guides/">Guides</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{guide.title}</span>
      </nav>
      <JsonLd id={`guide-article-${guide.slug}`} data={articleSchema} />

      <div className="page-intro break-words">
        {guide.eyebrow ? (
          <p className="theme-accent-strong mb-4 break-words text-sm font-mono uppercase tracking-[0.12em] sm:tracking-[0.3em]">
            {guide.eyebrow}
          </p>
        ) : null}
        <h1 className="theme-heading mb-6">{guide.title}</h1>
        <div className="theme-rule mb-6 w-16" />
        <p className="theme-copy max-w-3xl text-lg leading-relaxed">
          {guide.summary}
        </p>
        <div className="theme-soft mt-6 flex flex-wrap gap-4 font-mono text-xs uppercase tracking-[0.18em]">
          <span>By NextGridIT</span>
          <span>Published {formatGuideDate(guide.publishedAt)}</span>
          <span>{guide.readingTimeMinutes} min read</span>
          {guide.updatedAt ? (
            <span>Updated {formatGuideDate(guide.updatedAt)}</span>
          ) : null}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {guide.tags.map((tag) => (
            <span key={tag} className="theme-chip px-4 py-2 text-sm">
              {tag}
            </span>
          ))}
        </div>
      </div>

      <section className="reading-layout">
        <ReadingContents headings={guide.headings} title="In this guide" label="Guide sections — compact" mobile />
        <article className="glass-panel break-words border border-[var(--border)] p-8">
          <MarkdownContent content={guide.content} />
          {/* R-380: every guide article keeps an in-body route to the brief
              form. The destination is the anchored #brief panel so the CTA
              lands on the form itself, not the top of /contact/. */}
          <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--border)] pt-6">
            <span className="theme-soft font-mono text-xs uppercase tracking-[0.18em]">
              Next step
            </span>
            <Link href="/contact/#brief" className="text-link">
              Send project details
              <IconArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </article>

        <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
          <ReadingContents headings={guide.headings} title="In this guide" label="Guide sections" />

          <section className="glass-panel border border-[var(--border)] p-8">
            <h2 className="theme-heading mb-4  text-xl font-bold">
              Related pages
            </h2>
            <div className="grid gap-4">
              <Link
                href="/services/network-wifi/"
                className="block rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-4 text-sm theme-copy hover:border-[var(--border-strong)]"
              >
                Network and Wi-Fi Services
              </Link>
              <Link
                href="/local-first/"
                className="block rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-4 text-sm theme-copy hover:border-[var(--border-strong)]"
              >
                Local-First Systems
              </Link>
              <Link
                href="/compliance/"
                className="block rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-4 text-sm theme-copy hover:border-[var(--border-strong)]"
              >
                Compliance and Frameworks
              </Link>
              <Link
                href="/service-areas/seneca-sc/"
                className="block rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-4 text-sm theme-copy hover:border-[var(--border-strong)]"
              >
                IT Services in Seneca, SC
              </Link>
              <Link
                href="/contact/#brief"
                className="block rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-4 text-sm theme-copy hover:border-[var(--border-strong)]"
              >
                Contact NextGridIT
              </Link>
            </div>
          </section>

          {relatedGuides.length > 0 ? (
            <section className="glass-panel border border-[var(--border)] p-8">
              <h2 className="theme-heading mb-4  text-xl font-bold">
                More guides
              </h2>
              <div className="space-y-4">
                {relatedGuides.map((relatedGuide) => (
                  <Link
                    key={relatedGuide.slug}
                    href={`/guides/${relatedGuide.slug}/`}
                    className="block rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] p-5 hover:border-[var(--border-strong)]"
                  >
                    <h3 className="theme-heading mb-2  text-lg font-bold">
                      {relatedGuide.title}
                    </h3>
                    <p className="theme-copy text-sm leading-relaxed">
                      {relatedGuide.summary}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </aside>
      </section>
      <div className="mt-10">
        <Link href="/guides/" className="text-link">
          All guides
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
