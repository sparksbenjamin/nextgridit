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
import { PageIntro } from "@/components/content/PageIntro";
import { ProductDirectory } from "@/components/content/ProductDirectory";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";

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
    "Aegis API-MCP turns a hand-picked list of HTTP endpoints into MCP tools, with one bearer key per config and upstream credentials kept on the server. Free, MIT licensed, release 1.0.",
  path: "/products/aegis-api-mcp/",
});

export default function AegisApiMcpPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
    { name: "Aegis API-MCP", path: "/products/aegis-api-mcp/" },
  ]);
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
    <div className="page-shell container">
      <JsonLd id="aegis-api-mcp-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="aegis-api-mcp-software-schema" data={softwareSchema} />
      <PageIntro
        eyebrow="1.0 · Free · Open source · MIT licensed"
        title="Aegis"
        accent="API-MCP."
        description="Give an agent a fixed set of HTTP operations — not an arbitrary HTTP client."
      >
        <a
          className="button-primary"
          href={quickStart}
          target="_blank"
          rel="noopener noreferrer"
        >
          <IconBrandGithub size={18} aria-hidden="true" />
          Read the quick start
        </a>
        <Link href="/products/" className="text-link">
          All NextGridIT products
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </PageIntro>
      <section className="detail-section">
        <h2>What it does.</h2>
        <p className="theme-copy max-w-prose">
          Aegis API-MCP is an MCP-native bridge between an MCP client and an
          HTTP API. You list the endpoints an agent may use in a JSON config
          file; each file becomes one MCP endpoint, one bearer-token boundary
          and one set of tools. The agent calls the tools it was given and
          nothing else, while the upstream API token stays on the server.
        </p>
        <p className="theme-copy max-w-prose mt-4">
          It is the middle path between no API access at all and full arbitrary
          HTTP tooling: keep the upstream API authoritative, make the
          integration surface explicit, and keep the blast radius small.
        </p>
      </section>
      <section className="detail-section">
        <h2>A read-only endpoint, end to end.</h2>
        <p className="theme-copy max-w-prose mb-6">
          The example below exposes one operation on the GitHub API: list issues
          for a repository. It is read-only, and it is the only tool the config
          declares.
        </p>
        <pre className="product-code">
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
        </pre>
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
      <section className="detail-section">
        <h2>What it does not do.</h2>
        <ul className="plain-list">
          {limits.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <section className="detail-section" id="set-it-up">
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
        </div>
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
    </div>
  );
}
