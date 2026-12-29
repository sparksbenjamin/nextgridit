import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { PageIntro } from "@/components/content/PageIntro";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import {
  createBreadcrumbSchema,
  createCollectionPageSchema,
  createFaqSchema,
  createMetadata,
} from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Products from NextGridIT",
  description:
    "Free, open-source Aegis tools: a self-hosted WAF, SSH and API bridges for AI agents, DNS blocking feeds, and the in-development Aegis DNS firewall and research.",
  path: "/products/",
  socialImage: {
    url: "/og/products.png",
    alt: "NextGridIT products — Aegis tools, development previews, and Exposure Intelligence in development",
  },
});

type ProductCard = {
  name: string;
  status: string;
  href: string;
  action: string;
  claim: string;
  primary?: boolean;
};

// Row E (2026-12-29): four bands in SEO's row-C order. The Aegis idea is
// stated once, in the band-1 intro — not pasted from the handoff.
const aegisLine: ProductCard[] = [
  {
    name: "Aegis WAF",
    status: "v1.0.0 · free, open source (AGPL-3.0)",
    href: "/products/aegis-waf/",
    action: "Explore Aegis WAF",
    claim:
      "A self-hosted web application firewall and reverse proxy: the OWASP Core Rule Set checks requests before they reach your application, with per-application policies, automatic HTTPS, and optional agent operation where the tool — not the prompt — enforces the limits.",
    primary: true,
  },
  {
    name: "Aegis SSH-MCP",
    status: "1.00 · free, open source, MIT",
    href: "/products/aegis-ssh-mcp/",
    action: "Explore Aegis SSH-MCP",
    claim:
      "Gives an MCP client a fixed set of rule-checked SSH commands: every request is checked against the host's rule profile, run in a fresh session and logged. The agent never gets a shell or your keys.",
  },
  {
    name: "Aegis API-MCP",
    status: "1.0 · free, open source, MIT licensed",
    href: "/products/aegis-api-mcp/",
    action: "Explore Aegis API-MCP",
    claim:
      "Exposes a hand-picked list of HTTP endpoints as MCP tools: one JSON file per upstream API, its own bearer token, and the upstream credentials kept on the server.",
  },
];

const aegisInDevelopment: ProductCard[] = [
  {
    name: "Aegis DNS",
    status: "In development · DNS firewall · source public",
    href: "/products/aegis-dns/",
    action: "See the development status",
    claim:
      "A self-hosted DNS firewall in development: scoped credentials, a permanent block that its creator cannot activate alone, reversible policies, and a verifiable audit chain.",
  },
  {
    name: "Aegis AI DLP",
    status: "In development",
    href: "/products/aegis-ai-dlp/",
    action: "Inquire about the roadmap",
    claim:
      "A self-hosted service in development, private preview, aimed at stopping AI-assisted workflows from leaking data before submission. No public install, no launch date.",
  },
];

const defenderTools: ProductCard[] = [
  {
    name: "DNS Blocking",
    status: "Feeds · continuously updated",
    href: "/products/dns-blocking/",
    action: "Explore DNS Blocking",
    claim:
      "Generated hosts, exact-host security and RPZ feeds you point an existing resolver at — Pi-hole, AdGuard Home, Unbound or NextDNS.",
  },
  {
    name: "Exploit Detections",
    status: "v1.0.0 · detection content",
    href: "/products/exploit-detections/",
    action: "Read the research",
    claim:
      "Detection and mitigation research for defenders: a v1.0.0 detection package (detections/, catalog.json, schema/, tests/) plus published methodology, gaps and mitigations with limitations stated.",
  },
];

const alsoInDevelopment: ProductCard[] = [
  {
    name: "Exposure Intelligence",
    status: "In development",
    href: "/products/exposure-intelligence/",
    action: "What we can say so far",
    claim:
      "A separate hosted SaaS in development — not open source, not available today, and no features, pricing, or dates announced.",
  },
];

const faq = [
  {
    question: "What is the relationship between NextGridIT's services and products?",
    answer:
      "Services are engagements — assessments, transitions, hardening. Products are tooling NextGridIT builds. Aegis WAF is free, open source (AGPL-3.0) and self-hosted; NextGridIT can separately be hired to plan and configure a deployment as a service engagement.",
  },
  {
    question: "Is Aegis WAF free?",
    answer:
      "Yes. Aegis WAF is free and open source under AGPL-3.0 — every feature included, self-host it for as many applications as you like. You supply and operate the hosting infrastructure; dependencies retain their own licenses. There is no paid tier.",
  },
  {
    question: "Do the Aegis tools share a control plane?",
    answer:
      "No. Each tool is separately adoptable and enforces its own boundary — Aegis WAF at the gateway, Aegis SSH-MCP on hosts, Aegis API-MCP toward upstream APIs — and each keeps its own log. DNS Blocking feeds an existing resolver rather than running a boundary of its own. There is no shared control plane — you can adopt one tool or none.",
  },
  {
    question: "What is Exposure Intelligence?",
    answer:
      "A separate hosted SaaS in development. It is not open source — a different kind of product from Aegis WAF. It is not available today, and no features, pricing, or dates are being announced.",
  },
  {
    question: "Are all NextGridIT products free and open source?",
    answer:
      "Aegis SSH-MCP, Aegis API-MCP and DNS Blocking are free and open source (MIT). Aegis WAF is free and open source under AGPL-3.0. Aegis DNS and Aegis AI DLP are development previews, and exploit-detections is published research. Exposure Intelligence will be a separate hosted SaaS; pricing has not been announced. Each product page states its own model.",
  },
];

