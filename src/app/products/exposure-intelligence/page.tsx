import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight, IconMail } from "@tabler/icons-react";
import { PageIntro } from "@/components/content/PageIntro";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";

export const metadata: Metadata = createMetadata({
  title: "Exposure Intelligence — In Development",
  description:
    "Exposure Intelligence is a hosted SaaS from NextGridIT, in development and not available today. No date yet.",
  path: "/products/exposure-intelligence/",
});

export default function ExposureIntelligencePage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
    { name: "Exposure Intelligence", path: "/products/exposure-intelligence/" },
  ]);
  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url: `${siteConfig.url}/products/exposure-intelligence/`,
    name: "Exposure Intelligence — In Development",
    description:
      "A hosted SaaS from NextGridIT, in development and not available today. No date yet.",
  };

  return (
    <div className="page-shell container">
      <JsonLd id="exposure-intelligence-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="exposure-intelligence-page-schema" data={webPageSchema} />
      <PageIntro
        eyebrow="In development"
        title="Exposure"
        accent="Intelligence."
        description="In development. Not available yet; no date announced."
      >
        <a
          className="button-primary"
          href={`mailto:${siteConfig.email}?subject=${encodeURIComponent(
            "Exposure Intelligence question",
          )}`}
        >
          <IconMail size={18} aria-hidden="true" />
          Ask about Exposure Intelligence
        </a>
      </PageIntro>
      <section className="detail-section">
        <p className="theme-copy max-w-prose">
          Exposure Intelligence is the single dashboard for your
          organization&apos;s public exposure. It shows what exists, what each
          thing is, who owns it, what should be scanned and how, what our checks
          found, what changed, and what to fix first. It is not a vulnerability
          scanner: it tells you where to point the scanner you already own. It
          is in development — there is nothing to buy and nothing to try yet.
        </p>
        <p className="theme-copy max-w-prose">
          It is a hosted SaaS from NextGridIT, separate from the free and
          open-source Aegis WAF.
        </p>
        <p className="theme-copy max-w-prose">
          If public exposure is the problem you need to see clearly, email us
          about Exposure Intelligence.
        </p>
        <p className="form-note">
          Status: in development. No date yet. Scope and pricing are not final.
        </p>
        <Link href="/products/" className="text-link">
          All NextGridIT products
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
