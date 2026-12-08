import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconBrandGithub,
} from "@tabler/icons-react";
import { PageIntro } from "@/components/content/PageIntro";
import { createBreadcrumbSchema, createCollectionPageSchema, createFaqSchema, createMetadata } from "@/lib/seo";

const repo = "https://github.com/nextgridit-team/Aegis-WAF";
const sshMcpRepo = "https://github.com/nextgridit-team/Aegis-SSH-MCP";

export const metadata: Metadata = createMetadata({
  title: "Products from NextGridIT",
  description:
    "Free, open-source Aegis tools — the self-hosted WAF and the SSH-MCP bridge for AI agents — plus Exposure Intelligence, a separate SaaS in development.",
  path: "/products/",
  socialImage: {
    url: "/og/products.png",
    alt: "NextGridIT products — Aegis WAF, Aegis SSH-MCP, and Exposure Intelligence in development",
  },
});

const faq = [
  {
    question: "What is the relationship between NextGridIT's services and products?",
    answer:
      "Services are engagements — assessments, transitions, hardening. Products are tooling NextGridIT builds. Aegis WAF is free and open source (MIT application code) and self-hosted; NextGridIT can separately be hired to plan and configure a deployment as a service engagement.",
  },
  {
    question: "Is Aegis WAF free?",
    answer:
      "Yes. The application code is MIT-licensed; you supply and operate the hosting infrastructure, and dependencies retain their own licenses. There is no paid tier.",
  },
  {
    question: "What is Exposure Intelligence?",
    answer:
      "A separate hosted SaaS in development. It is not free and not open-source — a different kind of product from Aegis WAF. It is not available today, and no features, pricing, or dates are being announced.",
  },
  {
    question: "Are all NextGridIT products free and open source?",
    answer:
      "Aegis WAF and Aegis SSH-MCP are free and open source. Exposure Intelligence will be a separate hosted SaaS; pricing has not been announced. Each product page states its own model.",
  },
];

export default function ProductsPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
  ]);
  const collectionSchema = createCollectionPageSchema({
    name: "NextGridIT Products",
    description:
      "NextGridIT products: the free, open-source Aegis WAF and Aegis SSH-MCP, and Exposure Intelligence, a separate hosted SaaS in development.",
    path: "/products/",
    items: [
      {
        name: "Aegis WAF",
        description:
          "Free, open-source, self-hosted web application firewall and reverse proxy.",
        path: "/aegis/WAF/",
      },
      {
        name: "Aegis SSH-MCP",
        description:
          "Free, open-source MCP bridge that lets AI agents run rule-checked commands on Linux hosts over SSH.",
        path: "/products/aegis-ssh-mcp/",
      },
      {
        name: "Exposure Intelligence",
        description:
          "A separate hosted SaaS from NextGridIT, in development and not yet available.",
        path: "/products/exposure-intelligence/",
      },
    ],
  });
  const faqSchema = createFaqSchema(faq);

  return (
    <div className="page-shell container">
      <JsonLd id="products-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="products-collection-schema" data={collectionSchema} />
      <JsonLd id="products-faq-schema" data={faqSchema} />
      <PageIntro
        eyebrow="Products"
        title="Products from"
        accent="NextGridIT."
        description="Free, open-source Aegis tools — the self-hosted WAF and the SSH-MCP bridge for AI agents — plus Exposure Intelligence, a separate SaaS in development."
      />
      <p className="products-thesis">
        NextGridIT builds the tooling its field work demanded. Offense is
        automating, and defense has to keep pace — Aegis WAF is a self-hosted
        WAF built to be driven with an agent.
      </p>
      <div className="products-grid">
        <article className="product-card product-card-primary">
          <p className="eyebrow">Free · Open source</p>
          <h2>Aegis WAF</h2>
          <p>
            A self-hosted web application firewall and reverse proxy for the
            HTTP(S) applications you host. Coraza and the OWASP Core Rule Set
            inspect every request before it reaches your application, with
            per-application policies and certificates managed from one
            dashboard. The application code is MIT-licensed.
          </p>
          <div className="product-actions">
            <Link href="/aegis/WAF/" className="button-primary">
              Explore Aegis WAF
              <IconArrowRight size={18} aria-hidden="true" />
            </Link>
            <a
              href={repo}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              <IconBrandGithub size={17} aria-hidden="true" />
              View on GitHub
              <IconArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </article>
        <article className="product-card">
          <p className="eyebrow">Free · Open source · Early stage</p>
          <h2>Aegis SSH-MCP</h2>
          <p>
            An MCP bridge that lets an AI agent run approved commands on
            Linux hosts over SSH — each request checked against per-host rule
            profiles, run in a fresh session, and audited. The agent never
            gets a shell and never holds your keys.
          </p>
          <div className="product-actions">
            <Link
              href="/products/aegis-ssh-mcp/"
              className="text-link"
            >
              Explore Aegis SSH-MCP
              <IconArrowRight size={17} aria-hidden="true" />
            </Link>
            <a
              href={sshMcpRepo}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              <IconBrandGithub size={17} aria-hidden="true" />
              View on GitHub
              <IconArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </article>
        <article className="product-card">
          <p className="eyebrow">In development</p>
          <h2>Exposure Intelligence</h2>
          <p>
            A separate hosted SaaS from NextGridIT — not free, not open
            source, and not available today. There is nothing to buy and
            nothing to try yet; no features, pricing, or dates are being
            announced.
          </p>
          <div className="product-actions">
            <Link
              href="/products/exposure-intelligence/"
              className="text-link"
            >
              What we can say so far
              <IconArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </article>
      </div>
      <section className="detail-section">
        <h2>How the products relate to services.</h2>
        <p>
          Aegis WAF is self-hosted and free — you run it on your own
          infrastructure. Exposure Intelligence will be hosted. Services are
          how NextGridIT deploys, configures, and supports tooling like Aegis
          in your environment: that work is an engagement, not a product tier.
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/services/" className="text-link">
            Explore services
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link href="/project-fit/" className="text-link">
            Is this a fit for us?
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <section className="detail-section">
        <h2>Products, honestly.</h2>
        <div className="faq-list">
          {faq.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