function ProductCards({ cards }: { cards: ProductCard[] }) {
  return (
    <ul className="products-grid" role="list">
      {cards.map((card) => (
        <li key={card.name} role="listitem">
        <article
          className={`product-card${card.primary ? " product-card-primary" : ""}`}
        >
          <p className="eyebrow">{card.status}</p>
          <h2>{card.name}</h2>
          <p>{card.claim}</p>
          <div className="product-actions">
            <Link href={card.href} className={card.primary ? "button-primary" : "text-link"}>
              {card.action}
              <IconArrowRight size={card.primary ? 18 : 17} aria-hidden="true" />
            </Link>
          </div>
        </article>
        </li>
      ))}
    </ul>
  );
}

export default function ProductsPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
  ]);
  const collectionSchema = createCollectionPageSchema({
    name: "NextGridIT Products",
    description:
      "NextGridIT products: free, open-source Aegis tools (WAF, SSH-MCP, API-MCP, DNS Blocking), development previews (Aegis DNS, Aegis AI DLP), exploit-detections research, and Exposure Intelligence, a separate hosted SaaS in development.",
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
      {
        name: "Exploit Detections",
        description:
          "Detection and mitigation research for defenders: a v1.0.0 detection package (detections/, catalog.json, schema/, tests/) plus published methodology, gaps and mitigations with limitations stated.",
        path: "/products/exploit-detections/",
      },
    ],
  });
  const faqSchema = createFaqSchema(faq);

  return (
    <div className="page-shell container">
      <JsonLd id="products-breadcrumb-schema" data={breadcrumbSchema} />
      {/* R-515: visible counterpart to the BreadcrumbList — the R-454 markup. */}
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Products</span>
      </nav>
      <JsonLd id="products-collection-schema" data={collectionSchema} />
      <JsonLd id="products-faq-schema" data={faqSchema} />
      <PageIntro
        eyebrow="Products"
        title="Products from"
        accent="NextGridIT."
        description="Free, open-source Aegis tools — a self-hosted WAF, SSH and API bridges for AI agents, and DNS blocking feeds — plus the in-development Aegis DNS firewall, detection research, and a hosted SaaS in development."
      />
      <p className="products-thesis">
        The question that connects these tools is who decides which requests
        can reach your systems. A security team can give an AI responder
        narrowly scoped actions — at the web gateway with Aegis WAF, on a
        host with Aegis SSH-MCP, or toward upstream APIs with Aegis API-MCP
        — and respond faster by applying and checking policy close to the
        event. A self-hosted DNS firewall, with an agent update workflow, is
        in development to extend the same idea to DNS. DNS Blocking is
        different: it feeds an existing resolver rather than enforcing a
        boundary of its own. Adopt one or none.
      </p>
      <section className="detail-section" aria-label="How the tools decide">
        <h2>Independent decision points.</h2>
        <div className="portfolio-flow">
          <p className="portfolio-flow-row">
            <span className="flow-label">Web request</span>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <span className="flow-gate">Aegis WAF</span>
            <span className="flow-label">Core Rule Set + per-application policy</span>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <span className="flow-label">your application</span>
            <span className="flow-note">Evidence: request disposition per application</span>
          </p>
          <p className="portfolio-flow-row">
            <span className="flow-label">SSH command from an MCP client</span>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <span className="flow-gate">Aegis SSH-MCP</span>
            <span className="flow-label">host rule profile</span>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <span className="flow-label">your Linux host</span>
            <span className="flow-note">Evidence: structured audit log line</span>
          </p>
          <p className="portfolio-flow-row">
            <span className="flow-label">HTTP operation from an MCP client</span>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <span className="flow-gate">Aegis API-MCP</span>
            <span className="flow-label">configured routes and methods</span>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <span className="flow-label">the upstream API</span>
            <span className="flow-note">Evidence: request record on the server</span>
          </p>
          <p className="portfolio-flow-row">
            <span className="flow-label">DNS query</span>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <span className="flow-gate">Your resolver</span>
            <span className="flow-label">DNS Blocking feed</span>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <span className="flow-label">allowed or blocked</span>
            <span className="flow-note">Evidence: the resolver&rsquo;s own query log</span>
          </p>
        </div>
        <p className="form-note">
          Independent decision points, each enforcing policy where the
          traffic is — no shared control plane.
        </p>
      </section>
      <section className="detail-section">
        <h2>The Aegis line — enforcement for AI agents.</h2>
        <p className="theme-copy max-w-prose mb-4">
          A prompt asks an agent to behave. An Aegis tool enforces the limit
          itself, whatever the prompt says. Free, open source, self-hosted.
        </p>
        <ProductCards cards={aegisLine} />
      </section>
      <section className="detail-section">
        <h2>The Aegis line, in development.</h2>
        <ProductCards cards={aegisInDevelopment} />
        <p className="form-note">
          Where a page shows an outcome, it comes from a synthetic or
          sanitized fixture, at the exact revision stated, with the observed
          outcome recorded.
        </p>
      </section>
      <section className="detail-section">
        <h2>Defender tools.</h2>
        <p className="theme-copy max-w-prose mb-4">
          Not agent tools — these stand on their own.
        </p>
        <ProductCards cards={defenderTools} />
      </section>
      <section className="detail-section">
        <h2>Also in development.</h2>
        <ProductCards cards={alsoInDevelopment} />
      </section>
      <section className="detail-section">
        <h2>How the products relate to services.</h2>
        <p>
          The Aegis tools are self-hosted and free — you run them on your own
          infrastructure. Exposure Intelligence will be hosted. Services are
          how NextGridIT deploys, configures, and supports tooling like Aegis
          in your environment: that work is an engagement, not a product
          tier.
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
        <h2>Product questions.</h2>
        <div className="faq-list">
          {faq.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <ProjectCTA title="Ready to put one of these to work in your environment?" />
    </div>
  );
}
