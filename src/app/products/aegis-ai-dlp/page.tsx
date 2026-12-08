import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowRight,
  IconCheck,
  IconMail,
  IconShieldX,
} from "@tabler/icons-react";
import { FlowSteps } from "@/components/content/FlowSteps";
import { PageIntro } from "@/components/content/PageIntro";
import { ProductDirectory } from "@/components/content/ProductDirectory";
import { ProductVideo } from "@/components/content/ProductVideo";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";

const flow = [
  {
    title: "A supported browser page",
    text: "The intended client is a browser workflow where text is about to be submitted to an AI-assisted site.",
  },
  {
    title: "A protected composer",
    text: "The draft is typed into Aegis\u2019s own composer. The site\u2019s textarea is intended to stay empty while the text is still a draft.",
  },
  {
    title: "A local decision",
    text: "On send, the draft is inspected by a self-hosted policy service before anything is released to the site.",
  },
  {
    title: "Allow or block",
    text: "An allowed draft is released to the site. A blocked draft stays with the user, and nothing is submitted.",
  },
];

export const metadata: Metadata = createMetadata({
  title: "Aegis AI DLP — In Development",
  description:
    "Data-loss prevention for AI-assisted workflows, in development: an intended local inspection step before a supported browser submission, with user-configured rules in a self-hosted service.",
  path: "/products/aegis-ai-dlp/",
});

