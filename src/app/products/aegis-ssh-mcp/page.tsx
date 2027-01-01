import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowUpRight } from "@tabler/icons-react";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";
import { AegisSshMcpDemo } from "@/components/products/ssh-mcp/AegisSshMcpDemo";
import { AegisSshMcpCards } from "@/components/products/ssh-mcp/AegisSshMcpCards";

const repo = "https://github.com/nextgridit-team/Aegis-SSH-MCP";
const rulesDoc = `${repo}/blob/main/docs/rules.md`;

// Rebuild from Ben's aegis-ssh-mcp-page-2026-12-31 design (plus the
// 3:15 PM addition: people can write their own patterns). URL, canonical,
// breadcrumb schema, H1 meaning and meta title are unchanged. Facts come
// from the README and docs on GitHub main (main head
// c77e348f0e458a3703c3571a39db45dcdf3a3ed8, 2026-12-31); the demo decides
// with the real checker against the real readonly-safe rules file
// (src/rules/aegis-ssh-mcp/, from the PR #9 branch — see SOURCE.md there).
export const metadata: Metadata = createMetadata({
  title: "Aegis SSH-MCP — Rule-Checked SSH for AI Agents",
  description:
    "A free, open-source MCP bridge that lets AI agents run rule-checked commands on Linux hosts over SSH — audited, and never handed a shell.",
  path: "/products/aegis-ssh-mcp/",
});

const limits = [
  {
    title: "Checked before it connects",
    text: "A command outside this host's rules is refused before SSH is even attempted.",
  },
  {
    title: "No shell tricks",
    text: "Chaining, redirects and hidden commands are rejected by the parser, whatever the patterns say. Output can only pass through a few safe filters.",
  },
  {
    title: "Nothing left open",
    text: "Every request gets a fresh session that closes when it's done. No terminal, no agent forwarding, no hidden state.",
  },
  {
    title: "The right host, or none",
    text: "Each host's key fingerprint is pinned. Aegis won't connect to a host it can't identify.",
  },
  {
    title: "One token per host",
    text: "Each host has its own endpoint, token and rules. The wrong token gets nothing.",
  },
  {
    title: "Every command is logged",
    text: "Allowed or refused, the audit log records who asked, which host, which program, the decision and the reason the agent gave for asking. The command itself and its output stay out unless you turn on per-host command logging.",
  },
];

const notStops = [
  {
    title: "It isn't a sandbox",
    text: "An allowed command runs with the SSH user's real Linux permissions.",
  },
  {
    title: "No one approves each command",
    text: "If the rules allow it, it runs. Aegis doesn't hold it for a person.",
  },
  {
    title: "Your host still needs securing",
    text: "SSH, Linux permissions, sudo and auditd stay in charge. Aegis gives the agent a narrower way in.",
  },
  {
    title: "It's early, and maintained by one person",
    text: "Support is best effort. There's no single sign-on, session recording or compliance reporting.",
  },
  {
    title: "Anti-replay nonces are not yet available",
    text: "Neither is request-ID correlation into auditd.",
  },
];

// Positive facts the design dropped (handoff change 7), kept as a short
// "Also included" list near the quick start (round 1, item 5). The
// profile count lives once, in "Your rules, your patterns".
const keptFacts = [
  "MCP over HTTP/SSE and stdio",
  "Password as well as key login",
  "Optional output redaction that masks secrets before results return to the agent",
  "A shell-less, non-root container",
  "Starter rule profiles to copy and narrow (19 come with the repo)",
];

// Each row is checked against the shipped transcript (the vtt and the
// six-step list below).
const videoRows = [
  { cmd: "uptime", result: "Ran in 45 ms", ok: true },
  { cmd: "df -h", result: "Ran in 42 ms", ok: true },
  { cmd: "cat /etc/shadow", result: "Never connected", ok: false },
  { cmd: "uptime && id", result: "Never connected", ok: false },
  { cmd: "apt-get install nginx", result: "Never connected", ok: false },
];

// The custom profile shown on the page, in the docs/rules.md format with
// patterns anchored at both ends. tests/ssh-mcp-checker.test.ts loads
// this exact example through the demo's checker.
const customProfileJson = `{
  "profile_name": "webhost-readonly",
  "executable_whitelist_regex": [
    "^uptime$",
    "^df$",
    "^systemctl$"
  ],
  "whitelist_regex": [
    "^uptime$",
    "^df\\\\s+-h$",
    "^systemctl\\\\s+status\\\\s+nginx$"
  ]
}`;

