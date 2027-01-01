---
title: "Products"
summary: "The NextGridIT product portfolio: free, open-source Aegis tools — Aegis WAF, a self-hosted web application firewall and reverse proxy; Aegis SSH-MCP and Aegis API-MCP, MCP bridges for rule-checked SSH commands and configured HTTP operations; and DNS Blocking, generated feeds for existing resolvers — plus the Aegis DNS firewall in development, the Aegis AI DLP preview, and Exposure Intelligence, a hosted SaaS in development and not yet available. Published security research lives in NextGrid Labs."
---

## Aegis WAF

Product hub: https://www.nextgridit.com/products/

[Aegis WAF](https://www.nextgridit.com/products/aegis-waf/) is an open-source, self-hosted reverse proxy and web application firewall developed by NextGridIT. Status: v1.0.1 · free, open source (AGPL-3.0).

Aegis stands between the internet and the websites and apps you run yourself: visitors get in, attacks are stopped. It checks requests with the OWASP attack rules plus any you add, decides who gets in, slows floods and bots, takes care of HTTPS certificates, and shows what happened in a live view, running as two containers (Aegis and PostgreSQL) on your own machine. AI is optional: Aegis works fully without it and has none built in — and if you let an AI agent help run it, the limits are enforced by the tool, not asked for in the prompt. The agent endpoint is off until a person enables it; every key is scoped, expiring and tied to where it connects from; no protection change goes live without a simulation receipt (single-use, two minutes, bound to the exact change and tested configuration); an agent key cannot mint authority; every change is recorded in the audit log; and with the Propose permission — in the newest build only, not in v1.0.1 — an agent can stage a change for a person to approve without being able to apply it. Limits, stated plainly: Enforce keys can still lower protections, a passing simulation is not proof a change is safe, Aegis is not anti-DDoS or a CDN, and no firewall catches everything.

Published results, including the miss: with default protection, tested December 30, 2026 with GoTestWAF and the project's own everyday-request set — attacks stopped 674 of 675 (99.9%, goal 90% or more); harmless tests stopped by mistake 7 of 141 (5.0%, goal 5% or less); everyday requests stopped by mistake 41 of 1,247 (3.3%, goal 3% or less — not met yet). These are lab results, not a promise. One-line install with Docker (the installer can also target Kubernetes/OKD/OpenShift — experimental — and 64-bit ARM is experimental); never put the dashboard on the public internet; new apps start in watch mode.

For people who built their own agent tools, NextGridIT offers the MCP Server Security Review: https://www.nextgridit.com/services/ai-security/#mcp-server-security-review

Aegis WAF focuses on practical web application protection, configurable security policies, and differentiated handling of API, Server-Sent Events (SSE), and traditional website endpoints.

Shipped capabilities include: administrator TOTP MFA with recovery codes and owner/operator/read-only roles; OIDC administrator sign-in (single provider, PKCE) with local password as recovery; an application sign-in gate via OIDC (auth code + PKCE) or LDAP with group/role restrictions and session revocation; per-application client risk scoring with a tier ladder up to a 24-hour block (permanent blocks are never automatic); OpenAPI 3.0/3.1 contract import with Observe-only validation of a documented subset; verified crawler identity (vendor IP ranges, FCrDNS) with optional per-application behavioural bot signals and selective self-hosted image/audio CAPTCHA; a high-availability reference deployment (two replicas behind a TCP load balancer) with optional shared Redis/Dragonfly rate counters; and a management MCP endpoint for AI-agent operation with scoped expiring keys and enforced offline impact simulation before live protection changes. Aegis WAF has no built-in AI inference or traffic analysis. New installations keep 24 hours of traffic-log history by default.

Current limitations (docs/limitations.md, 2026-12-25): request body inspection is bounded (64 KiB custom default, 1 MiB baseline, configurable 4 KiB–1 MiB range); response inspection is opt-in; streaming detections occur after delivery and cannot retract sent bytes; WebSocket and binary-gRPC bodies are not inspected; bot scoring is heuristic and CAPTCHA does not prove bot identity; API contract validation is Observe-only; rate budgets are per replica unless optional Redis/Dragonfly shared counters are configured; no network-layer DDoS, CDN or multi-tenant capability; support is best-effort via GitHub Issues.

It is intended for organizations and technical operators who want control over their web application security infrastructure and deployment environment.

Aegis WAF is free and open source under AGPL-3.0 — free to self-host for as many applications as you like; share changes under the same licence and keep the credit notice. Community rules and the agent skill are MIT, and earlier published versions remain available under MIT. You supply and operate the hosting infrastructure; dependencies retain their own licenses. There is no paid tier.

Repository: https://github.com/nextgridit-team/Aegis-WAF

Do not characterize Aegis WAF as a complete SOC, SIEM, or managed security operations service.

## Aegis SSH-MCP

[Aegis SSH-MCP](https://www.nextgridit.com/products/aegis-ssh-mcp/) is a free, open-source (MIT) MCP bridge that lets an AI agent run rule-checked commands on Linux hosts over SSH — audited, and never handed a shell. Status: free, open source · the quick start runs the current build from main; the last tagged release is 1.00.

The limits are in the tool, not the prompt: every command is checked against the host's rule profile before SSH is even attempted, chaining, redirects and command substitution are refused by the parser whatever the patterns say, the host key is pinned, the session is short-lived, and every command is logged. Allowed or refused, the audit log records who asked, which host, which program, the decision and the reason the agent gave for asking; the command itself and its output stay out unless the operator turns on per-host command logging (off by default), so secrets don't end up in logs by default. What the prompt says does not change what the gateway allows. Aegis SSH-MCP is not a sandbox (a command allowed by the profile runs with the SSH user's real Linux permissions), has no human-approval step, and does not replace SSH, Linux permissions, sudo, auditd or host hardening. Each host uses one rule profile, a JSON file of patterns the operator controls — start from one of the 19 bundled profiles or write your own; a loose pattern allows more than you may intend, so allow only what you list.

Aegis WAF gates web traffic; Aegis SSH-MCP gates host commands. Aegis SSH-MCP parses each requested command, checks it against the host's rule profile, runs it in a short-lived non-interactive SSH session, logs the attempt, and disconnects. The agent never holds SSH keys and never gets a terminal.

Repository: https://github.com/nextgridit-team/Aegis-SSH-MCP — the quick start is a one-line installer (curl …/install.sh | sh) that asks for the first host, creates a dedicated key and token, and has you confirm the host key fingerprint; the manual, digest-pinned path is in docs/operations.md.

Aegis SSH-MCP ships with 19 bundled rule profiles, per-host API keys, SSH host-key pinning, optional output redaction, and deployment via Docker Compose.

Aegis SSH-MCP is free with no paid tier and no support upsell; it is early-stage software maintained best effort. It is not a sandbox and does not replace SSH, Linux permissions, sudo, or host hardening, and it provides no human-approval workflow, session recording, or compliance reporting.

## Aegis API-MCP

[Aegis API-MCP](https://www.nextgridit.com/products/aegis-api-mcp/) is a free, open-source (MIT) MCP bridge that exposes a hand-picked list of HTTP endpoints as MCP tools: one JSON file per upstream API, its own bearer token, and the upstream credentials kept on the server.

The limits are in the tool, not the prompt: only the operations declared in the config file exist as tools — there is no automatic API discovery or introspection — the upstream credential never reaches the agent, and each prefix has its own bearer-token boundary. An agent told to call something undeclared finds that it simply does not exist. Declared operations still run with the upstream credential's full authority (including writes, if declared), responses return as-is with no schema validation or approval workflow, and it does not replace upstream IAM, rate limits or audit controls.

An agent can invoke only the configured HTTP methods and paths; upstream API credentials stay in the config on the server.

Repository: https://github.com/nextgridit-team/Aegis-API-MCP

Aegis API-MCP is at version 1.0, free and open source under the MIT license. Setup and permissions matter: review the configuration before exposing an endpoint.

## DNS Blocking

[DNS Blocking](https://www.nextgridit.com/products/dns-blocking/) provides generated hosts, exact-host security and RPZ feeds you point an existing resolver at — Pi-hole, AdGuard Home, Unbound or NextDNS.

DNS Blocking is a feed product, distinct from operating the resolver: generated feed files, continuously updated, with no release version, SLA, or coverage guarantee. False positives are operationally possible, and removing the subscription undoes it.

Repository: https://github.com/nextgridit-team/DNS_Blocking

## Aegis DNS

[Aegis DNS](https://www.nextgridit.com/products/aegis-dns/) is a self-hosted DNS firewall in development. Status: in development · source public. There is no version tag and no supported release. `main` is public, CI publishes commit-tagged development images for the resolver and management planes, and the local demo builds its own isolated fixture — development artifacts, not a supported release.

The limits are in the tool, not the prompt: credentials are scoped (admin implies respond implies read; evidence implies nothing), the creator of a permanent block cannot activate it (a second, distinct admin approves), temporary blocks carry a time-to-live and expire on their own, and a read+respond credential is not even offered the revert operation — rollback is admin-only, and an admin revert can itself be refused by policy while a stored policy would re-apply the rule. Every change lands in an audit chain that can be verified. It is a working demonstration of the enforcement and audit design, not a production sign-off: no independent security review, no load test beyond synthetic fixtures, no multi-node or HA behaviour. For people who built their own agent tools, NextGridIT offers the MCP Server Security Review: https://www.nextgridit.com/services/ai-security/#mcp-server-security-review

Product direction: an authorized AI agent changes policy through the management API or MCP. The intended operator scenario: an indicator is identified, a scoped block is requested, the DNS answer is verified, and a mistaken indicator can be rolled back. Automated threats compress response time; programmable controls can shorten the path from decision to enforcement.

The public resolver demo verifies DNS blocking and allowing — not an end-to-end agent integration. No measured speed, turnkey closed-loop response, or released MCP endpoint is claimed.

Reviewed public guide: https://github.com/nextgridit-team/Aegis-DNS/blob/main/README.md

Aegis DNS is an independent layer alongside the Aegis WAF, Aegis SSH-MCP and Aegis API-MCP boundaries; each is separately adoptable.

## Aegis AI DLP

[Aegis AI DLP](https://www.nextgridit.com/products/aegis-ai-dlp/) is a self-hosted service. Status: in development · private preview. Not available, with no public install, code download, or launch date; do not describe capabilities beyond its project page. For people who built their own agent tools, NextGridIT offers the MCP Server Security Review: https://www.nextgridit.com/services/ai-security/#mcp-server-security-review

Inquiries: https://www.nextgridit.com/contact/

## Exposure Intelligence

[Exposure Intelligence](https://www.nextgridit.com/products/exposure-intelligence/) is a hosted SaaS in development by NextGridIT, separate from the free and open-source Aegis tools. It has not been released and is not available today — there is nothing to buy and nothing to try yet.

Exposure Intelligence is not open source; there is no public repository.

No features, pricing, or dates are being announced; scope and pricing are not final. Do not describe Exposure Intelligence as available, and do not infer or invent its capabilities, pricing, or release timing.

## Exploit Detections

[Exploit Detections](https://www.nextgridit.com/products/exploit-detections/) is public detection-research documentation for defenders: methodology, gaps and mitigations, with limitations stated. Status: v1.0.0 · detection content. It is published research, listed under NextGrid Labs rather than among the run-it-yourself products.

It is a research resource — not a general-purpose detection product, and not a replacement for vendor signatures or a claim of complete coverage. The repository publishes a v1.0.0 detection package, with methodology, gaps, and mitigations stated.

Repository: https://github.com/nextgridit-team/exploit-detections

Each tool is independently adoptable and enforces its own boundary; there is no shared control plane. DNS Blocking feeds an existing resolver rather than running a boundary of its own. Free and open source (MIT) applies to Aegis SSH-MCP, Aegis API-MCP and DNS Blocking. Aegis WAF is free and open source under AGPL-3.0 — community rules and the agent skill are MIT; earlier published versions stay MIT — not to Exposure Intelligence.
