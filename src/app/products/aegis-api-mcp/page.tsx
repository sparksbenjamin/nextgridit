import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconBrandGithub,
  IconShieldCheck,
} from "@tabler/icons-react";
import { FlowSteps } from "@/components/content/FlowSteps";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { BandFacts } from "@/components/site-style/BandFacts";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { ProductDirectory } from "@/components/content/ProductDirectory";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";
import { Breadcrumbs } from "@/components/content/Breadcrumbs";
import { ProductCode } from "@/components/products/ProductCode";

const repo = "https://github.com/nextgridit-team/Aegis-API-MCP";
const quickStart = `${repo}#quick-start`;
const configDoc = `${repo}/blob/main/docs/config.md`;
const license = `${repo}/blob/main/LICENSE`;

const flow = [
  {
    title: "One config file",
    text: "Each JSON file names an MCP prefix, the upstream base URL, a bearer key for MCP clients, and the endpoints to expose.",
  },
  {
    title: "The policy decision",
    text: "Only the declared method-and-path pairs become MCP tools. An operation that is not in the file has no tool to call, so the agent cannot reach it.",
  },
  {
    title: "The credential boundary",
    text: "The upstream API token stays in the config on the server. The agent presents only the per-prefix bearer key, never the upstream credential.",
  },
  {
    title: "The upstream request",
    text: "Aegis substitutes the path parameters the tool received, applies the configured auth, forwards the request, and returns the upstream response.",
  },
];

const limits = [
  "It does not discover an API from OpenAPI, and it does not validate response schemas or add approval workflows.",
  "It does not replace upstream IAM, rate limits, or audit controls — those still bound what the credential can do.",
  "It does not mask the contents of upstream response bodies; an upstream response is returned to the client as the upstream sent it.",
  "Curation is the security control. A broad list of endpoints reproduces the broad access you were trying to avoid.",
  "Setup and permissions matter: run it where the config and upstream token are protected, and scope that token as narrowly as the upstream allows.",
];

export const metadata: Metadata = createMetadata({
  title: "Aegis API-MCP — Scoped HTTP Tools for AI Agents",
  description:
    "Aegis API-MCP turns a list of HTTP endpoints into MCP tools, with a bearer key per config and upstream credentials on the server. 1.00, free, open source.",
  path: "/products/aegis-api-mcp/",
});

