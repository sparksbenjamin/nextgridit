import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconBrandGithub,
  IconShieldCheck,
} from "@tabler/icons-react";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";
import { Breadcrumbs } from "@/components/content/Breadcrumbs";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { BandFacts } from "@/components/site-style/BandFacts";

const repo = "https://github.com/nextgridit-team/Aegis-SSH-MCP";
const docs = `${repo}/blob/main/docs`;

// Row F (2026-12-29): copy from Content's note, written against the README
// at e97d16b4 and the safety map (row D: PASS). First screen states the
// enforcement idea; each section answers in order what it is / what the
// tool refuses / how that works / what it does not stop / how to start /
// where it stands. Title is SEO-ruled ("Rule-Checked SSH for AI Agents").
export const metadata: Metadata = createMetadata({
  title: "Aegis SSH-MCP — Rule-Checked SSH for AI Agents",
  description:
    "A free, open-source MCP bridge that lets AI agents run rule-checked commands on Linux hosts over SSH — audited, and never handed a shell.",
  path: "/products/aegis-ssh-mcp/",
});

const refusals = [
  {
    title: "A command outside the host's rule profile is refused before SSH is attempted.",
    text: "Each host points at one rule profile; starter profiles (readonly, ops, docker, proxmox, kubernetes, network-diagnostics and more) ship in the repo.",
  },
  {
    title: "Shell behaviour is refused, not assumed away.",
    text: "Chaining, redirects and command substitution are rejected during parsing; only a limited set of pipeline filters is allowed; executable, argument and full-command blacklists then whitelists apply.",
  },
  {
    title: "The agent never gets a shell.",
    text: "No persistent shell, no pseudo-terminal, no SSH agent forwarding, no hidden session state — a fresh non-interactive session per request.",
  },
  {
    title: "Unpinned hosts are refused.",
    text: "A host config without a valid pinned host key fails to load and the gateway will not dial it; dynamic profiles refuse unlisted hosts before connecting.",
  },
  {
    title: "Wrong token, no access.",
    text: "Each host endpoint requires its own bearer token.",
  },
  {
    title: "Every attempt is logged — allowed or refused.",
    text: "The audit log records what was asked and what happened, whichever way it went.",
  },
];

