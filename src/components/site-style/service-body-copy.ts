// Service pages body copy ("What you get" walls split), from
// fleet-ops/handoffs/service-pages-body-copy-2026-12-31.md (Content,
// 2026-12-31). PAGE COPY blocks only, in order, subheadings and lists
// where marked; every limit, price, credential and source sentence is
// the record's own. cyber-insurance-readiness is not here — its body
// copy was ruled in site-alignment-copy-batch1.md.

export type BodyBlock =
  | { subheading: string }
  | { text: string }
  | { list: string[] };

export const SERVICE_BODY_COPY: Record<string, BodyBlock[]> = {
  "staff-security-briefing": [
    { subheading: "Where the damage actually happens" },
    {
      text: "Most security spending protects the infrastructure. The attacks that actually reach a small organization usually arrive through a person: an email written for the one employee who can approve a payment, a text message posing as the owner, a login page that looks like the real one.",
    },
    {
      text: "A firewall cannot help with any of that — and neither can a policy nobody has read.",
    },
    { subheading: "What the session is" },
    {
      text: "The Staff Security Briefing is a single, staff-facing session built for the people who receive those messages, not the people who configure the firewall. It runs 60 to 90 minutes, on-site or remote, and it is scenario-based: real message shapes, real failure moments, and the specific decisions staff are asked to make in each one.",
    },
    { subheading: "What it covers" },
    {
      text: "The session covers the handful of things that cause the real damage in small organizations: phishing that targets the person rather than the technology, how credentials are stolen and reused, why multi-factor authentication is the single most effective control a small organization can turn on.",
    },
    {
      text: "And what to do in the first ten minutes after someone suspects an incident — who to call, what to disconnect, and what not to touch.",
    },
    { subheading: "What it is not" },
    {
      text: "There is no vendor pitch, no product to buy afterward, and no exam — the goal is that the next suspicious email gets slowed down and reported instead of clicked.",
    },
    {
      text: "The Briefing is a fixed, one-time engagement, not a subscription or a training platform, and it is not a certification: staff leave with practical habits, a takeaway one-pager, and an attendance record the organization keeps with its own documentation.",
    },
  ],
  "it-consulting": [
    { subheading: "Decisions, not more hours" },
    {
      text: "Not every technology problem needs more support hours. Most of the expensive ones need a decision made correctly the first time. A consultant's job is to make those decisions cheaper: fewer wrong purchases, fewer dead ends, a plan your people can execute.",
    },
    { subheading: "The decisions that cost money when they are wrong" },
    {
      list: [
        "A growth step — new office, new building, more staff — that your current setup will not carry.",
        "A vendor decision where the quotes do not compare like for like.",
        "The question of whether to hire IT staff, outsource, or some mix.",
        "An inherited environment that nobody fully understands, right when it needs to change.",
        "A compliance requirement arriving with a deadline.",
      ],
    },
    { subheading: "Vendor independence" },
    {
      text: "The through-line is vendor independence: a consultant who resells hardware or takes referral fees from the vendors they recommend is not neutral — the recommendation and the commission point the same direction.",
    },
    {
      text: "The standard this practice is built around is advice shaped by what the decision needs, not by what pays for it — so when the right answer is the cheaper option or the one you already own, that is the answer you get.",
    },
  ],
  "managed-it-co-managed-it": [
    { subheading: "Not the usual model" },
    {
      text: "Most small businesses know the usual model: a per-user monthly retainer where the provider picks the tools, holds the administrator credentials, and bills you for anything outside the agreement. NextGridIT provides ongoing IT support without a forced retainer.",
    },
    {
      text: "You buy planned work in scoped blocks — a quarterly health review, a patching and maintenance window, a project with a beginning and an end.",
    },
    {
      text: "Between engagements, you own your systems completely: every credential, every license, every document.",
    },
    { subheading: "Co-managed" },
    {
      text: "Co-managed support means NextGridIT works alongside people you already have, with the division of labor written down before work starts so nobody is surprised by who owns what.",
    },
    { subheading: "Common setups" },
    {
      list: [
        "Your internal person handles day-to-day requests while NextGridIT handles security reviews, infrastructure projects, and anything that needs a senior engineer.",
        "Your existing provider keeps the help desk while NextGridIT provides an independent second opinion, project leadership, or vendor management.",
        "You hired your first IT staff member and want a senior mentor and escalation path behind them — not a replacement.",
      ],
    },
    {
      text: "Many support relationships begin where an MSP transition ends.",
    },
  ],
  "ai-security": [
    { subheading: "How it starts" },
    {
      text: "NextGridIT treats AI security as a governance and engineering problem, not a product purchase. The engagement starts with a written model of how AI actually reaches the business: which hosted, private, or hybrid models are in use; what data each workflow sends; which accounts, tools, and systems an agent can reach; and where a human approval or rollback belongs.",
    },
    { subheading: "What gets validated" },
    {
      text: "We then validate the controls that matter on a scoped basis — prompt injection and untrusted input handling, tool-permission boundaries, retrieval sources, logging, and failure behavior — and hand over a policy your team can operate.",
    },
    { subheading: "Where the recommendations come from" },
    {
      text: "Recommendations are informed by public Aegis engineering: the WAF's request handling, SSH-MCP's rule-checked command scope, API-MCP's declared endpoint tools, and DNS policy enforcement.",
    },
    { subheading: "Limits" },
    {
      text: "This is scoped consulting. There is no Aegis managed service SKU, and no guarantee that a tool or a policy eliminates AI risk. Provider names describe integrations NextGridIT can implement; they do not imply a partnership, reseller relationship, or a blanket guarantee that hosted work stays free of external data transfer.",
    },
  ],
  "ai-red-team-testing": [
    { subheading: "What red teaming means" },
    {
      text: "Red teaming means authorized, adversarial testing: someone plays the attacker against your own system, on agreed terms, to find the weaknesses a real attacker would use.",
    },
    { subheading: "What it proves for AI" },
    {
      text: "For AI, that means probing what a normal review cannot prove — how an application handles a crafted prompt, whether a retrieval pipeline returns documents it should not, what an agent does when a tool call is manipulated, and how far a model can reach once it holds a credential.",
    },
    { subheading: "How it runs" },
    {
      text: "NextGridIT scopes the work to your own deployment, agrees rules of engagement in writing, and tests only what you have authorized and scheduled. Findings are evidence-linked and ranked by business impact, so the first fixes are the ones that matter.",
    },
    {
      text: "Testing applies to hosted frontier, local, and hybrid AI systems — the same deployment parity NextGridIT applies across its AI work.",
    },
    { subheading: "Limits" },
    {
      text: "Provider names describe integrations NextGridIT can implement; they do not imply a partnership, reseller relationship, or a blanket guarantee that hosted work stays free of external data transfer.",
    },
  ],
  "vciso-security-leadership": [
    { subheading: "The problem" },
    {
      text: "There is a version of this problem all over the Upstate: a business with real security obligations — a medical practice under HIPAA, a manufacturer with DFARS flow-down, a municipality, a financial or legal practice — and no one whose actual job is security. The office manager owns it by default.",
    },
    {
      text: "The IT provider owns the tools but not the risk. Nobody owns the question of what to be doing, in what order, and how to explain it to a board, insurer, or auditor.",
    },
    { subheading: "What a full-time CISO costs" },
    {
      text: "A full-time CISO is a $250,000-$400,000+ position (market observation, 2026 published estimates) — and a 40-person company does not need one full time. It needs one a few days a month, with real authority behind the recommendations.",
    },
    { subheading: "The standing behind the role" },
    {
      text: "The standing behind the role is not a certificate wall — it is current, senior, daily security practice: MARS-E and NIST 800-53 compliance environments, POA&M remediation, risk-based vulnerability management, and a Microsoft security advisory acknowledgment (CVE-2025-33051) for a reported Exchange Server vulnerability.",
    },
  ],
  "cybersecurity-services": [
    { subheading: "The gap" },
    {
      text: "Most cybersecurity options for Upstate businesses sit at two ends of a spectrum: an MSP that sells \"security\" as an add-on — antivirus, a firewall, a monthly patch report — or an enterprise consulting firm whose engagement starts where your annual revenue has too many digits.",
    },
    {
      text: "What is missing in between is the thing a small business actually needs: someone who does security work every day, at enterprise standards, for organizations that do not have a security department. That is the gap NextGridIT occupies.",
    },
    { subheading: "The work behind this practice" },
    {
      text: "The security work behind this practice is current and daily: senior security analyst work in Medicaid compliance environments (MARS-E and NIST 800-53 controls, POA&M remediation, risk-based vulnerability management with Tenable.sc), more than 100 medical offices assessed for HIPAA security, Microsoft 365 migrations of over 4,000 accounts, and credit in Microsoft's own security advisory for CVE-2025-33051.",
    },
  ],
  "private-ai": [
    { subheading: "Where AI runs best" },
    {
      text: "NextGridIT implements AI where the work actually runs best. We configure hosted frontier models — Anthropic's Claude, OpenAI's models, and xAI's Grok — alongside models you can run locally on your own infrastructure. Engagements begin with a workflow: try representative tasks, compare quality, data-handling requirements, latency, and operating budget, then choose a combination that fits.",
    },
    { subheading: "Three shapes" },
    {
      list: [
        "A high-capability hosted model can help with a complex analysis when the organization permits that data to be sent.",
        "A local model can classify or extract information from sensitive records close to the source.",
        "A hybrid workflow can keep originals on-premises and send only an approved excerpt to a hosted model where appropriate.",
      ],
    },
    { subheading: "Limits" },
    {
      text: "Provider names describe integrations NextGridIT can implement; they do not imply a partnership, reseller relationship, or a blanket guarantee that hosted work stays free of external data transfer.",
    },
  ],
  "ransomware-response-recovery": [
    { subheading: "What it looks like" },
    {
      text: "Ransomware is rarely cinematic. It is a Tuesday morning when files will not open, printers spew ransom notes, and someone realizes the backup has not run since spring — the encryption usually happened days earlier, and the note is the invoice.",
    },
    { subheading: "The numbers behind the fear" },
    {
      text: "The numbers behind the fear are real but not destiny: the average cost of a data breach in the US reached a record $10.22 million in 2025, with healthcare the most-affected industry for the 14th consecutive year at $7.42 million (IBM Cost of a Data Breach 2025 — market data, not a prediction for any one business).",
    },
    { subheading: "It happens here" },
    {
      text: "And it happens here: ScanSource, headquartered in Greenville, SC, was hit in May 2023, disclosed it within days, and reported itself fully operational roughly a month later. Local, survivable, and expensive.",
    },
  ],
  "security-audits-pentesting": [
    {
      text: "NextGridIT provides scoped security audits and penetration testing for organizations that need more than a vulnerability dump. Engagements can include black box testing, trusted-access pentests, targeted exposure review, and follow-up remediation support.",
    },
    {
      text: "Each finding is written with practical business context so the client understands what is actually risky, what is mostly noise, and what to fix first.",
    },
    {
      text: "As an active bug bounty researcher on Microsoft and HackerOne platforms, the testing methodology reflects real-world attack techniques — not just scanner output. AI-specific testing — LLM applications, retrieval pipelines, and agent tool boundaries — is the AI counterpart to this work, offered as AI red team testing.",
    },
  ],
  "hipaa-security-assessment": [
    {
      text: "NextGridIT conducts HIPAA security assessments grounded in real-world healthcare experience. With professional experience assessing over 100 medical offices and working in Medicaid compliance operations under MARS-E and NIST 800-53, the assessment process focuses on what actually reduces risk — not what looks good on a compliance shelf.",
    },
    {
      text: "Findings are prioritized by real exploitability and business impact, with a remediation plan your practice can actually execute.",
    },
    {
      text: "This is a security assessment and readiness engagement; it is not a certification and does not make a practice HIPAA-certified. Legal advice and the covered entity's final compliance decisions remain with the practice and its counsel.",
    },
  ],
  "nist-800-171-readiness": [
    {
      text: "If you hold a Department of Defense contract or subcontract, DFARS clause 252.204-7012 requires you to protect covered defense information to NIST SP 800-171 and report your self-assessment score in SPRS.",
    },
    {
      text: "The Department of Defense's suspension of CMMC Phase 2 in 2026 did not remove that obligation — the clause and the self-assessment requirements remain in force, and they flow down from primes to subcontractors of every size.",
    },
    {
      text: "NextGridIT translates NIST SP 800-171 into a practical gap assessment and remediation plan for small manufacturers, grounded in the same NIST framework experience applied daily to MARS-E and NIST 800-53 environments.",
    },
  ],
  "network-wifi": [
    {
      text: "NextGridIT designs, upgrades, and deploys business and property networks, including the cabling that connects them. We install Ethernet cable runs and network drops for desks, access points, cameras, and other business devices; terminate and label connections; and clean up racks and patch panels.",
    },
    {
      text: "Cabling is scoped alongside the equipment and connectivity you need, from a few additional connections to a broader network rollout. Network work also includes Ubiquiti and UniFi deployments, guest Wi-Fi separation, multi-building connectivity planning, and firewall coordination.",
    },
  ],
  "microsoft-365": [
    {
      text: "NextGridIT helps organizations plan, improve, and support cloud, hybrid, and on-prem connected environments with an emphasis on Microsoft 365, Entra ID, Azure, and practical identity administration. Work can include tenant cleanup, MFA rollout, secure collaboration setup, mailbox and account administration, cloud workload planning, hybrid integration, migration support, and documentation.",
    },
    {
      text: "Professional experience includes a 4,000-account Microsoft 365 migration, with an emphasis on doing it right the first time.",
    },
  ],
  "msp-transition": [
    {
      text: "Many businesses outgrow their MSP but don't know how to leave.",
    },
    {
      text: "NextGridIT guides organizations through the full transition: auditing what the MSP currently manages, identifying the right internal hires or replacement systems, coordinating the cutover, and verifying that the former provider no longer has access to anything. The goal is a clean break where you own every system, every credential, and every document.",
    },
  ],
  "infrastructure-hardening": [
    {
      text: "NextGridIT leads infrastructure hardening programs for organizations that need stronger control without falling into generic MSP packaging.",
    },
    {
      list: [
        "Engagements include identity and mail controls, externally visible service review, environment cleanup, baseline hardening, edge-system governance, and documentation that makes the environment easier to defend under pressure.",
      ],
    },
    {
      text: "This is not break-fix support — it's a deliberate effort to reduce your attack surface and operational confusion.",
    },
  ],
  "coding-automation": [
    {
      text: "If you have one task that should stop being manual — a sync between two systems, a report someone copies by hand every Monday, a dashboard for the numbers you actually run on — that is a small build, and it has a fixed price.",
    },
    {
      text: "NextGridIT builds small automations, scripts, integrations, and internal tools for offices that do not need a development team on staff.",
    },
  ],
};