export default function AegisApiMcpPage() {
  const breadcrumb = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
    { name: "Aegis API-MCP", path: "/products/aegis-api-mcp/" },
  ];
  const breadcrumbSchema = createBreadcrumbSchema(breadcrumb);
  const softwareSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Aegis API-MCP",
    description:
      "An MCP bridge that exposes a configured list of HTTP endpoints as tools, with prefix-scoped bearer keys and upstream credentials kept on the server.",
    url: `${siteConfig.url}/products/aegis-api-mcp/`,
    sameAs: repo,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Linux",
    softwareVersion: "1.0",
    isAccessibleForFree: true,
    license,
    author: {
      "@type": "Organization",
      name: "nextgridit-team",
      url: "https://github.com/nextgridit-team",
    },
  };

  return (
    <>
      <OpeningBand
        eyebrow="1.0 · Free · Open source · MIT licensed"
        title="Aegis API-MCP."
        headline="Give an AI agent a hand-picked list of HTTP endpoints as MCP tools — the limits are in the tool, not the prompt."
        breadcrumb={<Breadcrumbs items={breadcrumb} />}
        drawing={<BandFacts rows={[["Version", "1.0"], ["Price", "Free"], ["License", "MIT"]]} />}
      >
          <div className="style-band-actions">
        <a
                  className="style-button style-button-primary"
                  href={quickStart}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <IconBrandGithub size={18} aria-hidden="true" />
                  Read the quick start
                </a>
                <a className="text-link" href="#quick-start">
                  Jump to the quick start
                  <IconArrowRight size={17} aria-hidden="true" />
                </a>
                <Link href="/products/" className="text-link">
                  All NextGridIT products
                  <IconArrowRight size={17} aria-hidden="true" />
                </Link>
          </div>
        </OpeningBand>
    <div className="page-shell container">
      <JsonLd id="aegis-api-mcp-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="aegis-api-mcp-software-schema" data={softwareSchema} />

      <section className="detail-section" id="what-it-is">
        <p className="eyebrow mb-3">What it is</p>
        <h2>A bridge, not a client.</h2>
        <p className="theme-copy max-w-prose">
          A thin MCP-native HTTP API bridge. One JSON config file becomes
          one MCP endpoint with its own token and its own set of tools —
          only the upstream API operations you listed.
        </p>
        <p className="theme-copy max-w-prose mt-4">
          It is the middle path between no API access at all and full
          arbitrary HTTP tooling: keep the upstream API authoritative, make
          the integration surface explicit, and keep the blast radius small.
        </p>
      </section>
      <section className="detail-section" id="what-it-refuses">
        <p className="eyebrow mb-3">What the tool refuses</p>
        <h2>The prompt asks. Aegis refuses.</h2>
        <div className="resource-grid">
          {[
            {
              title: "Only declared operations exist.",
              text: "Each config exposes only the endpoints in exposed_endpoints as tools; anything not declared is not a tool the agent can call. There is no automatic API discovery or introspection.",
            },
            {
              title: "The upstream credential never reaches the agent.",
              text: "Upstream auth — bearer, basic, static header or static query — lives in the config on the Aegis host, not in the prompt.",
            },
            {
              title: "Each prefix has its own bearer-token boundary.",
              text: "One config, one endpoint, one token.",
            },
          ].map((item) => (
            <article key={item.title} className="related-link">
              <IconShieldCheck size={22} stroke={1.5} aria-hidden="true" />
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="detail-section" id="walkthrough">
        <h2>A 64-second run on a synthetic fixture.</h2>
                  <p className="theme-copy max-w-prose">
          A capture of the path above, against a local fixture service: the
          config file, <code>docker compose up -d</code>, an MCP client
          connecting to <code>/mcp/github/sse</code> with the key from{" "}
          <code>api_keys</code>, then one call to{" "}
          <code>github_list_issues</code> that returns the fixture&apos;s two
          fictional issues.</p>
      <p className="theme-copy max-w-prose">
        Everything on screen is synthetic — no real
          repository, token, endpoint or customer data. It demonstrates one
          configured read; it is not a coverage or performance claim.
        </p>
        <figure className="mt-6">
          <video
            controls
            playsInline
            preload="metadata"
            poster="/media/products/aegis-api-mcp/walkthrough-poster.png"
            width="1600"
            height="900"
            aria-label="Walkthrough: one scoped read through Aegis API-MCP"
            aria-describedby="api-mcp-walkthrough-caption"
            className="w-full rounded-xl bg-[#0d1117]"
          >
            <source
              src="/media/products/aegis-api-mcp/walkthrough.mp4"
              type="video/mp4"
            />
            <track
              default
              kind="captions"
              src="/media/products/aegis-api-mcp/walkthrough.vtt"
              srcLang="en"
              label="English captions"
            />
            <p>
              Your browser cannot play this video.{" "}
              <a href="#api-mcp-walkthrough-transcript">Read the transcript</a>.
            </p>
          </video>
          <figcaption
            id="api-mcp-walkthrough-caption"
            className="theme-copy mt-2 text-xs"
          >
            Lenore narrates each step. The recording includes English captions.
            The upstream is the fixture service, the repository is
            <code>acme/fixture</code>, and the key and token are synthetic.
          </figcaption>
        </figure>
        <details
          className="mt-4 rounded-xl border border-[var(--border)] p-4"
          id="api-mcp-walkthrough-transcript"
        >
          <summary className="cursor-pointer font-medium">
            Read the narrated transcript
          </summary>
          <ol className="plain-list mt-4">
            <li>
              <strong>00:00.000</strong> Aegis API-MCP. Everything here runs
              against a synthetic fixture: no real repository, no real token, no
              customer data.
            </li>
            <li>
              <strong>00:10.550</strong> The config file does the scoping: the
              upstream base URL, one bearer key for the MCP client, the upstream
              token kept on the server, and exactly one read-only endpoint.
            </li>
            <li>
              <strong>00:23.225</strong> <code>docker compose up</code> — one
              config file becomes one MCP endpoint, one bearer-token boundary,
              and one set of tools.
            </li>
            <li>
              <strong>00:33.150</strong> The client connects to{" "}
              <code>/mcp/github/sse</code> with the key from{" "}
              <code>api_keys</code>, then asks what tools exist.
            </li>
            <li>
              <strong>00:42.425</strong> One API tool —{" "}
              <code>github_list_issues</code> — plus a status tool. Nothing else
              was declared, so nothing else exists.
            </li>
            <li>
              <strong>00:50.450</strong> One call, and the upstream body comes
              back through the bridge — two fictional issues from the fixture
              service.
            </li>
            <li>
              <strong>00:57.275</strong> Aegis API-MCP, release 1.0. Free, open
              source, MIT licensed.
            </li>
          </ol>
          <p className="theme-copy mt-4 text-sm">
            One config file, one bearer key, one declared endpoint, with the
            upstream token kept server-side. The bridge does not replace the
            upstream API&apos;s own authorization, rate limits or audit logging;
            the upstream API stays authoritative.
          </p>
        </details>
      </section>
      <section className="detail-section">
        <h2>A read-only endpoint, end to end.</h2>
        <p className="theme-copy max-w-prose mb-6">
          The example below exposes one operation on the GitHub API: list issues
          for a repository. It is read-only, and it is the only tool the config
          declares.
        </p>
        <ProductCode>
          <code>{`{
  "mcp_prefix": "github",
  "base_url": "https://api.github.com",
  "api_keys": ["replace-with-a-long-random-key"],
  "auth": {
    "type": "Bearer",
    "token": "ghp_upstreamTokenStaysHere"
  },
  "exposed_endpoints": [
    {
      "path": "/repos/{owner}/{repo}/issues",
      "method": "GET",
      "mcp_tool_name": "github_list_issues",
      "description": "Lists issues for a specific repository."
    }
  ]
}`}</code>
        </ProductCode>
        <FlowSteps label="How a configured read-only request is handled" steps={flow} />
        <div className="product-aside">
          <IconShieldCheck size={22} stroke={1.5} aria-hidden="true" />
          <p>
            The policy decision is the config file. A tool call for{" "}
            <code>github_list_issues</code> maps to one method and one path.
            There is no tool for deleting a repository, reading another path, or
            switching to a method the file did not declare.
          </p>
        </div>
      </section>
      <section className="detail-section" id="what-it-does-not-stop">
        <p className="eyebrow mb-3">What it does not stop</p>
        <h2>Stated plainly.</h2>
        <ul className="plain-list">
          {limits.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="theme-copy max-w-prose mt-4">
          See how scoped access work like this runs in the{" "}
          <Link href="/case-studies/" className="text-link">
            sanitized case studies
          </Link>
          .
        </p>
      </section>
      <section className="detail-section" id="quick-start">
        <h2>Your first task: one file, one tool call.</h2>
        <ol className="plain-list">
          <li>
            Create <code>configs/github.json</code> next to{" "}
            <code>docker-compose.yml</code>, starting from the read-only
            endpoint above.
          </li>
          <li>
            Start the service with <code>docker compose up -d</code>, then
            connect an MCP client to{" "}
            <code>/mcp/github/sse</code> with the key from{" "}
            <code>api_keys</code>.
          </li>
          <li>
            Call <code>github_list_issues</code> once and confirm the upstream
            response arrives — then add no endpoint you have not deliberately
            chosen.
          </li>
        </ol>
        <div className="product-actions">
          <a
            className="text-link"
            href={quickStart}
            target="_blank"
            rel="noopener noreferrer"
          >
            Quick start
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
          <a
            className="text-link"
            href={configDoc}
            target="_blank"
            rel="noopener noreferrer"
          >
            Full config guide
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
          <a
            className="text-link"
            href={license}
            target="_blank"
            rel="noopener noreferrer"
          >
            MIT license
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
          <Link
            href="/services/ai-security/#mcp-server-security-review"
            className="text-link"
          >
            MCP Server Security Review
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <section className="detail-section" id="where-it-stands">
        <p className="eyebrow mb-3">Where it stands</p>
        <h2>Operational.</h2>
        <p className="theme-copy max-w-prose">
          SSE and stdio transports, hot reload, per-prefix isolation,
          bearer/basic/static-header/static-query upstream auth. MIT
          licensed.
        </p>
      </section>
      <section className="detail-section">
        <h2>Related product.</h2>
        <p className="theme-copy max-w-prose">
          Aegis SSH-MCP applies the same idea to Linux hosts: a fixed command
          surface, checked against a rule profile, instead of a general-purpose
          shell. API-MCP is the HTTP equivalent.
        </p>
        <Link href="/products/aegis-ssh-mcp/" className="text-link">
          Explore Aegis SSH-MCP
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
      <section className="detail-section">
        <h2>All product pages.</h2>
        <ProductDirectory current="/products/aegis-api-mcp/" />
      </section>

      <ProjectCTA title="Ready to scope a read-only endpoint for your own API?" />
    </div>
    </>
  );
}
