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
    "Exposure Intelligence is a hosted SaaS from NextGridIT, separate from the free and open-source Aegis WAF. It is in development and not available today.",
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
      "A hosted SaaS from NextGridIT, in development and not available today.",
  };

  return (
    <div className="page-shell container">
      <JsonLd id="exposure-intelligence-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="exposure-intelligence-page-schema" data={webPageSchema} />
      <PageIntro
        eyebrow="In development"
        title="Exposure"
        accent="Intelligence."
        description="Not available yet."
      />
      <section className="detail-section">
        <p className="theme-copy max-w-prose">
          We are building Exposure Intelligence, a hosted SaaS from NextGridIT
          — separate from Aegis WAF, our free and open-source firewall. It is
          in development and not available today: there is nothing to buy and
          nothing to try yet.
        </p>
        <p className="theme-copy max-w-prose">
          If the problem it targets sounds like yours, join the interest list.
          We will tell you when early access opens, and nothing else.
        </p>
        <div className="project-cta-actions">
          <a
            className="button-primary"
            href={`mailto:${siteConfig.email}?subject=${encodeURIComponent(
              "Exposure Intelligence interest list",
            )}`}
          >
            <IconMail size={18} aria-hidden="true" />
            Join the interest list
          </a>
          <p className="form-note">No spam. One email when it opens.</p>
        </div>
        <p className="form-note">
          Status: in development. Scope and pricing are not final.
        </p>
        <Link href="/products/" className="text-link">
          All NextGridIT products
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
