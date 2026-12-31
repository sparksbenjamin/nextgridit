import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight, IconMail } from "@tabler/icons-react";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { BandFacts } from "@/components/site-style/BandFacts";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";
import { Breadcrumbs } from "@/components/content/Breadcrumbs";

export const metadata: Metadata = createMetadata({
  title: "Exposure Intelligence — In Development",
  description:
    "Exposure Intelligence is a hosted SaaS from NextGridIT, in development and not available today. No date yet.",
  path: "/products/exposure-intelligence/",
});

export default function ExposureIntelligencePage() {
  const breadcrumb = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
    { name: "Exposure Intelligence", path: "/products/exposure-intelligence/" },
  ];
  const breadcrumbSchema = createBreadcrumbSchema(breadcrumb);
  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url: `${siteConfig.url}/products/exposure-intelligence/`,
    name: "Exposure Intelligence — In Development",
    description:
      "A hosted SaaS from NextGridIT, in development and not available today. No date yet.",
  };

  return (
    <>
      <OpeningBand
        eyebrow="In development"
        title="Exposure Intelligence."
        headline="In development. Not available yet; no date announced."
        breadcrumb={<Breadcrumbs items={breadcrumb} />}
        drawing={<BandFacts rows={[["Status", "In development, not available"], ["Release date", "None announced"]]} />}
      >
          <div className="style-band-actions">
        <a
                  className="style-button style-button-primary"
                  href={`mailto:${siteConfig.email}?subject=${encodeURIComponent(
                    "Exposure Intelligence question",
                  )}`}
                >
                  <IconMail size={18} aria-hidden="true" />
                  Ask about Exposure Intelligence
                </a>
                <Link className="text-link" href="/contact/#brief">
                  Contact NextGridIT
                  <IconArrowRight size={18} aria-hidden="true" />
                </Link>
          </div>
        </OpeningBand>
    <div className="page-shell container">
      <JsonLd id="exposure-intelligence-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="exposure-intelligence-page-schema" data={webPageSchema} />

      <section className="detail-section">
                  <p className="theme-copy max-w-prose">
          Exposure Intelligence is the single dashboard for your
          organization&apos;s public exposure. It shows what exists, what each
          thing is, who owns it, what should be scanned and how, what our checks
          found, what changed, and what to fix first.</p>
      <p className="theme-copy max-w-prose">
        It is not a vulnerability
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
      <section className="detail-section" id="explainer">
        <h2>Planned design, explained.</h2>
        <p className="product-status">IN DEVELOPMENT — NOT AVAILABLE TODAY</p>
        <p className="theme-copy max-w-prose mt-4">
          This is a design-intent explainer, not a product demonstration.
          Exposure Intelligence is in development and not available today; there
          is no interface, console, scan or report to show, and none is
          depicted.
        </p>
        <figure className="mt-6">
          <video
            controls
            playsInline
            preload="metadata"
            poster="/media/products/exposure-intelligence/explainer-poster.png"
            width="1600"
            height="900"
            aria-label="Explainer: the planned design of Exposure Intelligence"
            aria-describedby="exposure-intelligence-explainer-caption"
            className="w-full rounded-xl bg-[#0d1117]"
          >
            <source
              src="/media/products/exposure-intelligence/explainer.mp4"
              type="video/mp4"
            />
            <track
              default
              kind="captions"
              src="/media/products/exposure-intelligence/explainer.vtt"
              srcLang="en"
              label="English captions"
            />
            <p>
              Your browser cannot play this video.{" "}
              <a href="#exposure-intelligence-explainer-transcript">
                Read the transcript
              </a>.
            </p>
          </video>
          <figcaption
            id="exposure-intelligence-explainer-caption"
            className="theme-copy mt-2 text-xs"
          >
            Every frame carries the label IN DEVELOPMENT — NOT AVAILABLE TODAY.
            No interface, scan output or report is depicted.
          </figcaption>
        </figure>
        <details
          className="mt-4 rounded-xl border border-[var(--border)] p-4"
          id="exposure-intelligence-explainer-transcript"
        >
          <summary className="cursor-pointer font-medium">
            Read the narrated transcript
          </summary>
          <ol className="plain-list mt-4">
            <li>
              <strong>00:00.000</strong> Exposure Intelligence is planned, not
              shipped. A hosted service from NextGridIT, in development, no date
              announced.
            </li>
            <li>
              <strong>00:08.475</strong> The planned design is a plain loop: your
              own asset and who owns it; the triage question — it is not a
              vulnerability scanner, it tells you where to point the scanner you
              already own; then a person decides what to fix first. No console,
              no scan output.
            </li>
            <li>
              <strong>00:25.125</strong> It is separate from the free and
              open-source Aegis WAF. Scope and pricing are not final, and there
              is nothing to try yet.
            </li>
            <li>
              <strong>00:34.275</strong> The only next step is a conversation: if
              public exposure is the problem you need to see clearly, email us
              about Exposure Intelligence.
            </li>
          </ol>
        </details>
        <p className="theme-copy max-w-prose mt-4">
          See how the engineering work behind the rest of this portfolio is
          written up in the{" "}
          <Link href="/case-studies/" className="text-link">
            sanitized case studies
          </Link>.
        </p>
      </section>
    </div>
    </>
  );
}