export default function AegisAiDlpPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
    { name: "Aegis AI DLP", path: "/products/aegis-ai-dlp/" },
  ]);
  const pageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Aegis AI DLP — In Development",
    description:
      "An in-development data-loss prevention concept for AI-assisted workflows. Not available; no install, download, or launch date.",
    url: `${siteConfig.url}/products/aegis-ai-dlp/`,
  };

  return (
    <div className="page-shell container">
      <JsonLd id="aegis-ai-dlp-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="aegis-ai-dlp-page-schema" data={pageSchema} />
      <PageIntro
        eyebrow="In development · private preview"
        title="Aegis"
        accent="AI DLP."
        description="A protected browser composer for AI-assisted workflows, in development: the draft is held and inspected locally, then released only on an allow decision."
      >
        <a
          className="button-primary"
          href={`mailto:${siteConfig.email}?subject=${encodeURIComponent(
            "Aegis AI DLP design-partner access",
          )}`}
        >
          <IconMail size={18} aria-hidden="true" />
          Ask about design-partner access
        </a>
        <Link href="/products/" className="text-link">
          All NextGridIT products
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </PageIntro>
      <section className="detail-section">
        <p className="product-status">
          Status: In development · private preview. Not available, with no
          public install, download, or launch date.
        </p>
        <h2>The protected composer, a local decision.</h2>
        <p className="theme-copy max-w-prose">
          The moment is narrow: a person is about to paste sensitive material
          into an AI-assisted website. The draft is held in Aegis&apos;s own
          composer while the site&apos;s textarea stays empty. On send, a
          self-hosted policy service you configure returns one local decision:
          allow releases the draft to the site; block keeps it with the user and
          the site receives nothing.
        </p>
        <FlowSteps
          label="The intended Aegis AI DLP decision flow before a browser submission"
          steps={flow}
        />
        <p className="theme-copy max-w-prose mt-6">
          This page describes an intended design, not a shipped capability. The
          implementation is private, and nothing here is an offer of software.
        </p>
      </section>
      <section className="detail-section">
        <h2>A synthetic scenario.</h2>
        <p className="theme-copy max-w-prose mb-6">
          One scenario, both outcomes: a draft with no protected material is
          allowed, then a second draft containing a synthetic credential is
          blocked before the site receives anything. The text, site, and
          credential are synthetic fixtures.
        </p>
        <ProductVideo
          src="/media/products/aegis-ai-dlp/walkthrough.mp4"
          poster="/media/products/aegis-ai-dlp/poster.png"
          captions="/media/products/aegis-ai-dlp/walkthrough.vtt"
          width={1024}
          height={660}
          label="14-second synthetic demonstration of a local policy decision before a browser submission"
          description={
            <>
              Fourteen seconds, recorded against a local mock site and a local
              policy service with synthetic text. The first draft is allowed; a
              second draft containing a synthetic credential is blocked. No real
              site, account, or credential appears.
            </>
          }
          transcript={[
            {
              time: "0–1 s",
              text: "A synthetic imitation LLM site opens locally.",
            },
            {
              time: "1–3 s",
              text: "A prompt is typed into Aegis\u2019s own protected composer.",
            },
            {
              time: "3–4 s",
              text: "The draft stays in the composer; the site textarea stays empty.",
            },
            {
              time: "4–7 s",
              text: "Send is pressed, and the policy service inspects the draft first. Decision: ALLOW — the approved text is sent to the site.",
            },
            {
              time: "7–9 s",
              text: "A second draft containing a synthetic credential is typed.",
            },
            {
              time: "9–12 s",
              text: "Inspection runs before anything is released. Decision: BLOCK — nothing is sent to the site.",
            },
            {
              time: "12–14 s",
              text: "The recording ends on a note that every value shown is synthetic.",
            },
          ]}
        />
      </section>
      <section className="detail-section">
        <h2>Allowed and blocked, in plain terms.</h2>
        <div className="resource-grid">
          <article className="related-link">
            <IconCheck size={22} stroke={1.5} aria-hidden="true" />
            <h3>Allowed</h3>
            <p>
              A draft with no material your rules protect passes inspection and
              is released to the site, with no extra step for the user.
            </p>
          </article>
          <article className="related-link">
            <IconShieldX size={22} stroke={1.5} aria-hidden="true" />
            <h3>Blocked</h3>
            <p>
              A draft that matches a protected pattern is stopped before
              submission. The user keeps the text; the site receives nothing.
            </p>
          </article>
        </div>
        <p className="theme-copy max-w-prose mt-4">
          Rules are intended to be user-configured in the self-hosted policy
          service. You decide what counts as sensitive; the decision runs on
          infrastructure you control.
        </p>
      </section>
      <section className="detail-section">
        <h2>What it is not.</h2>
        <ul className="plain-list">
          <li>Not available today: there is no install, no code download, no
            public repository, and no date.</li>
          <li>Not blanket data-leak protection. It covers the moment and the
            sites it supports, not every way data can leave an organization.</li>
          <li>Not a guarantee. Pattern-based inspection can miss material and
            can flag material you did not mean to protect.</li>
          <li>Broader desktop coverage is a future direction, not a shipped or
            committed feature.</li>
        </ul>
      </section>
      <section className="detail-section">
        <h2>Talk to us.</h2>
        <p className="theme-copy max-w-prose mb-4">
          We are not publishing implementation details or a date. If the
          problem is one you recognise, ask about design-partner access and we
          will tell you what we can say.
        </p>
        <div className="product-actions">
          <a
            className="button-primary"
            href={`mailto:${siteConfig.email}?subject=${encodeURIComponent(
              "Aegis AI DLP design-partner access",
            )}`}
          >
            <IconMail size={18} aria-hidden="true" />
            Ask about design-partner access
          </a>
          <Link href="/contact/" className="text-link">
            Use the contact form instead
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <section className="detail-section">
        <h2>Related product.</h2>
        <p className="theme-copy max-w-prose">
          Aegis WAF is the published example of the same principle at the
          network edge: a request is checked against policy before it reaches
          the application.
        </p>
        <Link href="/products/aegis-waf/" className="text-link">
          Explore Aegis WAF
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
      <section className="detail-section">
        <h2>All product pages.</h2>
        <ProductDirectory current="/products/aegis-ai-dlp/" />
      </section>
    </div>
  );
}