const notStops = [
  {
    title: "It is not a sandbox.",
    text: "No full OS-level sandboxing: a command allowed by the profile runs with the SSH user's real Linux permissions.",
  },
  {
    title: "There is no human approval step.",
    text: "An allowed command runs; Aegis does not hold it for a person.",
  },
  {
    title: "It does not replace your host's security.",
    text: "SSH, Linux permissions, sudo, auditd and host hardening stay in charge — Aegis keeps them in charge while giving the agent a narrower way in.",
  },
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
    <>
      <OpeningBand
        eyebrow="1.00 · Free · Open source · MIT licensed"
        title="Aegis SSH-MCP."
        headline="Let an AI agent run approved SSH commands on your Linux hosts — without handing it a shell, a terminal, or your keys."
        breadcrumb={<Breadcrumbs items={breadcrumb} />}
        drawing={<BandFacts rows={[["Version", "1.00"], ["Price", "Free"], ["License", "MIT"]]} />}
      >
          <div className="style-band-actions">
        <p className="theme-copy max-w-prose mt-4">
                  The limits are in the tool, not the prompt: every command is
                  checked against the host&rsquo;s rule profile before SSH is even
                  attempted, chaining and redirects are refused, the host key is
                  pinned, the session is short-lived, and every attempt is logged.
                  What the prompt says does not change what the gateway allows.
                </p>
                <div className="product-actions">
                  <a className="text-link" href="#quick-start">
                    Jump to the quick start
                    <IconArrowRight size={17} aria-hidden="true" />
                  </a>
                  <a
                    href={repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link"
                  >
                    Explore on GitHub
                    <IconArrowUpRight size={17} aria-hidden="true" />
                  </a>
                </div>
          </div>
        </OpeningBand>
    <div className="page-shell container">
      <JsonLd id="aegis-ssh-mcp-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="aegis-ssh-mcp-software-schema" data={softwareSchema} />


      <section className="detail-section" id="what-it-is">
        <p className="eyebrow mb-3">What it is</p>
        <h2>A bridge, not a terminal.</h2>
        <p className="theme-copy max-w-prose">
          A small MCP-native bridge between your MCP client and your
          servers. Your agent asks Aegis to run a command; Aegis checks it,
          opens a short-lived SSH session only if the command is allowed,
          returns the result, and disconnects. It is built for people who
          want agentic infrastructure workflows without giving an AI
          unrestricted terminal access.
        </p>
      </section>

      <section className="detail-section" id="what-it-refuses">
        <p className="eyebrow mb-3">What the tool refuses</p>
        <h2>The prompt asks. Aegis refuses.</h2>
        <p className="theme-copy max-w-prose">
          The refusals hold whatever the agent is told to do:
        </p>
        <div className="resource-grid">
          {refusals.map((boundary) => (
            <article key={boundary.title} className="related-link">
              <IconShieldCheck size={22} stroke={1.5} aria-hidden="true" />
              <h3>{boundary.title}</h3>
              <p>{boundary.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="detail-section" id="how-that-works">
        <p className="eyebrow mb-3">How that works</p>
        <h2>Checked before it ever connects.</h2>
        <p className="theme-copy max-w-prose">
          For each command request: bearer-token check → parse →
          shell-feature rejection → rule-profile check → only then a fresh,
          non-interactive SSH session → run, capture, log, disconnect. The
          validation happens before Aegis even connects to the host. Aegis
          itself runs as a shell-less distroless container, non-root.
        </p>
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

      <section className="detail-section" id="what-it-does-not-stop">
        <p className="eyebrow mb-3">What it does not stop</p>
        <h2>Stated plainly.</h2>
        <div className="resource-grid">
          {notStops.map((item) => (
            <article key={item.title} className="related-link">
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="detail-section" id="quick-start">
        <h2>Quick start.</h2>
        <p className="theme-copy max-w-prose mb-4">
          Aegis runs from the Compose file in the repository; the release
          image is published to GitHub Container Registry. These are the
          same steps as the repository README.
        </p>
        <ol className="plain-list">
          <li>
            Create <code>configs/</code> and <code>keys/</code> next to{" "}
            <code>docker-compose.yml</code> — plus <code>certs/</code> only
            if you enable TLS. The bundled <code>rules/</code> profiles are
            ready to use.
          </li>
          <li>
            Put the SSH private key for a dedicated, least-privileged user
            in <code>keys/</code>, then add a host config such as{" "}
            <code>configs/docker.json</code>: the alias,{" "}
            <code>ssh_user</code>, <code>key_path</code>, one of the
            bundled read-only <code>rule_profile</code> names, and the
            host&rsquo;s real <code>SHA256:</code> fingerprint. A config
            whose fingerprint does not match makes the gateway refuse to
            start.
          </li>
          <li>
            Start it with <code>docker compose pull</code> and{" "}
            <code>docker compose up -d</code>;{" "}
            <code>docker compose logs -f aegis-ssh-mcp</code> follows the
            log. The shipped Compose file publishes the SSE port on
            loopback only with TLS disabled — enable TLS before publishing
            it further.
          </li>
          <li>
            Point the MCP client at{" "}
            <code>http://localhost:8443/mcp/&lt;alias&gt;/sse</code> with
            the bearer token from that host&rsquo;s{" "}
            <code>api_keys</code>.
          </li>
        </ol>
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

      <section className="detail-section" id="where-it-stands">
        <p className="eyebrow mb-3">Where it stands</p>
        <h2>An early-stage API and an operational runtime.</h2>
        <p className="theme-copy max-w-prose">
          What ships: MCP over HTTP/SSE and stdio transports; 16 bundled
          rule profiles; hot reload of configs and rules — rule updates
          need no restart; SSH key authentication (Ed25519/RSA) and
          password authentication; host-key fingerprint pinning; optional
          output redaction that masks secrets before results return to the
          agent; deployment via Docker Compose. MIT licensed, free and open
          source, no paid tier.
        </p>
        <p className="theme-copy max-w-prose mt-4">
          Honest limits: maintained best-effort by a single maintainer; no
          SSO, session recording, or compliance reporting. Anti-replay
          nonces and request-ID correlation into auditd are not yet
          available.
        </p>
      </section>

      <section className="detail-section" id="walkthrough">
        <p className="eyebrow mb-3">Recorded walkthrough</p>
        <h2>Six steps on one host.</h2>
                  <p className="theme-copy max-w-prose">
          A 28-second capture from a throwaway local deployment: the
          published bridge image, a fixture SSH host with a key-only,
          no-sudo account, and one host config on the shipped readonly-safe
          profile. It shows tool discovery, two allowed diagnostics, a
          refused sensitive read, a rejected shell chain, and a package
          install that never reaches the host.</p>
      <p className="theme-copy max-w-prose">
        This is a fixture, not a
          coverage or performance claim.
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
            Lenore narrates each decision. The recording includes English
            captions. Recorded 2026-12-08 02:15 UTC. Host-key pinning is
            enforced: pin the fingerprint of the key type the client
            negotiates.{" "}
            <a className="text-link" href="/aegis/ssh-mcp-walkthrough.srt" download>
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
              returns the fixture&rsquo;s real filesystem state. Recorded:{" "}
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

      <section className="detail-section" id="agent-tools">
        <p className="eyebrow mb-3">One offer</p>
        <h2>Built your own agent tools?</h2>
        <p className="theme-copy max-w-prose">
          Want them checked? The{" "}
          <Link
            className="text-link"
            href="/services/ai-security/#mcp-server-security-review"
          >
            MCP Server Security Review
          </Link>{" "}
          checks one MCP server or agent API — access and credentials, tool
          permissions, input handling, prompt-injection paths and logging.
        </p>
      </section>

      <section className="detail-section">
        <h2>See how this kind of work is written up.</h2>
        <p className="theme-copy max-w-prose">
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
    </>
  );
}
