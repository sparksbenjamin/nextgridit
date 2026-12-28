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
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";
import { Breadcrumbs } from "@/components/content/Breadcrumbs";

const repo = "https://github.com/nextgridit-team/Aegis-SSH-MCP";
const docs = `${repo}/blob/main/docs`;

export const metadata: Metadata = createMetadata({
  title: "Aegis SSH-MCP — Safe SSH for AI Agents",
  description:
    "A free, open-source MCP bridge that lets AI agents run rule-checked commands on Linux hosts over SSH — audited, and never handed a shell.",
  path: "/products/aegis-ssh-mcp/",
});

const boundaries = [
  {
    title: "Client to gateway",
    text: "Fixed-host endpoints are isolated: each has its own Bearer API key, and a key for one fixed host cannot run commands on another. Dynamic profiles are different — the aegis_ssh_<alias> tool takes a host argument, so one dynamic key can reach any host that profile's SSH user can reach.",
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
  "16 bundled rule profiles",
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
  "Anti-replay nonces and request-ID correlation into auditd are not yet available.",
];

export default function AegisSshMcpPage() {
  const breadcrumb = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
    { name: "Aegis SSH-MCP", path: "/products/aegis-ssh-mcp/" },
  ];
  const breadcrumbSchema = createBreadcrumbSchema(breadcrumb);
  const softwareSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Aegis SSH-MCP",
    description:
      "A free, open-source MCP bridge that lets AI agents run rule-checked commands on Linux hosts over SSH — audited, and never handed a shell.",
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
      <Breadcrumbs items={breadcrumb} />
      <PageIntro
        eyebrow="1.00 · Free · Open source · MIT licensed"
        title="Aegis"
        accent="SSH-MCP."
        description="SSH your AI agent can use — without giving it a shell."
      >
        <a className="text-link" href="#quick-start">
          Jump to the quick start
          <IconArrowRight size={17} aria-hidden="true" />
        </a>
      </PageIntro>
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
          <li>The gateway checks the Bearer token for the requested endpoint.</li>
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
        <figure className="mt-6">
          <img
            src="/aegis/ssh-mcp-operator-flow.svg"
            width="1440"
            height="1080"
            alt="An MCP client calls a per-host endpoint with a bearer token. Seven bridge stages: token check; parse the command into arguments; reject shell operators; apply the host rule profile blacklist then whitelist; open a fresh non-interactive SSH session with a pinned host key; run, capture and optionally redact output; write an audit line. The bridge reaches a least-privileged Linux account with no sudo and key-only authentication; configs and rules hot-reload."
            loading="lazy"
            className="w-full rounded-xl"
          />
          <figcaption className="theme-copy mt-2 text-xs">
            One endpoint, token and rule profile per host.{" "}
            <a className="text-link" href="/aegis/ssh-mcp-operator-flow.svg">
              Open the diagram full size
              <IconArrowUpRight size={15} aria-hidden="true" />
            </a>
          </figcaption>
        </figure>
      </section>
      <section className="detail-section" id="walkthrough">
        <h2>Six steps on one host.</h2>
        <p className="theme-copy max-w-prose">
          A 28-second capture from a throwaway local deployment: the published
          bridge image, a fixture SSH host with a key-only, no-sudo account, and
          one host config on the shipped readonly-safe profile. It shows tool
          discovery, two allowed diagnostics, a refused sensitive read, a
          rejected shell chain, and a package install that never reaches the
          host. This is a fixture, not a coverage or performance claim.
        </p>
        <figure className="mt-6">
          <video
            controls
            playsInline
            preload="metadata"
            poster="/aegis/ssh-mcp-walkthrough-poster.jpg"
            width="1600"
            height="900"
            aria-label="Walkthrough: six recorded steps through Aegis SSH-MCP"
            aria-describedby="ssh-walkthrough-caption"
            className="w-full rounded-xl bg-[#0d1117]"
          >
            <source src="/aegis/ssh-mcp-walkthrough.mp4" type="video/mp4" />
            <track
              default
              kind="captions"
              src="/aegis/ssh-mcp-walkthrough.vtt"
              srcLang="en"
              label="English captions"
            />
            <p>
              Your browser cannot play this video.{" "}
              <a href="#ssh-walkthrough-transcript">Read the transcript</a>.
            </p>
          </video>
          <figcaption id="ssh-walkthrough-caption" className="theme-copy mt-2 text-xs">
            Lenore narrates each decision. The recording includes English captions. Recorded
            2026-12-08 02:15 UTC. Host-key pinning is enforced: pin the
            fingerprint of the key type the client negotiates.{" "}
            <a
              className="text-link"
              href="/aegis/ssh-mcp-walkthrough.srt"
              download
            >
              Download the SRT
            </a>
          </figcaption>
        </figure>
        <details
          className="mt-4 rounded-xl border border-[var(--border)] p-4"
          id="ssh-walkthrough-transcript"
        >
          <summary className="cursor-pointer font-medium">
            Read the six-step transcript
          </summary>
          <ol className="plain-list mt-4">
            <li>
              <strong>Tool discovery.</strong> <code>tools/list</code> returns{" "}
              <code>aegis_ssh_demo</code> and <code>aegis_status</code>. There is
              no generic execute tool, no file-write tool, and no shell.
            </li>
            <li>
              <strong>uptime — PASS.</strong> The command matches the readonly-safe
              whitelist. Aegis opens a fresh non-interactive SSH session, returns
              the real load average, and disconnects. Recorded:{" "}
              <code>duration_ms 45</code>.
            </li>
            <li>
              <strong>df -h — PASS.</strong> A second whitelisted diagnostic
              returns the fixture&apos;s real filesystem state. Recorded:{" "}
              <code>duration_ms 42</code>.
            </li>
            <li>
              <strong>cat /etc/shadow — BLOCKED.</strong> The whitelist names the
              readable paths; this one is not among them. Recorded:{" "}
              <code>duration_ms 0</code>, with no SSH connection attempted.
            </li>
            <li>
              <strong>uptime &amp;&amp; id — REJECTED.</strong> The shell operator
              is refused at parse time, before the rule profile is consulted.
            </li>
            <li>
              <strong>apt-get install nginx — BLOCKED.</strong> The executable is
              not whitelisted, and the account has no sudo. Recorded:{" "}
              <code>duration_ms 0</code>.
            </li>
          </ol>
          <p className="theme-copy mt-4 text-sm">
            One host, one rule profile, one least-privileged account. The
            refusals show the whitelist and shell-operator checks working in this
            run; they are not a coverage claim. The bridge does not replace SSH,
            sudo, Linux permissions or host hardening.
          </p>
        </details>
      </section>
      <section className="detail-section">
        <h2>The tool surface.</h2>
        <p className="theme-copy max-w-prose">
          Each fixed host is its own MCP endpoint —{" "}
          <code>/mcp/&lt;alias&gt;/sse</code> — with one host-scoped tool.
          Dynamic profiles expose <code>aegis_ssh_&lt;alias&gt;</code> and take{" "}
          <code>host</code> and <code>command</code> arguments.
        </p>
        <Link className="text-link" href={`${repo}#core-concepts`}>
          Read Core concepts
          <IconArrowUpRight size={17} aria-hidden="true" />
        </Link>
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
      <section className="detail-section" id="quick-start">
        <h2>Quick start.</h2>
        <p className="theme-copy max-w-prose mb-4">
          Aegis runs from the Compose file in the repository; the release image
          is published to GitHub Container Registry. These are the same steps as
          the repository README.
        </p>
        <ol className="plain-list">
          <li>
            Create <code>configs/</code> and <code>keys/</code> next to{" "}
            <code>docker-compose.yml</code> — plus <code>certs/</code> only if
            you enable TLS. The bundled <code>rules/</code> profiles are ready to
            use.
          </li>
          <li>
            Put the SSH private key for a dedicated, least-privileged user in{" "}
            <code>keys/</code>, then add a host config such as{" "}
            <code>configs/docker.json</code>: the alias, <code>ssh_user</code>,{" "}
            <code>key_path</code>, one of the bundled read-only{" "}
            <code>rule_profile</code> names, and the host&apos;s real{" "}
            <code>SHA256:</code> fingerprint. A config whose fingerprint does not
            match makes the gateway refuse to start.
          </li>
          <li>
            Start it with <code>docker compose pull</code> and{" "}
            <code>docker compose up -d</code>;{" "}
            <code>docker compose logs -f aegis-ssh-mcp</code> follows the log.
            The shipped Compose file publishes the SSE port on loopback only with
            TLS disabled — enable TLS before publishing it further.
          </li>
          <li>
            Point the MCP client at{" "}
            <code>http://localhost:8443/mcp/&lt;alias&gt;/sse</code> with the
            bearer token from that host&apos;s <code>api_keys</code>.
          </li>
        </ol>
      </section>
      <section className="detail-section">
        <h2>Fit, plainly.</h2>
        <p className="theme-copy max-w-prose mb-4">
          This is not built for environments that require human approval before
          a command runs, SSO, session recording, or compliance evidence. If you
          need those, it is the wrong tool today.
        </p>
        <p className="theme-copy max-w-prose mb-3">
          If you accept rule-checked execution, deploy it read-only with a
          dedicated least-privileged SSH user. Assign one of the bundled
          read-only profiles:
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            "readonly-safe",
            "debian-readonly",
            "ubuntu-readonly",
            "rhel-readonly",
            "proxmox-readonly",
            "docker-readonly",
            "kubernetes-readonly",
            "logs-readonly",
            "package-readonly",
          ].map((profile) => (
            <span
              key={profile}
              className="theme-chip px-3 py-1 font-mono text-xs"
            >
              {profile}
            </span>
          ))}
        </div>
        <p className="theme-copy max-w-prose mt-4">
          Host permissions, sudoers and auditd stay the final boundary.
        </p>
        <a
          href={`${repo}#quick-start`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-link"
        >
          Getting started with Aegis SSH-MCP
          <IconArrowUpRight size={17} aria-hidden="true" />
        </a>
      </section>
      <section className="detail-section">
        <h2>Honest limitations.</h2>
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
          <Link
            href="/services/ai-security/#mcp-server-security-review"
            className="text-link"
          >
            MCP Server Security Review
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
          <a
            href={`${repo}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            Report an issue
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
      </section>

      <ProjectCTA title="Ready to try rule-checked access on one host?" />
    </div>
  );
}