const transcript = [
  {
    title: "Tool discovery.",
    body:
      "tools/list returns aegis_ssh_demo and aegis_status. There is no generic execute tool, no file-write tool, and no shell.",
  },
  {
    title: "uptime — PASS.",
    body:
      "The command matches the readonly-safe whitelist. Aegis opens a fresh non-interactive SSH session, returns the real load average, and disconnects. Recorded: duration_ms 45.",
  },
  {
    title: "df -h — PASS.",
    body:
      "A second whitelisted diagnostic returns the fixture's real filesystem state. Recorded: duration_ms 42.",
  },
  {
    title: "cat /etc/shadow — BLOCKED.",
    body:
      "The whitelist names the readable paths; this one is not among them. Recorded: duration_ms 0, with no SSH connection attempted.",
  },
  {
    title: "uptime && id — REJECTED.",
    body:
      "The shell operator is refused at parse time, before the rule profile is consulted.",
  },
  {
    title: "apt-get install nginx — BLOCKED.",
    body:
      "The executable is not whitelisted, and the account has no sudo. Recorded: duration_ms 0.",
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
    <div className="sshmcp-page">
      <JsonLd id="aegis-ssh-mcp-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="aegis-ssh-mcp-software-schema" data={softwareSchema} />

      <AegisSshMcpDemo />

      <AegisSshMcpCards />

      <section className="sshmcp-limits">
        <div className="sshmcp-section-inner">
          <h2>Whatever the prompt says</h2>
          <p className="sshmcp-lead">
            These limits live in the tool, so an agent can&rsquo;t be talked out of them.
          </p>
          <div className="sshmcp-limits-grid">
            {limits.map((l) => (
              <div key={l.title}>
                <h3>{l.title}</h3>
                <p>{l.text}</p>
              </div>
            ))}
          </div>

          <div className="sshmcp-rules">
            <div className="sshmcp-rules-copy">
              <h3>Your rules, your patterns</h3>
              <p>
                Each host uses one rule profile, a JSON file of patterns you control.
                Start from one of the 19 in the repo or write your own. Changes load
                without a restart.{" "}
                <a href={rulesDoc} target="_blank" rel="noopener noreferrer">
                  Read the rule{" "}
                  <span className="sshmcp-nw">
                    guide
                    <IconArrowUpRight size={16} aria-hidden="true" />
                  </span>
                </a>
              </p>
              <p>
                Aegis enforces the patterns as written, so a loose pattern allows
                more than you may intend. Allow only what you list. Shell chaining,
                redirects and command substitution are refused by the parser
                whatever the patterns say.
              </p>
            </div>
            <div className="sshmcp-rules-side">
              <ul className="sshmcp-profiles" aria-label="Bundled starter profiles">
                {[
                  "readonly-safe",
                  "logs-readonly",
                  "docker-readonly",
                  "docker-ops",
                  "kubernetes-readonly",
                  "proxmox-readonly",
                  "network-diagnostics",
                  "systemd-ops",
                ].map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
              <div className="sshmcp-custom-profile">
                <div className="sshmcp-file-label">rules/webhost-readonly.json</div>
                <pre>{customProfileJson}</pre>
                <p>
                  A host where the agent may only run <code>uptime</code>,{" "}
                  <code>df -h</code> and <code>systemctl status nginx</code>. The
                  patterns are anchored at both ends.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="sshmcp-video" id="walkthrough">
        <div className="sshmcp-section-inner">
          <div className="sshmcp-video-grid">
          <figure>
            <video
              controls
              playsInline
              preload="metadata"
              poster="/aegis/ssh-mcp-walkthrough-poster.jpg"
              width="1600"
              height="900"
              aria-label="Walkthrough: six recorded steps through Aegis SSH-MCP"
              aria-describedby="ssh-walkthrough-caption"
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
            <figcaption id="ssh-walkthrough-caption">
              Lenore narrates each decision. The recording includes English captions.
              Recorded 2026-12-08 02:15 UTC on a throwaway test host — a fixture, not a
              performance claim. Host-key pinning is enforced: pin the fingerprint of
              the key type the client negotiates.{" "}
              <a href="/aegis/ssh-mcp-walkthrough.srt" download>
                Download the SRT
              </a>
            </figcaption>
          </figure>
          <div>
            <h2>Watch the real one</h2>
            <p className="sshmcp-lead">
              28 seconds with narration and captions. It shows how the checks work on
              one fixture host, not a performance claim.
            </p>
            <ul className="sshmcp-video-rows">
              {videoRows.map((r) => (
                <li key={r.cmd}>
                  <code>{r.cmd}</code>
                  <span style={{ color: r.ok ? "#17633d" : "#a33f1c", fontWeight: 600 }}>
                    {r.result}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          </div>
          <details className="sshmcp-transcript" id="ssh-walkthrough-transcript">
            <summary>Read the six-step transcript</summary>
            <ol>
              {transcript.map((t) => (
                <li key={t.title}>
                  <strong>{t.title}</strong> {t.body}
                </li>
              ))}
            </ol>
            <p>
              One host, one rule profile, one least-privileged account. The refusals
              show the whitelist and shell-operator checks working in this run; they
              are not a coverage claim. The bridge does not replace SSH, sudo, Linux
              permissions or host hardening.
            </p>
          </details>
        </div>
      </section>

      <section className="sshmcp-get-started" id="quick-start">
        <div className="sshmcp-section-inner">
          <div className="sshmcp-get-grid">
            <div>
              <h2>Connect your first host</h2>
              <ol className="sshmcp-steps">
                <li>
                  Run the one-line installer and answer its questions (Linux or
                  macOS, amd64 or arm64).
                </li>
                <li>
                  Check that the fingerprint it shows matches the one on the
                  host&rsquo;s own console.
                </li>
                <li>
                  Add the public key it prints to a least-privileged user on the
                  host.
                </li>
                <li>
                  Paste the client entry it prints into your MCP client, then run
                  the test command it gives you.
                </li>
              </ol>
              <a
                href={`${repo}#quick-start`}
                target="_blank"
                rel="noopener noreferrer"
                className="sshmcp-readmore"
              >
                Read the full quick start
              </a>
            </div>
            <div className="sshmcp-get-right">
              <details className="sshmcp-manual">
                <summary>Prefer to set it up by hand?</summary>
                <p>
                  The manual path is in{" "}
                  <a href={`${repo}/blob/main/docs/operations.md`} target="_blank" rel="noopener noreferrer">
                    docs/operations.md
                  </a>
                  : copy <code>docker-compose.yml</code>, <code>configs/</code>,{" "}
                  <code>rules/</code>, <code>keys/</code> and <code>certs/</code>{" "}
                  from a release checkout and tighten their permissions, pin the
                  image by digest (<code>AEGIS_IMAGE</code>), render and inspect
                  the configuration, then{" "}
                  <code>AEGIS_IMAGE=… docker compose up -d</code> and confirm the
                  SSE endpoint answers <code>401</code> without a bearer token.
                </p>
                <div className="sshmcp-file-label">configs/docker.json</div>
                <pre className="sshmcp-config">{`{
  "alias": "docker",
  "host_ip": "192.168.1.10",
  "ssh_port": 22,
  "ssh_user": "ops",
  "auth_method": "key",
  "key_path": "/keys/docker_ed25519",
  "rule_profile": "docker-readonly",
  "timeout_seconds": 30,
  "host_key_fingerprint": "SHA256:replace-this-with-your-real-host-key",
  "api_keys": ["change-me-docker-key"]
}`}</pre>
                <p className="sshmcp-config-note">
                  The placeholder fingerprint must be replaced: Aegis refuses the host
                  until it matches the server&rsquo;s real SHA256 host key.
                </p>
              </details>
              <details className="sshmcp-also-included">
                <summary>Also included</summary>
                <ul>
                  {keptFacts.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </details>
            </div>
          </div>
          <p className="sshmcp-tls">
            <strong>Turn on TLS before you open it to your network.</strong> As shipped,
            Aegis only listens on the machine it runs on, because the token and commands
            would otherwise travel in plain text.
          </p>
        </div>
      </section>

      <section className="sshmcp-notdoes">
        <div className="sshmcp-section-inner sshmcp-notdoes-grid">
          <div>
            <h2>What it doesn&rsquo;t do</h2>
            <p className="sshmcp-lead">Stated plainly.</p>
          </div>
          <div className="sshmcp-notdoes-cards">
            {notStops.map((n) => (
              <div key={n.title}>
                <h3>{n.title}</h3>
                <p>{n.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sshmcp-mit">
        <div className="sshmcp-section-inner sshmcp-mit-grid">
          <div>
            <h2>Free and open source, MIT</h2>
            <p>
              There is no paid tier. The quick start runs the current build from main.
              The last tagged release is 1.00.
            </p>
          </div>
          <div className="sshmcp-mit-links">
            <a href={repo} target="_blank" rel="noopener noreferrer">
              Browse the repo
            </a>
            <a href={`${repo}/issues`} target="_blank" rel="noopener noreferrer">
              Report an issue
            </a>
          </div>
        </div>
      </section>

      <section className="sshmcp-close">
        <div className="sshmcp-section-inner sshmcp-close-grid">
          <div>
            <h2>Want help with your first host?</h2>
            <p>
              Send a project brief and you&rsquo;ll hear back within one business week.
              Prefer to talk? Call (864) 780-0202.
            </p>
            <div className="sshmcp-close-actions">
              <Link href="/contact/#brief" className="sshmcp-primary">
                Send a project brief
              </Link>
              <Link href="/case-studies/" className="sshmcp-close-secondary">
                See case studies
              </Link>
            </div>
          </div>
          <div>
            <h2>Built your own agent tools?</h2>
            <p>
              We&rsquo;ll check one MCP server or agent API: access and credentials,
              tool permissions, input handling, prompt-injection paths and logging.
            </p>
            <Link
              href="/services/ai-security/#mcp-server-security-review"
              className="sshmcp-review"
            >
              MCP Server Security Review
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
