import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconBrandGithub,
  IconShieldCheck,
} from "@tabler/icons-react";
import { PageIntro } from "@/components/content/PageIntro";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";

const repo = "https://github.com/nextgridit-team/Aegis-SSH-MCP";
const docs = `${repo}/blob/main/docs`;

export const metadata: Metadata = createMetadata({
  title: "Aegis SSH-MCP — Safe SSH for AI Agents",
  description:
    "A free, open-source MCP bridge that lets AI agents run approved commands on Linux hosts over SSH — rule-checked, audited, and never handed a shell.",
  path: "/products/aegis-ssh-mcp/",
});

const boundaries = [
  {
    title: "Client to gateway",
    text: "Each host is its own endpoint with its own Bearer API key — a key for one host cannot run commands on another.",
  },
  {
    title: "Gateway to host",
    text: "Standard SSH with key or password authentication, and optional host-key pinning that aborts the connection if the host key changes. Private keys stay on the gateway and never reach the agent.",
  },
  {
    title: "Gateway container",
    text: "A shell-less distroless image running as a non-root user, with no shells or package managers inside.",
  },
  {
    title: "Target host",
    text: "Aegis SSH-MCP is a bridge, not a sandbox. The target's own Linux permissions, sudoers, and auditd enforce the final boundary — a dedicated least-privileged SSH user is the documented recommendation.",
  },
];

const shipped = [
  "MCP over HTTP/SSE and stdio transports",
  "17 bundled rule profiles (Debian, Ubuntu, RHEL, Proxmox, Docker, Kubernetes, network diagnostics, logs)",
  "Hot reload of configs and rules — rule updates need no restart",
  "SSH key authentication (Ed25519/RSA) and password authentication",
  "Host-key fingerprint pinning",
  "Optional output redaction that masks secrets before results return to the agent",
  "Deployment via Docker Compose",
];

const limits = [
  "Early stage: an early-stage API and an operational runtime, maintained best-effort by a single maintainer.",
  "No human-approval workflow: commands are rule-checked, not approved by a person before running.",
  "Not a sandbox: the target host's own permissions remain the real boundary.",
  "No SSO, session recording, or compliance reporting.",
  "Anti-replay nonces and request-ID correlation into auditd are on the TODO list, not shipped.",
];

export default function AegisSshMcpPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
    { name: "Aegis SSH-MCP", path: "/products/aegis-ssh-mcp/" },
  ]);
  const softwareSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Aegis SSH-MCP",
    description:
      "A free, open-source MCP bridge that lets AI agents run approved commands on Linux hosts over SSH — rule-checked, audited, and never handed a shell.",
    url: `${siteConfig.url}/products/aegis-ssh-mcp/`,
    sameAs: repo,
    applicationCategory: "SecurityApplication",
    operatingSystem: "Linux",
    isAccessibleForFree: true,
    license: `${repo}/blob/main/LICENSE`,
    author: {
      "@type": "Organization",
      name: "nextgridit-team",
      url: "https://github.com/nextgridit-team",
    },
  };

  return (
    <div className="page-shell container">
      <JsonLd id="aegis-ssh-mcp-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="aegis-ssh-mcp-software-schema" data={softwareSchema} />
      <PageIntro
        eyebrow="Free · Open source · Early stage"
        title="Aegis"
        accent="SSH-MCP."
        description="SSH your AI agent can use — without giving it a shell."
      />
      <section className="detail-section">
        <h2>What it does.</h2>
        <p className="theme-copy max-w-prose">
          Aegis SSH-MCP is an MCP-native bridge between an MCP client and
          your Linux hosts. When an agent requests a command, the request is
          checked against that host&apos;s rule profile, run in a fresh
          non-interactive SSH session, logged, and disconnected. No persistent
          shell is ever handed to the agent — the agent never holds your SSH
          keys and never gets a terminal.
        </p>
      </section>
      <section className="detail-section">
        <h2>How it works.</h2>
        <ol className="plain-list">
          <li>The gateway checks the Bearer token for that host endpoint.</li>
          <li>
            The command is parsed, and unsafe shell behavior — chaining,
            redirects, command substitution — is rejected before anything runs.
          </li>
          <li>
            The parsed command is checked against the host&apos;s rule profile:
            blacklist first, whitelist second. If any check fails, SSH is
            never attempted.
          </li>
          <li>A short-lived, non-interactive SSH session runs the command.</li>
          <li>
            The result returns to the agent, the attempt lands in the audit
            log — allowed and rejected both — and the session disconnects.
          </li>
        </ol>
      </section>
      <section className="detail-section">
        <h2>Security boundaries.</h2>
        <div className="resource-grid">
          {boundaries.map((boundary) => (
            <article key={boundary.title} className="related-link">
              <IconShieldCheck size={22} stroke={1.5} aria-hidden="true" />
              <h3>{boundary.title}</h3>
              <p>{boundary.text}</p>
            </article>
          ))}
        </div>
        <Link className="text-link" href={`${docs}/security.md`}>
          Read the security model
          <IconArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </section>
      <section className="detail-section">
        <h2>What ships today.</h2>
        <ul className="check-list">
          {shipped.map((item) => (
            <li key={item}>
              <IconArrowRight size={18} aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <Link className="text-link" href={`${docs}/rules.md`}>
          Read the rules documentation
          <IconArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </section>
      <section className="detail-section">
        <h2>Honest limitations.</h2>
        <ul className="plain-list">
          {limits.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <section className="detail-section">
        <div className="product-actions">
          <a href={repo} target="_blank" rel="noopener noreferrer" className="button-primary">
            <IconBrandGithub size={18} aria-hidden="true" />
            View on GitHub
          </a>
          <Link href="/products/" className="text-link">
            All NextGridIT products
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
