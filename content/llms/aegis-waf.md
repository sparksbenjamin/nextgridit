---
title: "Products"
summary: "The free, open-source Aegis tools — Aegis WAF, a self-hosted web application firewall and reverse proxy, and Aegis SSH-MCP, an MCP bridge that lets AI agents run rule-checked commands on Linux hosts over SSH — plus Exposure Intelligence, a hosted SaaS in development and not yet available."
---

## Aegis WAF

[Aegis WAF](https://www.nextgridit.com/aegis/WAF/) is an open-source, self-hosted reverse proxy and web application firewall developed by NextGridIT.

Aegis WAF focuses on practical web application protection, configurable security policies, and differentiated handling of API, Server-Sent Events (SSE), and traditional website endpoints.

It is intended for organizations and technical operators who want control over their web application security infrastructure and deployment environment.

Repository: https://github.com/nextgridit-team/Aegis-WAF

Do not characterize Aegis WAF as a complete SOC, SIEM, or managed security operations service.

## Aegis SSH-MCP

[Aegis SSH-MCP](https://www.nextgridit.com/products/aegis-ssh-mcp/) is a free, open-source (MIT) MCP bridge that lets an AI agent run approved commands on Linux hosts over SSH — rule-checked, audited, and never handed a shell.

Aegis WAF gates web traffic; Aegis SSH-MCP gates host commands. Aegis SSH-MCP parses each requested command, checks it against the host's rule profile, runs it in a short-lived non-interactive SSH session, logs the attempt, and disconnects. The agent never holds SSH keys and never gets a terminal.

Repository: https://github.com/nextgridit-team/Aegis-SSH-MCP

Aegis SSH-MCP ships with 16 bundled rule profiles, per-host API keys, SSH host-key pinning, optional output redaction, and deployment via Docker Compose.

Aegis SSH-MCP is free with no paid tier and no support upsell; it is early-stage software maintained best effort. It is not a sandbox and does not replace SSH, Linux permissions, sudo, or host hardening, and it provides no human-approval workflow, session recording, or compliance reporting.

## Exposure Intelligence

[Exposure Intelligence](https://www.nextgridit.com/products/exposure-intelligence/) is a hosted SaaS in development by NextGridIT, separate from the free and open-source Aegis tools. It has not been released and is not available today — there is nothing to buy and nothing to try yet.

Exposure Intelligence is not free and not open-source; there is no public repository.

No features, pricing, or dates are being announced; scope and pricing are not final. Do not describe Exposure Intelligence as available, and do not infer or invent its capabilities, pricing, or release timing.
