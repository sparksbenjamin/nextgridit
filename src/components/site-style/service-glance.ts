// Hand-written "At a glance" values for the service template's band fact
// panel (round 2, items 4-7 of the rollout look). Generated values read as
// nonsense, so these are written by hand from each record — Review
// compares them with the record. Where: fleet-ops/handoffs/
// service-pages-rollout-2026-12-31.md item 5, exactly. You receive: at
// most three items, 8 words or fewer each, shortened from the record, no
// trailing full stops. Price: only where the record publishes a dollar
// amount (kept in ServicePageTemplate). Typical time is gone everywhere
// except staff-security-briefing's session length — the Steps carry it.

export type GlanceFacts = {
  where?: string;
  youReceive?: string[];
  sessionLength?: string;
};

export const SERVICE_GLANCE: Record<string, GlanceFacts> = {
  "msp-transition": {
    where: "On-site and remote.",
    youReceive: [
      "MSP dependency audit",
      "Transition plan with timeline",
      "Post-transition access verification",
    ],
  },
  "vendor-lockout-recovery": {
    where: "On-site preferred.",
    youReceive: [
      "Authorization documentation",
      "System-by-system access recovery",
      "Revoked former access",
    ],
  },
  "managed-it-co-managed-it": {
    youReceive: [
      "Scheduled maintenance windows",
      "Backup verification",
      "Periodic security review",
    ],
  },
  "it-consulting": {
    where: "On-site when the work calls for it.",
    youReceive: [
      "Assessment and inventory",
      "Options analysis with numbers",
      "Written recommendation",
    ],
  },
  "infrastructure-hardening": {
    where: "On-site and remote.",
    youReceive: [
      "Hardening assessment",
      "Perimeter review",
      "Documentation cleanup",
    ],
  },
  "microsoft-365": {
    where: "Remote-first.",
    youReceive: [
      "Tenant review and roadmap",
      "Identity and access improvements",
      "Administration documentation",
    ],
  },
  "network-wifi": {
    where: "On-site.",
    youReceive: [
      "Network assessment and topology",
      "Coverage and hardware recommendations",
      "Cable runs and rack cleanup",
    ],
  },
  "security-audits-pentesting": {
    where: "Remote-first for external testing.",
    youReceive: [
      "Scoping and rules of engagement",
      "Findings report with risk review",
      "Validation help after fixes",
    ],
  },
  "vciso-security-leadership": {
    youReceive: [
      "Risk register draft",
      "Security roadmap",
      "Policy shortlist",
    ],
  },
  "ransomware-response-recovery": {
    where: "Remote and on-site from Seneca.",
    youReceive: [
      "Readiness review",
      "Prioritized readiness work list",
      "One-page response plan",
    ],
  },
  "camera-systems": {
    where: "On-site.",
    youReceive: [
      "Site coverage planning",
      "Camera and NVR installation",
    ],
  },
  "private-ai": {
    where: "Remote-first.",
    youReceive: [
      "Workflow assessment",
      "Model selection and configuration",
      "Deployment roadmap",
    ],
  },
  "ai-security": {
    where: "Remote and on-site from Seneca.",
    youReceive: [
      "Data-flow and model-routing map",
      "Agent permissions inventory",
      "Scoped control validation",
    ],
  },
  "ai-red-team-testing": {
    where: "Remote-first.",
    youReceive: [
      "Scope and rules of engagement",
      "Adversarial test record",
      "Prioritized remediation plan",
    ],
  },
  "staff-security-briefing": {
    where: "On-site or remote.",
    sessionLength: "Session length: 60 to 90 minutes",
    youReceive: [
      "Scenario-based staff session",
      "Takeaway one-pager",
      "Attendance record",
    ],
  },
  "coding-automation": {
    where: "Remote.",
    youReceive: [
      "Automation Starter, $750 fixed",
      "Custom Build, $2,500 fixed",
      "Acceptance tests agreed in writing",
    ],
  },
};
