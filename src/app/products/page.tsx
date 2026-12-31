import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductsRedesign } from "@/components/products/ProductsRedesign";
import {
  createBreadcrumbSchema,
  createCollectionPageSchema,
  createFaqSchema,
  createMetadata,
} from "@/lib/seo";

// Products page redesign (2026-12-30): Ben's approved design, ported from
// brand/mockups/products-page-2026-12-30.dc.html by
// src/components/products/ProductsRedesign.tsx with Content's changes 1-8.
// Title, canonical, breadcrumb and schemas are kept; the schema matches the
// visible content. The page body reads fully without JavaScript — every
// canvas carries a text alternative and all links are real anchors.

export const metadata: Metadata = createMetadata({
  title: "Products from NextGridIT",
  description:
    "Free, open-source Aegis tools: a self-hosted WAF, SSH and API bridges for AI agents, DNS blocking feeds, and the in-development Aegis DNS firewall.",
  path: "/products/",
  socialImage: {
    url: "/og/products.png",
    alt: "NextGridIT products — Aegis tools, development previews, and Exposure Intelligence in development",
  },
});

// Must match the visible FAQ in ProductsRedesign.tsx exactly.
const faq = [
  {
    question: "Is Aegis WAF free?",
    answer:
      "Yes. Every feature is included under AGPL-3.0, for as many applications as you like, and there is no paid tier. You supply and operate the hosting. Dependencies keep their own licenses.",
  },
  {
    question: "Are all NextGridIT products free and open source?",
    answer:
      "Not all. Aegis WAF (AGPL-3.0), Aegis SSH-MCP, Aegis API-MCP and DNS Blocking (all MIT) are. Aegis DNS and Aegis AI DLP are development previews. NextGridIT's published security research lives in NextGrid Labs. Exposure Intelligence will be a separate hosted SaaS, with pricing not yet announced.",
  },
  {
    question: "Do the Aegis tools share a control plane?",
    answer:
      "No. Each tool enforces its own boundary and keeps its own log, so you can adopt one or none. DNS Blocking feeds an existing resolver rather than running a boundary of its own.",
  },
  {
    question: "How do products differ from services?",
    answer:
      "Products are tooling NextGridIT builds. Services are engagements: assessments, transitions and hardening. You can hire NextGridIT separately to plan and configure an Aegis WAF deployment.",
  },
  {
    question: "What is Exposure Intelligence?",
    answer:
      "A separate hosted SaaS in development. It is not open source and not available today, and no features, pricing or dates are being announced.",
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
      "NextGridIT products: free, open-source Aegis tools (WAF, SSH-MCP, API-MCP, DNS Blocking) and development previews (Aegis DNS, Aegis AI DLP); published security research lives in NextGrid Labs, and Exposure Intelligence is a separate hosted SaaS in development.",
    path: "/products/",
    items: [
      {
        name: "Aegis WAF",
        description:
          "Free, open-source, self-hosted web application firewall and reverse proxy.",
        path: "/products/aegis-waf/",
      },
      {
        name: "Aegis SSH-MCP",
        description:
          "Free, open-source MCP bridge that lets AI agents run rule-checked commands on Linux hosts over SSH.",
        path: "/products/aegis-ssh-mcp/",
      },
      {
        name: "Aegis API-MCP",
        description:
          "Free, open-source MCP bridge that exposes a hand-picked list of HTTP endpoints as MCP tools.",
        path: "/products/aegis-api-mcp/",
      },
      {
        name: "DNS Blocking",
        description:
          "Generated hosts, exact-host security and RPZ feeds for existing resolvers.",
        path: "/products/dns-blocking/",
      },
      {
        name: "Aegis DNS",
        description:
          "A self-hosted DNS firewall in development, built for agent-operated defense in depth; source public.",
        path: "/products/aegis-dns/",
      },
      {
        name: "Aegis AI DLP",
        description: "A self-hosted service in development.",
        path: "/products/aegis-ai-dlp/",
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
    <>
      <JsonLd id="products-breadcrumb-schema" data={breadcrumbSchema} />
      {/* Visual fix 3 (2026-12-30): the trail sits in the page column like
          every other page, not against the screen edge above the hero. */}
      <div
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          padding: "14px 24px 18px",
        }}
      >
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Products</span>
        </nav>
      </div>
      <JsonLd id="products-collection-schema" data={collectionSchema} />
      <JsonLd id="products-faq-schema" data={faqSchema} />
      <ProductsRedesign />
    </>
  );
}
