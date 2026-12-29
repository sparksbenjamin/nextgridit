export const siteConfig = {
  name: "NextGridIT",
  legalName: "NextGridIT Systems LLC",
  url: "https://www.nextgridit.com",
  phone: "+1-864-780-0202",
  phoneDisplay: "(864) 780-0202",
  email: "contact@nextgridit.com",
  founderLinkedin: "https://www.linkedin.com/in/sparks-benjamin/",
  region: "Upstate South Carolina",
  serviceArea: ["Seneca", "Clemson", "Anderson", "Easley", "Greenville"],
  operatingCounties: ["Greenville", "Spartanburg", "Anderson", "Pickens", "Oconee"],
  tagline:
    "Helping Upstate South Carolina businesses take back control of cloud, hybrid, and on-prem IT — with hosted and local AI implementation, MSP transitions, vendor lockout recovery, HIPAA security assessments, and vulnerability remediation.",
  // Ben, 2026-12-07: the YouTube channel is live. The clean URL is the entity
  // anchor (schema sameAs); the footer appends the media plan's UTM tags.
  youtube: "https://www.youtube.com/@NextGridIT",
  sameAs: [
    "https://github.com/nextgridit-team",
    "https://www.linkedin.com/company/next-grid-it",
    "https://www.youtube.com/@NextGridIT",
  ],
  // GBP readiness (SEO-33): once Ben verifies the Google Business Profile, the
  // one-line change is to set these two values — schema sameAs, the footer
  // social row, and the contact page pick them up automatically.
  // googleBusinessUrl: "https://maps.app.goo.gl/<profile-id>"
  // googleReviewUrl: "https://g.page/r/<place-id>/review"
  googleBusinessUrl: "",
  googleReviewUrl: "",
} as const;

export type Testimonial = {
  quote: string;
  name: string;
  role: string;
  location: string;
};

export const testimonials: Testimonial[] = [];

export type ProcessStep = {
  title: string;
  description: string;
  duration?: string;
};

export type Service = {
  slug: string;
  shortLabel: string;
  title: string;
  summary: string;
  description: string;
  audience: string;
  outcomes: string[];
  deliverables: string[];
  process: ProcessStep[];
  pricing: string;
  delivery: string;
  buyerPersonas: string[];
  relatedCaseStudies: string[];
  relatedIndustries: string[];
  relatedLocations: string[];
  technologies: string[];
  relatedTechnologies?: string[];
  relatedServices?: string[];
  relatedGuides?: string[];
  relatedPages?: { href: string; label: string }[];
  // Optional hero CTA override: a service whose commercial entry point is a
  // named offer (R-835 lead offer) links there instead of the booking link.
  primaryCta?: { label: string; href: string };
  // R-834: the fixed entry package named in `pricing`, linked to its card on
  // /pricing/ (the link lands once that page exists — R-832).
  pricingEntry?: { label: string; href: string };
  // One optional sentence-level pointer rendered under the service description,
  // for links that belong in the copy rather than the related-pages nav.
  deploymentNote?: { text: string; linkLabel: string; href: string };
  metaTitle?: string;
  // Optional SERP-length description; the page body keeps using `summary`.
  metaDescription?: string;
  kicker?: string;
  serviceAreaSchema?: { type: "City" | "AdministrativeArea"; name: string }[];
  aiSecurity?: {
    title: string;
    intro: string;
    areas: { title: string; copy: string }[];
    deployment: string[];
    providerNote: string;
    link?: { href: string; label: string };
    links?: { href: string; label: string }[];
  };
  // R-846 (MCP Server Security Review, CFO decisions item 10): an offer
  // section rendered on the owning service page. Wording is the CFO's
  // boundary rule verbatim — do not blur it against the Guardrails
  // Assessment.
  mcpReview?: {
    eyebrow: string;
    title: string;
    intro: string;
    includes: string[];
    boundary: string;
    cta: { href: string; label: string };
  };
  // Coding and automation offer (fleet-ops/handoffs/coding-offer-brief-2026-12-29.md):
  // the two fixed sizes, the deposit and change-rule blocks (pricing-note
  // wording, rendered verbatim — never paraphrased), and the checkable-proof
  // list. AI agents write the code under Ben's review.
  codingOffer?: {
    subheadline: string;
    sizes: { name: string; price: string; copy: string }[];
    deposit: string;
    changeRule: string;
    proofTitle: string;
    proofItems: string[];
    proofClosing: string;
  };
  faq: { question: string; answer: string }[];
};

export type TechnologyEntry = {
  slug: string;
  name: string;
  metaDescription?: string;
  category:
    | "Cloud and Identity"
    | "Infrastructure"
    | "Networking and Wi-Fi"
    | "Security and Compliance"
    | "Cameras and Local AI";
  summary: string;
  overview?: string[];
  fit?: string;
  relatedServices: string[];
  relatedIndustries: string[];
};

export const services: Service[] = [
  {
    slug: "cyber-insurance-readiness",
    shortLabel: "Cyber Insurance Readiness",
    title: "Cyber insurance readiness in Upstate SC",
    metaTitle: "Cyber Insurance Readiness in Upstate SC",
    kicker: "Lead Offer",
    summary:
      "A $1,500 review that turns your cyber insurance questionnaire into verified evidence — MFA, EDR, tested backups, incident response plan, training.",
    description:
      "Cyber insurance renewals have stopped being a formality. Carriers and brokers now send questionnaires that ask specific technical questions — is multi-factor authentication enforced on email and remote access, what endpoint detection covers the workstations, has a backup ever actually been restored, does a written incident response plan exist, is staff trained — and the answers are increasingly checked against evidence, not just accepted (Huntress, Consilien, Todyl, and Cyber Advisors, insurer-requirements guidance, December 2026). For an owner or office manager staring at a renewal date, the honest gap is usually not the controls themselves but the confidence to answer for them: the questionnaire asks questions nobody in the building can answer with proof. The Cyber Insurance Readiness Review walks your carrier's application or renewal questionnaire line by line, verifies each control answer against real evidence in your environment, and produces an underwriter-ready evidence pack — screenshots, configuration exports, test records — organized to the questions the questionnaire actually asks. Where a control is missing, you get a prioritized fix list, and the fixes are quoted before any work starts (from $2,000 for a scoped hardening project, or $125/hour for ad hoc work). The engagement closes with a one-hour walkthrough so you can defend every answer yourself. What this review does not do, stated plainly: NextGridIT does not promise coverage, approval, or any premium outcome — those decisions belong to the carrier. What the review delivers is answers that are true and provable, which is the part you control. An annual renewal re-check is available for $750.",
    audience:
      "Best fit for Upstate SC businesses with a cyber policy and a renewal date — practices, manufacturers, municipalities, and multi-site operators — whose owner or office manager has a carrier questionnaire they cannot answer with confidence. Also for buyers applying for a first policy who want to walk in with evidence instead of guesses, and for organizations whose broker said the application would be 'harder this year' and meant it.",
    outcomes: [
      "A questionnaire answered with verified evidence instead of guesses — every yes backed by something you can hand an underwriter",
      "An underwriter-ready evidence pack organized to the questions your carrier actually asks",
      "A prioritized fix list for the gaps, priced before any work starts, and a one-hour walkthrough so you can defend every answer yourself",
    ],
    deliverables: [
      "Questionnaire walkthrough: your carrier's application or renewal form walked line by line against your real environment",
      "Evidence verification for each control answer — MFA on email and remote access, endpoint detection coverage, backup restore records, incident response plan, staff training records",
      "An underwriter-ready evidence pack: the proof for each answer, organized to the questionnaire",
      "A prioritized fix list for missing or unverifiable controls, with fixes quoted from $2,000 for scoped projects or $125/hour ad hoc",
      "A one-hour walkthrough of the pack and the fix list",
    ],
    process: [
      { title: "Scoping call", description: "Bring your renewal or application questionnaire. The free scoping call confirms the review fits your timeline — renewals have hard dates, and the calendar is the first thing checked.", duration: "30 minutes" },
      { title: "Questionnaire walkthrough", description: "Your carrier's form walked line by line: what each question is actually asking, which ones are traps for the unprepared, and what evidence the answer implies.", duration: "2-3 days" },
      { title: "Evidence verification", description: "Each control answer is checked against your environment — MFA enforcement on email and remote access, endpoint detection coverage, backup restore records, the incident response plan, training records. What is claimed gets proven; what is missing gets listed.", duration: "1 week" },
      { title: "Evidence pack, fix list, walkthrough", description: "The underwriter-ready pack organized to the questionnaire, a prioritized fix list with quoted prices for the gaps, and a one-hour walkthrough so you can defend every answer yourself.", duration: "2-3 days" },
    ],
    pricing:
      "$1,500 fixed for the Readiness Review: questionnaire walkthrough, evidence verification, evidence pack, prioritized fix list, and the one-hour walkthrough. The fixed price covers one carrier application or renewal questionnaire, one policy, one organization of up to 25 employees at up to 2 locations, and one identity platform (Microsoft 365 or Google Workspace); additional questionnaires, locations, or a second platform are quoted at $125/hour and agreed before that work starts. Fixes quoted before work starts — from $2,000 for a scoped hardening project, or $125/hour for ad hoc work. An annual renewal re-check is $750. The scoping call is free.",
    // SEO page-audit batch 1 (fleet-ops/handoffs/seo-fix-cyber-insurance-offer-link.md):
    // the sibling pages anchor their pricing card; this page's readers had to
    // find the $1,500 card themselves.
    pricingEntry: { label: "Cyber Insurance Readiness Review", href: "/pricing/#cyber-insurance-readiness-review" },
    // R-835: the lead offer's named CTA (Content handoff 2026-12-19 §R-835
    // "Service page CTA"). The brief form has no package select, so the CTA
    // goes to the brief door without a query param.
    primaryCta: {
      label: "Bring your renewal questionnaire",
      href: "/contact/#brief",
    },
    delivery:
      "Remote-first: the questionnaire, evidence review, and walkthrough all work well remotely. On-site available across Greenville, Spartanburg, Anderson, Pickens, and Oconee counties when walking the environment is the faster path to evidence. Scoped to your renewal date.",
    buyerPersonas: [
      "Owners and office managers with a renewal deadline and a questionnaire they can't answer with confidence",
      "First-time cyber insurance buyers who want to apply with evidence instead of guesses",
      "Organizations whose broker warned the application would be harder this year",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["small-business", "medical-offices", "manufacturing-defense", "municipalities"],
    relatedLocations: ["seneca-sc", "greenville-sc", "anderson-sc", "clemson-sc"],
    technologies: ["Multi-factor authentication", "Endpoint detection and response", "Backups", "Incident response"],
    relatedServices: [
      "microsoft-365",
      "infrastructure-hardening",
      "ransomware-response-recovery",
      "staff-security-briefing",
    ],
    relatedPages: [
      { href: "/process/", label: "How we work" },
      { href: "/fix-list/", label: "This Week's Fix List — a weekly 10-minute check" },
    ],
    faq: [
      {
        question: "Does this guarantee we get coverage or a better premium?",
        answer:
          "No — and be wary of anyone who promises that. Coverage and pricing decisions belong to the carrier. What the review delivers is answers that are true and provable, organized the way an underwriter reads them. That is the part you control, and it is the part the questionnaire actually tests.",
      },
      {
        question: "What are carriers actually asking for?",
        answer:
          "The same short list, consistently: multi-factor authentication on email and remote access, endpoint detection and response coverage on workstations, backups that have actually been restored, a written incident response plan, and staff security training — per insurer-requirements guidance from Huntress, Consilien, Todyl, and Cyber Advisors (December 2026). Your questionnaire's wording varies; the underlying controls rarely do.",
      },
      {
        question: "What if we're missing a control?",
        answer:
          "Then the fix list names it, ranks it, and prices it — from $2,000 for a scoped hardening project or $125/hour for ad hoc work. Most fixes land in services NextGridIT already runs: Microsoft 365 hardening for MFA and account hygiene, infrastructure hardening for endpoint and backup gaps, and the Staff Security Briefing for the training question. Up to the full assessment fee is credited toward a follow-on project booked within 60 days, capped at half the project fee.",
      },
      {
        question: "Do you talk to our broker or the carrier for us?",
        answer:
          "No. You keep your relationship with your broker and carrier. The deliverable is your evidence pack and your ability to answer for it — the walkthrough exists so you never need a middleman for your own renewal.",
      },
      {
        question: "We renew every year. Is there a re-check?",
        answer:
          "Yes — an annual renewal re-check is $750, scoped to what changed since the last review: new systems, new questions on the form, controls that were fixed, controls that drifted.",
      },
    ],
  },
  {
    slug: "msp-transition",
    shortLabel: "MSP Transition",
    title: "MSP Transition in Upstate SC",
    summary:
      "Plan a controlled transition from your MSP, recover ownership of your systems, and give your team a documented path forward.",
    description:
      "Many businesses outgrow their MSP but don't know how to leave. NextGridIT guides organizations through the full transition: auditing what the MSP currently manages, identifying the right internal hires or replacement systems, coordinating the cutover, and verifying that the former provider no longer has access to anything. The goal is a clean break where you own every system, every credential, and every document.",
    audience:
      "Best fit for small and mid-sized businesses that feel stuck with a managed service provider (MSP) that isn't delivering, organizations that have grown past break-fix support, and companies that want to bring IT in-house but need someone to manage the transition.",
    outcomes: [
      "Complete separation from the former MSP with verified credential and access revocation",
      "Clear ownership of all systems, documentation, and administrative access",
      "A supported hiring process for internal IT staff or a path to a better provider relationship",
    ],
    deliverables: [
      "MSP dependency audit — what they manage, what you own, where the gaps are",
      "Transition plan with timeline, cutover coordination, and verification steps",
      "Post-transition verification confirming no residual access or orphaned systems",
    ],
    process: [
      { title: "Discovery and audit", description: "We catalog everything the MSP currently manages — systems, credentials, vendor relationships, and documentation gaps. You get a clear picture of what you actually own versus what your provider controls.", duration: "1-2 weeks" },
      { title: "Transition planning", description: "We build a cutover plan with timeline, staffing recommendations, and risk points identified up front. If you need to hire internal IT, we help define the role and support the hiring process.", duration: "1-2 weeks" },
      { title: "Cutover execution", description: "We coordinate the transition — migrating services, resetting credentials, standing up new management systems, and ensuring the former MSP's access is completely revoked across every system.", duration: "1-3 weeks" },
      { title: "Verification and handoff", description: "We verify that no residual access exists, all documentation is complete, and your team has everything needed to operate independently going forward.", duration: "1 week" },
    ],
    pricing: "Project-based. Typical MSP transition engagements range from $3,000-$8,000 depending on environment complexity and the number of systems involved. Entry package: MSP/Vendor Independence Review — fixed $1,500: who holds admin access, domains, licenses, backups, and documentation, a contract and exit-clause read, and a written transition plan.,",
    pricingEntry: { label: "MSP/Vendor Independence Review", href: "/pricing/#msp-vendor-independence-review" },
    delivery: "Hybrid. On-site for discovery and cutover in Upstate SC; remote for planning, documentation, and follow-up. Travel available for clients outside the region.",
    buyerPersonas: [
      "Business owners who feel stuck with an MSP that isn't delivering",
      "Office managers tired of paying for reactive support with no strategic direction",
      "Organizations that have grown past break-fix but don't know how to bring IT in-house",
    ],
    relatedCaseStudies: ["msp-transition"],
    relatedIndustries: ["small-business", "medical-offices", "municipalities"],
    relatedLocations: ["seneca-sc", "clemson-sc", "greenville-sc"],
    relatedServices: ["vendor-lockout-recovery", "managed-it-co-managed-it", "it-consulting"],
    technologies: ["Microsoft 365", "Active Directory", "DNS management", "Backup systems"],
    faq: [
      {
        question: "How do we know if we're ready to leave our MSP?",
        answer:
          "If your MSP is reactive instead of proactive, if you can't get a straight answer about what they actually manage, or if you're paying for support but not getting strategic guidance — you're probably ready. We can do an assessment first before committing to a transition.",
      },
      {
        question: "What if we still need some outside support after transitioning?",
        answer:
          "That's common. The goal isn't necessarily going fully solo — it's making sure you own your systems and choose your support relationships deliberately instead of being locked in by default.",
      },
    ],
  },
  {
    slug: "vendor-lockout-recovery",
    shortLabel: "Vendor Lockout Recovery",
    title: "Vendor Lockout Recovery in Upstate SC",
    metaDescription:
      "Recover authorized access to the network, cameras, firewall, and cloud services your organization owns, then establish a clear handoff.",
    summary:
      "Recover authorized access to the systems your organization owns, reset credentials, and establish a clear handoff.",
    description:
      "Vendor lockout happens more often than anyone talks about. A provider walks away, gets fired, or simply stops responding — and suddenly you can't access your own network, cameras, firewall, or cloud services. NextGridIT recovers access to systems you legally own. Every engagement starts with proper authorization documentation so there's a clear paper trail if questions arise later.",
    audience:
      "Best fit for municipalities, small businesses, medical practices, and any organization that has lost access to systems they own because a vendor or former IT provider walked away.",
    outcomes: [
      "Recovered administrative access to all systems the organization legally owns",
      "Documented authorization trail protecting both the client and NextGridIT",
      "New credential sets and access controls that the organization controls going forward",
    ],
    deliverables: [
      "Authorization documentation signed before any recovery work begins",
      "System-by-system access recovery with verified credential handoff",
      "Security reset — new administrative credentials, revoked former access, updated documentation",
    ],
    process: [
      { title: "Authorization and scoping", description: "We require signed authorization documentation from someone with legal authority for the organization before any recovery work begins. This protects everyone involved and creates a clear paper trail.", duration: "1-2 days" },
      { title: "System identification", description: "We inventory every system the organization owns but cannot access — network equipment, cameras, cloud accounts, firewalls, domain registrations — and map the recovery path for each.", duration: "1-3 days" },
      { title: "Access recovery", description: "We recover administrative access system by system, using appropriate methods for each platform. Every recovery is documented and verified.", duration: "1-2 weeks" },
      { title: "Credential reset and handoff", description: "New administrative credentials are created, former provider access is revoked across every system, and everything is documented and handed over to the organization.", duration: "2-3 days" },
    ],
    pricing: "Project-based. Urgent engagements typically range from $2,000-$6,000 depending on the number and type of systems involved.",
    delivery: "On-site preferred for authorization and physical system recovery in Upstate SC. Remote available for cloud-based recovery. Urgent engagements are scheduled as availability allows.",
    buyerPersonas: [
      "Municipal leaders who lost access after a vendor walked away",
      "Business owners whose former IT provider won't hand over credentials",
      "Property managers locked out of camera and network systems",
    ],
    relatedCaseStudies: ["vendor-lockout-recovery"],
    relatedIndustries: ["municipalities", "small-business", "medical-offices"],
    relatedLocations: ["seneca-sc", "anderson-sc", "greenville-sc"],
    relatedServices: ["msp-transition", "managed-it-co-managed-it", "infrastructure-hardening"],
    technologies: ["Network equipment", "IP cameras and NVR systems", "Firewalls", "Cloud services"],
    faq: [
      {
        question: "Is it legal to break back into our own systems?",
        answer:
          "Yes, when you own the systems and can demonstrate ownership. NextGridIT requires proper authorization documentation before any recovery work begins — signed by someone with legal authority for the organization. This protects everyone involved.",
      },
      {
        question: "What kinds of systems can you recover access to?",
        answer:
          "Common targets include network switches, routers, firewalls, wireless controllers, camera systems and NVRs, cloud accounts, and domain registrations. If it's equipment or a service your organization owns, there's usually a path to recovery.",
      },
    ],
  },
  {
    slug: "managed-it-co-managed-it",
    shortLabel: "Managed IT & Co-Managed IT",
    title: "Managed IT and co-managed IT in Upstate SC",
    metaTitle: "Managed IT & Co-Managed IT in Upstate SC",
    summary:
      "Project-led managed and co-managed IT support for Upstate SC businesses, without a forced retainer. You own your systems; we keep them running.",
    description:
      "Most small businesses know the usual model: a per-user monthly retainer where the provider picks the tools, holds the administrator credentials, and bills you for anything outside the agreement. NextGridIT provides ongoing IT support without a forced retainer. You buy planned work in scoped blocks — a quarterly health review, a patching and maintenance window, a project with a beginning and an end. Between engagements, you own your systems completely: every credential, every license, every document. Co-managed support means NextGridIT works alongside people you already have, with the division of labor written down before work starts so nobody is surprised by who owns what. Common setups: your internal person handles day-to-day requests while NextGridIT handles security reviews, infrastructure projects, and anything that needs a senior engineer; your existing provider keeps the help desk while NextGridIT provides an independent second opinion, project leadership, or vendor management; or you hired your first IT staff member and want a senior mentor and escalation path behind them — not a replacement. Many support relationships begin where an MSP transition ends.",
    audience:
      "Best fit for businesses across Greenville, Spartanburg, Anderson, Pickens and Oconee counties with roughly 10 to 250 seats that want senior-level IT attention without hiring a senior full time or signing a retainer. Medical practices that need compliance-aware support. Manufacturers whose IT needs swing between quiet months and project-heavy quarters. Municipalities and small organizations that need real expertise on call without a full department. It is not for organizations that need 24/7 monitoring, a large help desk, or someone to answer the phone at 2 a.m.",
    outcomes: [
      "You own every credential, license, and document between engagements — no retainer holds them",
      "Senior attention on your schedule — planned work in scoped blocks, documented well enough that you could hand it to anyone",
      "A written division of labor for co-managed setups, decided before work starts",
    ],
    deliverables: [
      "Scheduled maintenance windows — updates, patching, and configuration review on a planned cadence rather than when something breaks",
      "Backup verification — confirming backups run, testing that restores actually work",
      "Periodic security review — identity and access hygiene, exposure of public-facing systems, and the findings that matter prioritized by real risk",
      "Documentation upkeep — so the answer to \u201cwhat do we have, and who has access to it\u201d is never a guess",
      "One senior practitioner with 20+ years of experience — the person who scopes the work is the person who does it",
    ],
    process: [
      { title: "Scoping conversation", description: "What support actually needs to exist — what breaks most, what is aging, who handles what today — and whether a support relationship is the right answer at all.", duration: "Free" },
      { title: "Support plan in writing", description: "Scoped blocks of planned work with the deliverables written down, and for co-managed setups the division of labor documented before work starts.", duration: "First engagement" },
      { title: "Scheduled work", description: "Maintenance windows, backup verification, security reviews, and documentation upkeep on a planned cadence rather than when something breaks.", duration: "Ongoing" },
      { title: "Review and re-scope", description: "A periodic look at what changed and what the next engagement should contain.", duration: "Quarterly" },
    ],
    pricing:
      "Support is purchased as scoped work, agreed in writing up front with the deliverable written down. Engagement shapes and commercial terms — sizing, cadence, term, and cancellation — are confirmed with you in the scoping conversation before anything is signed.",
    delivery:
      "One senior practitioner with 20+ years of experience — no 24/7 network operations center. Remote and scoped on-site work from Seneca, serving Greenville, Spartanburg, Anderson, Pickens and Oconee counties.",
    buyerPersonas: [
      "Businesses with roughly 10 to 250 seats that want senior-level IT attention without a full-time hire or a retainer",
      "Medical practices that need compliance-aware support",
      "Manufacturers whose IT needs swing between quiet months and project-heavy quarters",
      "Municipalities and small organizations that need real expertise on call without a full department",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["small-business", "medical-offices", "manufacturing-defense", "municipalities"],
    relatedLocations: ["seneca-sc", "greenville-sc"],
    technologies: ["Microsoft 365", "Backup systems", "Ubiquiti UniFi", "Active Directory"],
    relatedTechnologies: ["backup-systems", "ubiquiti-unifi"],
    relatedServices: ["msp-transition", "it-consulting", "infrastructure-hardening", "microsoft-365"],
    relatedGuides: ["how-to-transition-away-from-your-msp"],
    faq: [
      {
        question: "Is this a contract?",
        answer:
          "Engagements are scoped and agreed in writing, with the terms of each engagement — length, renewal, and cancellation — stated up front before anything is signed.",
      },
      {
        question: "Do you replace our IT person?",
        answer:
          "No — and often the better fit is the opposite. Co-managed means your person keeps their job and gains a senior escalation path. If you are deciding whether to hire at all, an IT consulting engagement can tell you what the role should own before you post it.",
      },
    ],
  },
  {
    slug: "hipaa-security-assessment",
    shortLabel: "HIPAA Assessment",
    title: "HIPAA Security Assessment in Upstate SC",
    // R-763: the trust path needs an in-body forward link from this page.
    deploymentNote: {
      text: "Business name, contact details, and the services offered are published on",
      linkLabel: "Company facts",
      href: "/company-facts/",
    },
    summary:
      "Security assessments for medical offices and healthcare-adjacent practices that need to demonstrate compliance — not just check boxes.",
    description:
      "NextGridIT conducts HIPAA security assessments grounded in real-world healthcare experience. With professional experience assessing over 100 medical offices and working in Medicaid compliance operations under MARS-E and NIST 800-53, the assessment process focuses on what actually reduces risk — not what looks good on a compliance shelf. Findings are prioritized by real exploitability and business impact, with a remediation plan your practice can actually execute. This is a security assessment and readiness engagement; it is not a certification and does not make a practice HIPAA-certified. Legal advice and the covered entity's final compliance decisions remain with the practice and its counsel.",
    audience:
      "Best fit for independent medical practices, dental offices, specialty clinics, and healthcare-adjacent organizations in Upstate SC that need a real HIPAA security assessment — not a form letter.",
    outcomes: [
      "Identified security gaps mapped to HIPAA Security Rule requirements",
      "Prioritized remediation plan ordered by real risk, not theoretical severity",
      "Documentation that supports audit readiness without overwhelming a small practice",
    ],
    deliverables: [
      "Comprehensive security assessment with findings mapped to HIPAA Security Rule",
      "Risk-based remediation roadmap with practical implementation steps",
      "Assessment documentation suitable for compliance records and audit support",
    ],
    process: [
      { title: "Scoping and preparation", description: "We define the assessment scope, identify the systems and data flows involved, and coordinate scheduling to minimize disruption to patient care.", duration: "3-5 days" },
      { title: "Assessment and analysis", description: "We assess the environment against HIPAA Security Rule requirements — covering access controls, encryption, audit logging, backup, physical safeguards, and policy gaps. Findings are mapped to specific regulatory requirements.", duration: "1-2 weeks" },
      { title: "Risk prioritization", description: "Findings are ranked by real exploitability and business impact, not theoretical severity. You get a clear picture of what matters most and what can wait.", duration: "3-5 days" },
      { title: "Remediation roadmap", description: "We deliver a practical remediation plan with implementation steps, effort estimates, and documentation suitable for compliance records and audit preparation.", duration: "3-5 days" },
    ],
    pricing: "Project-based. HIPAA security assessments for small to mid-sized practices typically range from $3,000-$7,000 depending on the number of systems and locations involved. Entry package: HIPAA Security Risk Assessment — fixed $3,000 for one location, up to 15 workstations; additional locations $750 each.,",
    pricingEntry: { label: "HIPAA Security Risk Assessment", href: "/pricing/#hipaa-security-risk-assessment" },
    delivery: "Hybrid. On-site for physical security review and stakeholder interviews in Upstate SC; remote for technical assessment, analysis, and documentation delivery.",
    buyerPersonas: [
      "Practice managers at independent medical offices facing a compliance deadline",
      "Office administrators who know they need a real assessment, not a form letter",
      "Healthcare-adjacent organizations (dental, specialty, billing) that handle PHI",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["medical-offices"],
    relatedLocations: ["clemson-sc", "anderson-sc", "greenville-sc"],
    relatedServices: ["cyber-insurance-readiness", "vulnerability-assessment", "nist-800-171-readiness", "cybersecurity-services"],
    technologies: ["Tenable.sc", "NIST 800-53", "MARS-E", "Archer GRC"],
    faq: [
      {
        question: "What's the difference between a HIPAA security assessment and a compliance audit?",
        answer:
          "A compliance audit checks whether you meet specific regulatory requirements. A security assessment finds the actual risks in your environment — many of which overlap with compliance requirements, but the focus is on what a real attacker would exploit, not what a checklist asks for.",
      },
      {
        question: "How long does an assessment take?",
        answer:
          "Typical engagements run 2-4 weeks depending on the size of the practice and the scope of systems involved. The goal is thoroughness without disrupting patient care.",
      },
    ],
  },
  {
    slug: "vulnerability-assessment",
    shortLabel: "Vulnerability Assessment",
    title: "Vulnerability Assessment in Upstate SC",
    summary:
      "Find what's actually vulnerable in your environment and get a prioritized plan to fix it — not a 200-page report that sits on a shelf.",
    description:
      "NextGridIT provides scoped vulnerability assessments using the same tools and processes used in enterprise compliance environments — Tenable.sc, risk-based prioritization, and cross-team remediation coordination. The difference is the output: findings are ranked by real exploitability and business impact, with a remediation plan your team can actually execute. Optional follow-up helps you close the gaps instead of just cataloging them.",
    audience:
      "Best fit for small and mid-sized businesses, medical practices, municipalities, and any organization that knows they have security gaps but needs someone to identify, prioritize, and help fix them.",
    outcomes: [
      "Clear visibility into what's actually vulnerable — not just what a scanner flags",
      "Prioritized remediation plan ordered by real risk and business impact",
      "Optional validation after fixes are applied to confirm gaps are actually closed",
    ],
    deliverables: [
      "Scoped vulnerability scan and assessment with executive and technical summaries",
      "Risk-based remediation roadmap with implementation priority and effort estimates",
      "Optional remediation support and post-fix validation",
    ],
    process: [
      { title: "Scoping", description: "We define the assessment boundaries — external, internal, or both — and agree on the systems in scope, timing, and any constraints around production environments.", duration: "2-3 days" },
      { title: "Scanning and discovery", description: "We run scoped vulnerability scans using the same tools and processes used in enterprise compliance environments. Results are filtered for real findings, not noise.", duration: "3-5 days" },
      { title: "Analysis and prioritization", description: "Every finding is evaluated for real exploitability and business impact — not just CVSS score. You get a prioritized list that reflects what an actual attacker would target.", duration: "3-5 days" },
      { title: "Remediation planning and delivery", description: "We deliver a remediation roadmap with clear steps, effort estimates, and priority ordering. Optional follow-up helps you close the gaps and validates that fixes actually work.", duration: "3-5 days" },
    ],
    pricing: "Project-based. Vulnerability assessments typically range from $2,500-$6,000 depending on scope (external-only vs. external+internal) and the number of systems involved. Entry package: External Vulnerability Assessment — fixed $2,500 for external-only scope, one primary domain, up to 32 public IPs.,",
    pricingEntry: { label: "External Vulnerability Assessment", href: "/pricing/#external-vulnerability-assessment" },
    delivery: "Remote-first for scanning and analysis. On-site available for internal scanner deployment and stakeholder briefings in Upstate SC.",
    buyerPersonas: [
      "IT directors who know they have gaps but need someone to identify and prioritize them",
      "Compliance officers who need documented vulnerability findings for audit support",
      "Business owners who want a security checkup without committing to a full penetration test",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["small-business", "medical-offices", "municipalities"],
    relatedLocations: ["seneca-sc", "anderson-sc", "greenville-sc"],
    technologies: ["Tenable.sc", "NIST 800-53", "Risk-based prioritization", "Remediation tracking"],
    relatedTechnologies: ["tenable-sc"],
    relatedServices: ["security-audits-pentesting"],
    faq: [
      {
        question: "What's the difference between a vulnerability assessment and a penetration test?",
        answer:
          "A vulnerability assessment scans for known weaknesses and prioritizes them. A penetration test actively tries to exploit those weaknesses to prove real-world impact. Many organizations start with a vulnerability assessment and move to penetration testing for specific high-risk areas.",
      },
      {
        question: "Do we need to install anything on our network?",
        answer:
          "It depends on the scope. External assessments require no internal access. Internal assessments may require a scanner deployment, which can be done with minimal footprint and removed after the engagement.",
      },
    ],
  },
  {
    slug: "nist-800-171-readiness",
    shortLabel: "NIST 800-171 Readiness",
    title: "NIST 800-171 Readiness in Upstate SC",
    summary:
      "Gap assessments, System Security Plan support, and SPRS score preparation for Upstate SC manufacturers that hold or bid on Department of Defense contracts.",
    description:
      "If you hold a Department of Defense contract or subcontract, DFARS clause 252.204-7012 requires you to protect covered defense information to NIST SP 800-171 and report your self-assessment score in SPRS. The Department of Defense's suspension of CMMC Phase 2 in 2026 did not remove that obligation — the clause and the self-assessment requirements remain in force, and they flow down from primes to subcontractors of every size. NextGridIT translates NIST SP 800-171 into a practical gap assessment and remediation plan for small manufacturers, grounded in the same NIST framework experience applied daily to MARS-E and NIST 800-53 environments.",
    audience:
      "Best fit for manufacturers, machine shops, and suppliers in Upstate SC that handle covered defense information under DoD contracts — or have DFARS clauses flowing down from their customers — and need a realistic path to compliance without enterprise overhead.",
    outcomes: [
      "A current, evidence-based gap assessment against NIST SP 800-171",
      "A prioritized remediation plan that maps each gap to a practical fix",
      "System Security Plan documentation and the inputs needed for a defensible SPRS self-assessment score",
    ],
    deliverables: [
      "Control-by-control gap assessment with evidence and interview notes",
      "Prioritized Plan of Action and Milestones (POA&M) for open gaps",
      "System Security Plan (SSP) support written for your actual environment",
      "SPRS score preparation with documentation you can stand behind",
    ],
    process: [
      { title: "Scoping and contract review", description: "We identify which DFARS clauses apply, what information is covered, and which systems fall in scope — so the assessment matches your real obligations instead of a generic checklist.", duration: "3-5 days" },
      { title: "Gap assessment", description: "We assess the environment against NIST SP 800-171 requirements — access control, incident response, media protection, configuration management, and the rest — with evidence gathered on-site and remotely.", duration: "1-2 weeks" },
      { title: "Prioritization and POA&M", description: "Gaps are ranked by real risk and contract exposure, with practical fixes sized for a small manufacturer's budget and staff. You get a POA&M in the format your customer or auditor expects.", duration: "3-5 days" },
      { title: "SSP and SPRS preparation", description: "We support the System Security Plan documentation and prepare the inputs for your SPRS self-assessment score, so what you report matches what you actually do.", duration: "1 week" },
    ],
    pricing: "Project-based. NIST 800-171 readiness engagements typically range from $4,000-$10,000 depending on environment size and existing documentation.",
    delivery: "Hybrid. On-site for system inventory and interviews in Upstate SC; remote for assessment analysis, documentation, and plan development.",
    buyerPersonas: [
      "Owners of small manufacturers who received DFARS flow-down requirements from a prime",
      "Plant or operations managers asked for a SPRS score they don't have",
      "Shops bidding on DoD contracts that need to show 800-171 progress to win the work",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["manufacturing-defense", "small-business"],
    relatedLocations: ["seneca-sc", "clemson-sc", "anderson-sc"],
    relatedServices: ["hipaa-security-assessment", "vulnerability-assessment", "security-audits-pentesting"],
    technologies: ["NIST SP 800-171", "DFARS 252.204-7012", "SPRS", "NIST 800-53", "MARS-E"],
    faq: [
      {
        question: "Do we need CMMC certification to keep our DoD contracts?",
        answer:
          "Not currently. The Department of Defense suspended CMMC Phase 2 in July 2026, pausing the third-party certification rollout. The underlying DFARS 252.204-7012 clause remains in force: covered contractors still need to implement NIST SP 800-171 and self-assess, reporting scores in SPRS. Requirements can change — we track them so you don't have to.",
      },
      {
        question: "What is a SPRS score, and why is our customer asking for one?",
        answer:
          "SPRS (Supplier Performance Risk System) is where DoD suppliers report their NIST SP 800-171 self-assessment score. Primes increasingly require a current score from subcontractors before awarding work. If you've been asked for a score, the path is a defensible self-assessment, documentation that backs it, and accurate reporting.",
      },
      {
        question: "We're a small shop — is 800-171 realistic for us?",
        answer:
          "Yes, with proper scoping. Many controls map to what a well-run small environment needs anyway: access control, backups, updates, and documentation. A gap assessment tells you which controls apply to you, which you already meet, and which need work — so you invest where it counts instead of guessing.",
      },
    ],
  },
  {
    slug: "cybersecurity-services",
    shortLabel: "Cybersecurity Services",
    title: "Cybersecurity services in Upstate SC",
    metaTitle: "Cybersecurity Services & AI Security Assessments",
    summary:
      "HIPAA assessments, vulnerability management, NIST 800-171 readiness, and hardening from a practicing senior security analyst serving Upstate SC.",
    description:
      "Most cybersecurity options for Upstate businesses sit at two ends of a spectrum: an MSP that sells \u201csecurity\u201d as an add-on — antivirus, a firewall, a monthly patch report — or an enterprise consulting firm whose engagement starts where your annual revenue has too many digits. What is missing in between is the thing a small business actually needs: someone who does security work every day, at enterprise standards, for organizations that do not have a security department. That is the gap NextGridIT occupies. The security work behind this practice is current and daily: senior security analyst work in Medicaid compliance environments (MARS-E and NIST 800-53 controls, POA&M remediation, risk-based vulnerability management with Tenable.sc), more than 100 medical offices assessed for HIPAA security, Microsoft 365 migrations of over 4,000 accounts, and credit in Microsoft's own security advisory for CVE-2025-33051.",
    audience:
      "For organizations that do not have a security department. Medical practices face HIPAA Security Rule obligations and audit pressure with small teams. Defense suppliers carry DFARS 252.204-7012 flow-down requirements — 800-171 and a SPRS score, even with CMMC Phase 2 suspended. Municipalities and small businesses mostly need someone to tell them the truth about what is exposed and what to fix first. If you do not know which service you need, that is the normal starting point, not a problem.",
    outcomes: [
      "Findings ranked by real exploitability and business impact — what an attacker would actually use, what it would actually cost you — not by CVSS score alone",
      "An executive summary your owner, board, or practice manager can read in ten minutes",
      "A prioritized remediation roadmap with effort estimates — the plan your team or your IT provider executes against",
    ],
    deliverables: [
      "An executive summary your owner, board, or practice manager can read in ten minutes — what matters, why, and what to do first",
      "A technical findings document with evidence for each item, mapped to the relevant requirement where compliance applies (HIPAA Security Rule, NIST 800-171 controls)",
      "A prioritized remediation roadmap with effort estimates — the plan your team or your IT provider executes against",
    ],
    process: [
      { title: "Scoping conversation", description: "What is driving the question — an audit, a contract requirement, an insurer, or the feeling that nobody has ever actually looked. The scoping call is free and you will leave it knowing what the first engagement should be.", duration: "Free" },
      { title: "Assessment or scan", description: "The entry point is usually an assessment or a vulnerability scan, and the rest of the roadmap follows from what those find.", duration: "First engagement" },
      { title: "Findings and roadmap", description: "Evidence-based findings, ranked by real exploitability and business impact, mapped to the relevant requirement where compliance applies.", duration: "Weeks, scoped to the work" },
      { title: "Optional remediation support", description: "Help executing the roadmap, including confirming that fixes actually closed the gap.", duration: "As needed" },
    ],
    pricing:
      "Scoped per engagement — assessments, testing, readiness, and hardening each carry their own project pricing, agreed before work begins (see the individual service pages). The scoping call is free.",
    delivery:
      "Security assessments involve walking your space, interviewing your people, and understanding how work actually happens — not just scanning an IP range. Remote and scoped on-site work from Seneca across Greenville, Spartanburg, Anderson, Pickens and Oconee counties, with remote work for analysis and follow-up. When the assessment is done, the person who wrote it is the person who answers the phone.",
    buyerPersonas: [
      "Medical practices with HIPAA obligations, audit pressure, and small teams",
      "Defense suppliers carrying DFARS 252.204-7012 flow-down requirements",
      "Municipalities and small businesses that need the truth about what is exposed and what to fix first",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["medical-offices", "manufacturing-defense", "municipalities", "small-business"],
    relatedLocations: ["greenville-sc"],
    technologies: ["Tenable.sc", "Microsoft 365", "NIST 800-171", "HIPAA Security Rule"],
    relatedServices: [
      "cyber-insurance-readiness",
      "ai-security",
      "ai-red-team-testing",
      "hipaa-security-assessment",
      "vulnerability-assessment",
      "security-audits-pentesting",
      "nist-800-171-readiness",
      "infrastructure-hardening",
      "vciso-security-leadership",
      "ransomware-response-recovery",
    ],
    relatedGuides: [
      "hipaa-security-assessment-checklist",
      "why-your-small-business-needs-a-vulnerability-assessment",
    ],
    relatedPages: [
      { href: "/case-studies/", label: "Case studies" },
      { href: "/process/", label: "How we work" },
    ],
    aiSecurity: {
      title: "AI security assessments, without the vendor story.",
      intro:
        "AI is already in the business — in a chat window, a Microsoft 365 copilot, a local model on a workstation, or an agent with API access. We assess how it is used, what it can reach, and where the data goes, then give you a deployment and control plan that fits the work. Hosted frontier models, local models, and hybrid designs are all in scope. This section covers the assessment: it finds and prioritizes what is exposed. AI red team testing is the separate adversarial engagement that actively attempts the abuse a real attacker would use against the same surface.",
      areas: [
        {
          title: "AI use and data flow review",
          copy: "Map which tools are in use, what data is sent, which accounts and systems a model can reach, and where retention or training terms are unclear. The output is a plain account of exposure, not a product recommendation.",
        },
        {
          title: "Agent and tool permissions",
          copy: "For agentic workflows, review tool scope, credentials, retrieval sources, approval points, logging, and what happens when a tool call fails or is manipulated. An agent should have a defined reach, not the keys to everything.",
        },
        {
          title: "Prompt and input risk",
          copy: "Test how the application handles untrusted input, prompt injection, data leakage, and unsafe tool use. Findings are ranked by business impact so the first fixes are the ones that matter.",
        },
        {
          title: "Deployment and policy",
          copy: "Choose hosted frontier models, local models, or a hybrid design based on data sensitivity, latency, cost, and operational ownership — with a written policy your team can follow after the assessment.",
        },
      ],
      deployment: [
        "Hosted frontier models: Claude, OpenAI models, and Grok.",
        "Local open-weight models on infrastructure you control.",
        "Hybrid designs that keep selected workloads local and send others to a hosted provider.",
        "Provider choice is an architecture decision, not a partnership claim.",
      ],
      providerNote:
        "Provider names describe integrations NextGridIT can implement; they do not imply a partnership, reseller relationship, or a blanket guarantee that hosted work stays free of external data transfer.",
      link: {
        href: "/services/ai-security/",
        label: "Scope AI security and agent guardrails",
      },
      links: [
        {
          href: "/services/ai-red-team-testing/",
          label: "See AI red team testing",
        },
      ],
    },
    faq: [
      {
        question: "What is the difference between an assessment and a penetration test?",
        answer:
          "An assessment finds and prioritizes weaknesses. A penetration test actively tries to exploit them to prove real-world impact. Many organizations start with the assessment and move to testing for specific high-risk areas. Both are offered — see the vulnerability assessment and penetration testing services.",
      },
      {
        question: "How often should we reassess?",
        answer:
          "Environments change. Accounts are added, systems exposed, configurations drifted. An annual assessment is a reasonable baseline for most small businesses; compliance-driven organizations follow their regulatory schedule. The answer is driven by your environment, not a subscription.",
      },
      {
        question: "Do you fix what you find?",
        answer:
          "Findings come with a remediation roadmap you can execute yourself, and optional remediation support and validation is available — including confirming that fixes actually closed the gap.",
      },
      {
        question: "Can you keep all of our AI data on-premises?",
        answer:
          "Sometimes, but not by default. Local and hybrid designs can keep selected workloads on infrastructure you control. Hosted frontier models send prompts and data to the provider under that provider’s terms. We map the egress path and tell you which workloads can stay local, rather than claiming a blanket no-egress design.",
      },
      {
        question: "Which AI providers do you work with?",
        answer:
          "Hosted frontier models from Anthropic (Claude), OpenAI, and xAI (Grok), local open-weight models, and hybrid deployments. Provider names describe model families and deployment options; they do not imply a partnership, reseller relationship, or endorsement.",
      },
      {
        question: "Do you test AI applications or only review policy?",
        answer:
          "Both, when the scope calls for it. We review data flows, access, tool permissions, and policy, and we test how an application handles untrusted input and agent tool calls. Findings are ranked by business impact and come with a remediation plan.",
      },
    ],
  },
  {
    slug: "infrastructure-hardening",
    shortLabel: "Infrastructure Hardening",
    title: "Infrastructure Hardening and Security Cleanup",
    metaDescription:
      "Audit identity, mail, DNS, network edge, and inherited infrastructure to map what is exposed, undocumented, or still in a default state.",
    summary:
      "Close the gaps in identity, mail, network edges, and inherited infrastructure before someone else finds them first.",
    description:
      "NextGridIT leads infrastructure hardening programs for organizations that need stronger control without falling into generic MSP packaging. Engagements include identity and mail controls, externally visible service review, environment cleanup, baseline hardening, edge-system governance, and documentation that makes the environment easier to defend under pressure. This is not break-fix support — it's a deliberate effort to reduce your attack surface and operational confusion.",
    audience:
      "Best fit for organizations that inherited messy infrastructure, businesses that have grown faster than their IT controls, and teams that need a stronger defensive baseline before their next audit or growth phase.",
    outcomes: [
      "Reduced exposure across identity, mail, network edge, and inherited infrastructure",
      "Clearer ownership around public-facing systems, administrator pathways, and vendor coordination",
      "A defensible baseline for future audits, threat response, and controlled growth",
    ],
    deliverables: [
      "Infrastructure hardening assessment with prioritized remediation guidance",
      "Perimeter review across mail, DNS, identity, and network edge",
      "Documentation cleanup, ownership mapping, and operational handoff notes",
    ],
    process: [
      { title: "Environment review", description: "We audit the current state of identity, mail, DNS, network edge, and inherited infrastructure. The goal is to map what's exposed, what's undocumented, and what's been left in a default or insecure state.", duration: "1-2 weeks" },
      { title: "Prioritization and planning", description: "Findings are ranked by real risk and business impact. We build a hardening plan that tackles the most dangerous exposures first, with clear steps and effort estimates.", duration: "3-5 days" },
      { title: "Hardening execution", description: "We work through the hardening plan — tightening access controls, cleaning up defaults, improving documentation, and closing the gaps that create the most risk.", duration: "2-4 weeks" },
      { title: "Verification and documentation", description: "We verify that hardening changes are effective, document the new baseline, and deliver operational handoff notes that make the environment easier to defend going forward.", duration: "3-5 days" },
    ],
    pricing: "Project-based. Infrastructure hardening engagements typically range from $4,000-$10,000 depending on environment complexity and the scope of systems involved.",
    delivery: "Hybrid. On-site for environment review and stakeholder coordination in Upstate SC; remote for execution, analysis, and documentation. Travel available outside the region.",
    buyerPersonas: [
      "Organizations that inherited messy infrastructure and need a stronger defensive baseline",
      "Businesses that have grown faster than their IT controls can support",
      "Teams preparing for an audit or compliance review who need their environment defensible",
    ],
    relatedCaseStudies: ["m365-admin-reset"],
    relatedIndustries: ["small-business", "municipalities", "medical-offices"],
    relatedLocations: ["seneca-sc", "clemson-sc", "anderson-sc"],
    technologies: ["Microsoft 365", "Active Directory", "DNS", "Firewalls"],
    relatedTechnologies: ["windows-server", "active-directory", "tenable-sc"],
    relatedServices: ["microsoft-365", "network-wifi", "ransomware-response-recovery"],
    faq: [
      {
        question: "Do you replace an internal IT team?",
        answer:
          "Not necessarily. NextGridIT can supplement internal teams, coordinate with outside providers, or provide hands-on hardening leadership where no dedicated security function exists.",
      },
      {
        question: "Is this just break-fix support under a different name?",
        answer:
          "No. The model is designed around reducing exposure, improving control, and creating better defensive conditions rather than waiting for emergencies to stack up.",
      },
    ],
  },
  {
    slug: "it-consulting",
    shortLabel: "IT Consulting",
    title: "IT consulting in Greenville, SC",
    metaTitle: "IT Consulting in Greenville, SC",
    summary:
      "Practical IT consulting for Greenville SC small businesses: strategy, vendor decisions, and project leadership from a 20-year practitioner.",
    description:
      "Not every technology problem needs more support hours. Most of the expensive ones need a decision made correctly the first time: a growth step — new office, new building, more staff — that your current setup will not carry; a vendor decision where the quotes do not compare like for like; the question of whether to hire IT staff, outsource, or some mix; an inherited environment that nobody fully understands, right when it needs to change; or a compliance requirement arriving with a deadline. A consultant's job is to make those decisions cheaper: fewer wrong purchases, fewer dead ends, a plan your people can execute. The through-line is vendor independence: a consultant who resells hardware or takes referral fees from the vendors they recommend is not neutral — the recommendation and the commission point the same direction. The standard this practice is built around is advice shaped by what the decision needs, not by what pays for it — so when the right answer is the cheaper option or the one you already own, that is the answer you get.",
    audience:
      "For Greenville's professional services along Main Street and the West End, medical practices throughout the county, manufacturers in the I-85 corridor, and the steady population of growing 10-to-100-person companies whose IT outgrew whoever set it up originally. Also for any organization facing a decision it needs made correctly the first time: cloud versus on-premises for file storage, email, and line-of-business applications; whether an IT hire makes sense yet and what the first 90 days of that role should produce; which of three competing quotes is actually quoting the same scope; what to do about the server, firewall, or phone system that is old enough to be a risk but not yet a failure; or what a compliance requirement means for your specific environment, in plain language.",
    outcomes: [
      "Fewer wrong purchases and fewer dead ends — decisions made correctly the first time, with the reasoning written down",
      "A plan your people can execute, with options priced and trade-offs stated plainly",
      "The same person who made the recommendation can lead the work, so the plan and the implementation never diverge",
    ],
    deliverables: [
      "The assessment itself — an inventory of what exists, what it costs, and where the risk sits, documented so it stays useful after the engagement ends",
      "An options analysis with real numbers for each path — cost, effort, trade-offs — including the do-nothing baseline",
      "A written recommendation with its reasoning, so a future decision can be checked against it instead of re-litigated",
      "An implementation plan your staff, your IT provider, or NextGridIT can execute against",
    ],
    process: [
      { title: "Assessment", description: "What you have, what it costs, what depends on what, and where the risk sits. Documented, not from memory.", duration: "1-2 weeks" },
      { title: "Options with real numbers", description: "Two or three paths, each with cost, effort, and trade-offs stated plainly — including the option of doing nothing, if that is the honest answer.", duration: "1 week" },
      { title: "Decision support", description: "The recommendation, the reasoning, and what would have to be true for a different choice to win. You keep the analysis.", duration: "1 week" },
      { title: "Project leadership", description: "If the decision needs execution, the same person who made the recommendation can lead the work — vendor coordination, cutover planning, verification — so the plan and the implementation never diverge.", duration: "As needed" },
    ],
    pricing:
      "Consulting engagements are scoped like the engineering work they come from — assessment, options, decision support, and optional project leadership — with the quote agreed before work begins.",
    delivery:
      "NextGridIT is based in Seneca, and Greenville is a short drive up the road — close enough for on-site work, scoping visits, and sitting in the meeting where the decision actually gets made. Serving Greenville businesses from Seneca, on-site when the work calls for it.",
    buyerPersonas: [
      "Owner-operators weighing a growth step their current setup will not carry",
      "Organizations deciding whether to hire IT staff — and what the role should own",
      "Buyers staring at three competing quotes that do not compare like for like",
      "Organizations with an inherited environment nobody fully understands",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["small-business", "medical-offices", "manufacturing-defense"],
    relatedLocations: ["greenville-sc"],
    technologies: ["Microsoft 365", "Cloud infrastructure", "Network infrastructure"],
    relatedServices: ["msp-transition", "vendor-lockout-recovery", "managed-it-co-managed-it", "infrastructure-hardening"],
    relatedPages: [{ href: "/process/", label: "How we work" }],
    faq: [
      {
        question: "Do you sell hardware or software?",
        answer:
          "Recommendations name products, because a decision without a name is not a decision. What to buy stays your call — the deliverable is the recommendation, its reasoning, and the trade-offs.",
      },
      {
        question: "Can you review our MSP's proposal or contract?",
        answer:
          "Yes. Reviewing proposals, contracts, and scopes from other providers is a standard engagement. The deliverable is what the proposal actually commits to, what it leaves out, and what it should cost.",
      },
      {
        question: "How is this different from your other services?",
        answer:
          "Assessments and hardening are engagements that do the work. Consulting is the engagement that decides what work to do. They connect: most consulting engagements end by handing into one of the services, and most service work starts from a consulting decision.",
      },
    ],
  },
  {
    slug: "microsoft-365",
    shortLabel: "Microsoft 365",
    title: "Microsoft 365 Support in Seneca, SC",
    summary:
      "Administration, cleanup, security, and migration support across Microsoft 365, Entra ID, Azure, and related cloud systems.",
    description:
      "NextGridIT helps organizations plan, improve, and support cloud, hybrid, and on-prem connected environments with an emphasis on Microsoft 365, Entra ID, Azure, and practical identity administration. Work can include tenant cleanup, MFA rollout, secure collaboration setup, mailbox and account administration, cloud workload planning, hybrid integration, migration support, and documentation. Professional experience includes a 4,000-account Microsoft 365 migration, with an emphasis on doing it right the first time.",
    audience:
      "Best fit for organizations that depend on Microsoft 365 but need cleaner administration, better identity controls, or a safer migration path — especially those recovering from a rushed or neglected setup.",
    outcomes: [
      "Improved tenant hygiene and account security",
      "Easier Microsoft 365 administration and support",
      "Reduced risk around identity, email, collaboration systems, and the workloads connected to them",
    ],
    deliverables: [
      "Tenant review and remediation roadmap",
      "Identity and access control improvements",
      "Administration standards and support documentation",
    ],
    process: [
      { title: "Tenant review", description: "We audit the current Microsoft 365 tenant — identity configuration, mail settings, account hygiene, license allocation, and security defaults. The goal is to find what's risky, what's wasted, and what's undocumented.", duration: "3-5 days" },
      { title: "Remediation planning", description: "We build a prioritized plan covering MFA enforcement, stale account cleanup, administrative role tightening, and any migration or consolidation needs.", duration: "2-3 days" },
      { title: "Execution and cleanup", description: "We work through the remediation plan — enforcing MFA, removing stale accounts, tightening admin roles, cleaning up mail routing, and documenting what the client actually owns.", duration: "1-2 weeks" },
      { title: "Documentation and handoff", description: "We deliver administration standards, support documentation, and a clean tenant that's easier to manage and defend going forward.", duration: "2-3 days" },
    ],
    pricing: "Project-based. Microsoft 365 cleanup and hardening engagements typically range from $2,000-$6,000 depending on tenant size and complexity. Migration projects quoted separately. Entry package: Microsoft 365 Security Review — fixed $1,250 for a read-only tenant review, up to 50 users, with a prioritized fix list and a one-hour walkthrough.",
    pricingEntry: { label: "Microsoft 365 Security Review", href: "/pricing/#microsoft-365-security-review" },
    delivery: "Remote-first for most Microsoft 365 work. On-site available for planning sessions and stakeholder coordination in Upstate SC.",
    buyerPersonas: [
      "Organizations that depend on Microsoft 365 but need cleaner administration",
      "Businesses recovering from a rushed or neglected tenant setup",
      "Practices that need better identity controls for compliance",
    ],
    relatedCaseStudies: ["m365-admin-reset"],
    relatedIndustries: ["medical-offices", "small-business", "multi-site-properties"],
    relatedLocations: ["greenville-sc", "easley-sc", "clemson-sc"],
    technologies: ["Microsoft 365", "Entra ID", "Azure", "Exchange Online"],
    relatedTechnologies: ["microsoft-365", "entra-id"],
    relatedServices: ["cyber-insurance-readiness", "managed-it-co-managed-it", "infrastructure-hardening", "network-wifi"],
    faq: [
      {
        question: "Do you handle Microsoft 365 cleanup after a rushed setup?",
        answer:
          "Yes. A common engagement is reviewing an existing tenant, removing risky defaults, tightening administration, and documenting what the client actually owns.",
      },
      {
        question: "Do you only work with Microsoft?",
        answer:
          "Microsoft is a core strength, but related AWS, Google, and Apple environments can also be supported when they are part of the broader operating environment.",
      },
    ],
  },
  {
    slug: "network-wifi",
    shortLabel: "Networks, Wi-Fi & Cabling",
    title: "Business Networks, Wi-Fi & Cabling",
    summary:
      "Business network cabling, Ethernet drops, Wi-Fi deployment, and network cleanup for offices and properties across Upstate South Carolina.",
    description:
      "NextGridIT designs, upgrades, and deploys business and property networks, including the cabling that connects them. We install Ethernet cable runs and network drops for desks, access points, cameras, and other business devices; terminate and label connections; and clean up racks and patch panels. Cabling is scoped alongside the equipment and connectivity you need, from a few additional connections to a broader network rollout. Network work also includes Ubiquiti and UniFi deployments, guest Wi-Fi separation, multi-building connectivity planning, and firewall coordination.",
    audience:
      "Best fit for offices adding desks or moving equipment, owners dealing with unreliable connections or tangled wiring, and properties needing coordinated cabling, Wi-Fi, and network deployment.",
    outcomes: [
      "Improved Wi-Fi coverage and network reliability",
      "Reliable wired connections with labeled cabling that is easier to maintain",
      "Cleaner separation of guest, staff, device, and payment traffic",
      "Better network documentation and deployment sequencing for future growth",
    ],
    deliverables: [
      "Network assessment and topology guidance",
      "Coverage, segmentation, hardware, and deployment recommendations",
      "Ethernet cable runs and network drops for desks, access points, and cameras",
      "Cable termination, patch-panel connections, labeling, and rack cleanup",
      "Connectivity testing and a record of installed network drops",
      "Deployment notes and environment documentation",
    ],
    process: [
      { title: "Site assessment", description: "We walk the property, evaluate the existing network, identify coverage gaps, and map the physical layout. For outdoor and multi-building sites, this includes signal testing and cable path planning.", duration: "1-3 days" },
      { title: "Design and planning", description: "We plan cable routes, drop locations, network topology, coverage, hardware, and deployment sequencing. Guest, staff, device, and payment traffic get clean separation from the start.", duration: "3-5 days" },
      { title: "Deployment", description: "We install the agreed cabling and network equipment — cable runs, terminations, switching, access points, VLANs, firewalls, and guest access. Deployment is sequenced to minimize downtime and verify connectivity at each step.", duration: "1-3 weeks" },
      { title: "Testing and documentation", description: "We test installed connections, verify coverage and segmentation, and deliver cable labels, drop records, topology diagrams, and deployment notes appropriate to the project scope.", duration: "2-3 days" },
    ],
    pricing: "Project-based. Full network deployments typically range from $3,000-$12,000 depending on property size, number of buildings, and hardware requirements. Smaller cabling additions and cleanup are quoted for their specific scope, including drop count, cable routes, and building access. Hardware costs are separate and quoted per project.",
    delivery: "On-site required for assessment and deployment in Upstate SC and surrounding region. Remote available for planning and documentation.",
    buyerPersonas: [
      "Property owners who need Wi-Fi that actually works beyond the front desk",
      "Municipalities that need public Wi-Fi with proper guest separation",
      "Businesses with flaky networks and no documentation for what they have",
      "Office owners adding workstations, access points, or cameras who need network cabling",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["municipalities", "campgrounds", "multi-site-properties"],
    relatedLocations: ["seneca-sc", "anderson-sc", "greenville-sc"],
    technologies: ["Ethernet cabling", "Patch panels", "Ubiquiti UniFi", "Firewalls", "VLANs", "Public Wi-Fi"],
    relatedTechnologies: ["ubiquiti-unifi"],
    relatedServices: ["camera-systems", "infrastructure-hardening", "microsoft-365"],
    faq: [
      {
        question: "Do you install business network cabling?",
        answer:
          "Yes. We install Ethernet cable runs and network drops, terminate and label connections, organize patch panels and racks, and test connectivity. Cabling is part of our business network and IT infrastructure work, including connections for desks, Wi-Fi access points, and cameras.",
      },
      {
        question: "Can you help with just a few additional network drops?",
        answer:
          "Yes. A focused cabling addition or cleanup can be scoped on its own. Tell us what needs connecting, where the equipment will be, and your timeline. We review the site and agree on the work, pricing, and schedule before starting; the full network deployment timeline does not apply to every smaller job.",
      },
      {
        question: "Can you help with public or guest Wi-Fi separation?",
        answer:
          "Yes. Segmentation and guest access design are a core part of safer network and payment-aware environments.",
      },
      {
        question: "Do you only work on new installs?",
        answer:
          "No. Many projects start with inherited, partially working networks that need cleanup, reorganization, and better visibility.",
      },
    ],
  },
  {
    slug: "security-audits-pentesting",
    shortLabel: "Penetration Testing",
    title: "Penetration Testing in Upstate SC",
    metaDescription:
      "Black box, trusted-access, or targeted penetration testing with a defined scope, rules of engagement, and remediation help for each finding.",
    summary:
      "Black box and trusted-access penetration testing with remediation help and real-world risk review for each finding.",
    description:
      "NextGridIT provides scoped security audits and penetration testing for organizations that need more than a vulnerability dump. Engagements can include black box testing, trusted-access pentests, targeted exposure review, and follow-up remediation support. Each finding is written with practical business context so the client understands what is actually risky, what is mostly noise, and what to fix first. As an active bug bounty researcher on Microsoft and HackerOne platforms, the testing methodology reflects real-world attack techniques — not just scanner output. AI-specific testing — LLM applications, retrieval pipelines, and agent tool boundaries — is the AI counterpart to this work, offered as AI red team testing.",
    audience:
      "Best fit for organizations that need a clearer picture of real exposure before a project, after a major change, before outside review, or as part of a broader security improvement effort.",
    outcomes: [
      "Validated external exposure through black box testing from an attacker perspective",
      "Reviewed internal trust assumptions and escalation paths through trusted-access pentests",
      "Prioritized remediation work with practical business context attached to every finding",
    ],
    deliverables: [
      "Scoping notes, rules of engagement, and assessment summary",
      "Findings report with real-world risk review and remediation guidance",
      "Optional validation help after fixes are applied so the work actually closes out cleanly",
    ],
    process: [
      { title: "Scoping and rules of engagement", description: "We define the test scope — black box, trusted-access, or targeted — and establish rules of engagement, timing windows, and communication protocols.", duration: "2-3 days" },
      { title: "Testing and exploitation", description: "We execute the assessment using real-world attack techniques informed by active bug bounty research. Every finding is validated and documented with evidence, not scanner screenshots.", duration: "1-2 weeks" },
      { title: "Analysis and reporting", description: "Findings are analyzed for real business impact and written with practical remediation guidance. You understand what's actually risky, what's noise, and what to fix first.", duration: "3-5 days" },
      { title: "Remediation support", description: "Optional follow-up helps your team implement fixes and validates that the work actually closes out cleanly. We don't just hand over a report and disappear.", duration: "1-2 weeks" },
    ],
    pricing: "Project-based. Penetration tests typically range from $4,000-$12,000 depending on scope (black box vs. trusted-access vs. targeted), number of systems, and whether remediation support is included.",
    delivery: "Remote-first for external testing. On-site available for trusted-access testing and debriefings in Upstate SC and surrounding region. Travel available for clients outside the area.",
    buyerPersonas: [
      "Organizations that need a clearer picture of real exposure before a project or after a major change",
      "Compliance-driven teams that need validated findings, not just scanner output",
      "Companies evaluating their security posture with real-world attack simulation",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["small-business", "medical-offices", "municipalities"],
    relatedLocations: ["greenville-sc", "anderson-sc", "clemson-sc"],
    technologies: [
      "Black box testing",
      "Trusted-access pentesting",
      "Identity and access review",
      "Remediation validation",
    ],
    relatedServices: ["vulnerability-assessment", "ai-red-team-testing"],
    faq: [
      {
        question: "What is the difference between a black box and a trusted-access pentest?",
        answer:
          "A black box engagement starts from the outside with minimal prior knowledge, while a trusted-access pentest assumes some level of internal access so privilege paths, lateral movement, and deeper trust issues can be reviewed.",
      },
      {
        question: "Do you only hand over a report?",
        answer:
          "No. The goal is to help the client understand what matters, correct the issues, and validate the fixes rather than disappearing behind a findings spreadsheet.",
      },
    ],
  },
  {
    slug: "vciso-security-leadership",
    shortLabel: "vCISO & Security Leadership",
    title: "vCISO and security leadership in Upstate SC",
    metaTitle: "vCISO & Security Leadership in Upstate SC",
    summary:
      "Fractional security leadership for Upstate SC: risk programs, compliance roadmaps, and executive-ready decisions without a full-time hire.",
    description:
      "There is a version of this problem all over the Upstate: a business with real security obligations — a medical practice under HIPAA, a manufacturer with DFARS flow-down, a municipality, a financial or legal practice — and no one whose actual job is security. The office manager owns it by default. The IT provider owns the tools but not the risk. Nobody owns the question of what to be doing, in what order, and how to explain it to a board, insurer, or auditor. A full-time CISO is a $250,000-$400,000+ position (market observation, 2026 published estimates) — and a 40-person company does not need one full time. It needs one a few days a month, with real authority behind the recommendations. The standing behind the role is not a certificate wall — it is current, senior, daily security practice: MARS-E and NIST 800-53 compliance environments, POA&M remediation, risk-based vulnerability management, and a Microsoft security advisory acknowledgment (CVE-2025-33051) for a reported Exchange Server vulnerability.",
    audience:
      "Best fit for Upstate medical practices that need named security leadership for HIPAA without a six-figure hire, manufacturers holding DoD contracts or expecting DFARS flow-down, municipalities that need someone accountable for security decisions and able to explain them in a council meeting, and professional-services firms whose cyber-insurance applications have started asking questions nobody in the building can answer. It is not for organizations that need a staffed security operations center, real-time monitoring, or incident response on retainer.",
    outcomes: [
      "A risk register that exists — your actual risks, written down, ranked, with owners",
      "A security roadmap sequenced by real risk and business impact, not by vendor quarter",
      "Policy decisions made and documented at the standard your industry expects",
      "Vendor and IT-provider review — the security questions to ask before you sign, and the ones your current providers should already have answered",
      "Executive-ready reporting in plain language for owners, boards, and city councils",
      "Compliance program ownership for HIPAA and NIST 800-171 environments — the leadership layer above assessments",
    ],
    deliverables: [
      "A risk register draft — your top risks, ranked, with a first pass at owners and exposure",
      "A security roadmap — the first three moves and why those three",
      "The policy shortlist — which policies your auditors, insurers, and clients actually require, and the order to decide them in",
      "One executive report — where you stand, what changed this quarter, what it cost, what is next",
    ],
    process: [
      { title: "Fixed monthly scope", description: "Set days, set deliverables, a standing cadence for reviews and escalations — agreed in writing before the engagement begins.", duration: "Agreed up front" },
      { title: "Risk register draft", description: "Your top risks, ranked, with a first pass at owners and exposure — built from an assessment if one is current, or from a scoped review if it is not.", duration: "First quarter" },
      { title: "Roadmap and policy shortlist", description: "The first three moves and why those three, plus which policies your auditors, insurers, and clients actually require and the order to decide them in.", duration: "First quarter" },
      { title: "Standing cadence", description: "Reviews, decisions, reporting, and re-prioritization as your environment and obligations change.", duration: "Ongoing" },
    ],
    pricing:
      "For context only — market observations from 2026 published estimates, not NextGridIT prices: vCISO engagements nationally run roughly $3,000-$25,000 per month depending on scope, with advisory retainers around 1-2 days per month at the low end of that range. The monthly scope and rate here are agreed in writing before the engagement begins.",
    delivery:
      "A fixed monthly scope — set days, set deliverables, a standing cadence for reviews and escalations. Within the agreed scope, presenting the security posture in plain language to a board, owner group, or council is a core part of the role, not an extra. It is deliberately not an invented 24/7 presence, a one-person SOC, or a compliance-in-a-box subscription.",
    buyerPersonas: [
      "Medical practices that need named security leadership for HIPAA without a six-figure hire",
      "Manufacturers holding DoD contracts or expecting DFARS flow-down",
      "Municipalities that need someone accountable for security decisions",
      "Professional-services firms whose cyber-insurance applications ask questions nobody can answer",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["medical-offices", "manufacturing-defense", "municipalities"],
    relatedLocations: ["greenville-sc"],
    technologies: ["MARS-E", "NIST 800-53", "NIST 800-171", "Tenable.sc"],
    relatedServices: ["hipaa-security-assessment", "nist-800-171-readiness", "cybersecurity-services", "ransomware-response-recovery"],
    faq: [
      {
        question: "Is vCISO right for us?",
        answer:
          "If you have compliance obligations, an insurer asking questions, or a growing pile of security decisions nobody owns — and you are not ready or able to hire a full-time security executive — a fractional arrangement is the standard answer. A first conversation settles it.",
      },
      {
        question: "How is this different from an assessment?",
        answer:
          "An assessment is a point-in-time answer: here are your gaps, here is the plan. The vCISO function is the ongoing ownership of that plan — prioritizing, deciding, reporting, and re-prioritizing as things change. Most engagements start with an assessment and keep going.",
      },
      {
        question: "Do you attend board or council meetings?",
        answer:
          "Within the agreed scope, yes — presenting the security posture in plain language to a board, owner group, or council is a core part of the role, not an extra.",
      },
    ],
  },
  {
    slug: "ransomware-response-recovery",
    shortLabel: "Ransomware Response & Recovery",
    title: "Ransomware response and recovery in Upstate SC",
    metaTitle: "Ransomware Response & Recovery in Upstate SC",
    summary:
      "Ransomware readiness and recovery for Upstate SC businesses: backups that survive, containment steps, and a practiced response path before you need it.",
    description:
      "Ransomware is rarely cinematic. It is a Tuesday morning when files will not open, printers spew ransom notes, and someone realizes the backup has not run since spring — the encryption usually happened days earlier, and the note is the invoice. The numbers behind the fear are real but not destiny: the average cost of a data breach in the US reached a record $10.22 million in 2025, with healthcare the most-affected industry for the 14th consecutive year at $7.42 million (IBM Cost of a Data Breach 2025 — market data, not a prediction for any one business). And it happens here: ScanSource, headquartered in Greenville, SC, was hit in May 2023, disclosed it within days, and reported itself fully operational roughly a month later. Local, survivable, and expensive.",
    audience:
      "For Upstate businesses that want the readiness work done before an event — backups that survive encryption, identity hardening, segmentation, and a written response plan — and a practiced response path for coordination and judgment if one happens. It is not a 24/7 incident-response capability: if you are mid-incident right now, your first calls are your insurer, your counsel, and a dedicated IR firm.",
    outcomes: [
      "Backups that survive — the 3-2-1 pattern with immutability or object-lock, separate credentials, and restore tests that actually happen",
      "Identity hardened — MFA on email and administrative accounts, conditional access, dormant accounts removed",
      "Segmentation that turns a total outage into a partial one",
      "A written response plan — one page, tested once",
    ],
    deliverables: [
      "A readiness review — what you have, what survives encryption today, and the shortest list of changes that moves the odds most",
      "A prioritized readiness work list — backup architecture, MFA and identity hardening, segmentation of critical systems",
      "The one-page response plan — who decides, who to call, in what order",
      "After-action findings — how it happened, and confirmation the door is closed",
    ],
    process: [
      { title: "Isolate, do not power off", description: "Disconnect affected systems from the network — unplugging the cable, disabling the switch port. Powering down can destroy the memory evidence an investigation needs.", duration: "Immediately" },
      { title: "Preserve what you have", description: "Do not start deleting encrypted files or reformatting. The note, the encrypted files, and the logs are evidence for your insurer and law enforcement.", duration: "First hour" },
      { title: "Call your insurance and your counsel", description: "Cyber policies have notification requirements and approved-vendor lists; acting outside them can void coverage. If you do not have counsel or a policy, that is a decision to make now, not mid-incident.", duration: "First hours" },
      { title: "Do not rush the payment decision", description: "Paying funds the next attack, may not return usable data, and in some cases is legally restricted. It is a business decision to be made with counsel, your insurer, and competent technical input — not a reflex at hour two.", duration: "Before deciding" },
      { title: "Change credentials from a known-clean system", description: "Assume the attacker holds anything that was typed or stored during the intrusion window. Recovery verifies the backup is clean before restoring, restores in priority order — identity first, then the systems the business runs on — and verifies the entry path is closed before reconnecting.", duration: "Before recovery" },
    ],
    pricing:
      "Less than the event — that is the honest general answer, and specific numbers depend on environment. A readiness review scopes it: what you have, what survives encryption today, and the shortest list of changes that moves the odds most.",
    delivery:
      "Readiness work — backups, identity, segmentation, planning, testing — is a core engagement — remote and scoped on-site work from Seneca across Greenville, Spartanburg, Anderson, Pickens and Oconee counties, with remote follow-up. Active incident response at 3 a.m. with a staffed team is a different business; where NextGridIT fits in an event is coordination and judgment: technical containment decisions, clean-restore verification, credential reset, and the after-action that makes the next attempt fail.",
    buyerPersonas: [
      "Businesses that want backups verified before an event, not after",
      "Organizations whose cyber insurer has started asking ransomware questions",
      "Medical practices and municipalities that cannot afford a total outage",
      "Owners who want a written, tested response plan on file",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["medical-offices", "municipalities", "small-business"],
    relatedLocations: ["greenville-sc", "seneca-sc"],
    technologies: ["Backup systems", "Microsoft 365", "Network segmentation"],
    relatedTechnologies: ["backup-systems"],
    relatedServices: ["microsoft-365", "infrastructure-hardening", "vulnerability-assessment", "cybersecurity-services", "vciso-security-leadership"],
    relatedGuides: ["network-segmentation-for-small-businesses"],
    faq: [
      {
        question: "Should we pay?",
        answer:
          "That is a business and legal decision made with counsel and your insurer. What is knowable in advance: payment does not guarantee usable decryption, does not remove the attacker's access, and funds the next attack. Organizations that recover without paying generally did so because their backups worked. Prepare for that outcome instead.",
      },
      {
        question: "Are our backups enough?",
        answer:
          "Only if they are separated from production credentials, immutable or offline, and actually tested by restoring. A readiness review answers it for your specific setup in days, not after an event.",
      },
      {
        question: "What does preparation actually involve?",
        answer:
          "The readiness review, then prioritized work: backup architecture, MFA and identity hardening, segmentation of critical systems, and the one-page response plan. Most environments get the majority of the risk reduction from the first three.",
      },
    ],
  },
  {
    slug: "camera-systems",
    shortLabel: "Camera Systems",
    title: "Camera Systems and Surveillance Infrastructure",
    summary:
      "Camera, sensor, and local capture infrastructure designed for sites that need visibility without surrendering footage to a third-party cloud.",
    description:
      "NextGridIT designs and supports surveillance systems where on-site visibility, local processing, and tailored coverage matter. Projects include full camera installs, site planning, integration with broader network infrastructure, local NVR design, and controlled AI-assisted video workflows where appropriate. The preference is local-first control — you own your footage, your retention policies, and your system.",
    audience:
      "Best fit for properties, small businesses, municipalities, and specialty sites that need stronger perimeter visibility without handing everything to a third-party cloud platform.",
    outcomes: [
      "Improved visibility across entrances, public spaces, and operational areas",
      "More control of footage, sensor telemetry, and system ownership close to the site",
      "Surveillance infrastructure coordinated with the underlying network design",
    ],
    deliverables: [
      "Site coverage planning and deployment recommendations",
      "Camera, NVR, and sensor installation scope",
      "Local-first processing and retention guidance where relevant",
    ],
    process: [
      { title: "Site survey", description: "We walk the property, identify coverage requirements for entrances, public spaces, and operational areas, and map camera placement, cable paths, and NVR location.", duration: "1-2 days" },
      { title: "Design and planning", description: "We design the surveillance system — camera selection, NVR capacity, retention policies, and network integration. The preference is local-first control where you own your footage and your system.", duration: "2-3 days" },
      { title: "Installation", description: "We install cameras, NVR, switching, and cabling. Installation is coordinated with any network work so the systems fit together cleanly from the start.", duration: "1-2 weeks" },
      { title: "Testing and handoff", description: "We verify coverage, test recording and retention, and deliver documentation including camera maps, credential records, and retention configuration.", duration: "1-2 days" },
    ],
    pricing: "Project-based. Camera system deployments typically range from $2,500-$10,000 for labor and configuration. Hardware costs are separate and quoted per project.",
    delivery: "On-site required for survey and installation in Upstate SC and surrounding region. Remote available for NVR configuration and documentation.",
    buyerPersonas: [
      "Property owners who need visibility without surrendering footage to a third-party cloud",
      "Municipalities that need perimeter and public space surveillance",
      "Businesses that want camera systems coordinated with their network infrastructure",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["municipalities", "campgrounds", "multi-site-properties"],
    relatedLocations: ["seneca-sc", "easley-sc", "greenville-sc"],
    relatedServices: ["network-wifi", "infrastructure-hardening", "msp-transition"],
    technologies: ["IP cameras", "Local NVR", "PoE switching", "Local AI processing"],
    faq: [
      {
        question: "Do you support cloud-only camera platforms?",
        answer:
          "The preference is local-first control when it is the right fit, but the recommendation depends on site needs, retention goals, and budget.",
      },
      {
        question: "Can camera work be combined with network upgrades?",
        answer:
          "Yes. Camera projects often make the most sense when they are designed alongside switching, Wi-Fi, cabling, and site connectivity plans.",
      },
    ],
  },
  {
    slug: "private-ai",
    shortLabel: "AI Implementation",
    title: "Hosted and Local AI Implementation",
    summary:
      "Hosted, local, and hybrid AI workflows — Claude, OpenAI, Grok, and models you run yourself — matched to the job, its data, and its budget.",
    description:
      "NextGridIT implements AI where the work actually runs best. We configure hosted frontier models — Anthropic's Claude, OpenAI's models, and xAI's Grok — alongside models you can run locally on your own infrastructure. Engagements begin with a workflow: try representative tasks, compare quality, data-handling requirements, latency, and operating budget, then choose a combination that fits. A high-capability hosted model can help with a complex analysis when the organization permits that data to be sent. A local model can classify or extract information from sensitive records close to the source. A hybrid workflow can keep originals on-premises and send only an approved excerpt to a hosted model where appropriate. Provider names describe integrations NextGridIT can implement; they do not imply a partnership, reseller relationship, or a blanket guarantee that hosted work stays free of external data transfer.",
    audience:
      "Best fit for organizations that want to put AI to work on a real workflow and need a clear answer on hosted versus local deployment. That includes teams with sensitive data that should not leave the environment by default, and teams whose priority is capability, latency, or operating cost. Implementation and adversarial testing are separate engagements: this work configures the deployment, and AI red team testing probes how the deployed system behaves under pressure.",
    outcomes: [
      "A tested recommendation for hosted, local, or hybrid deployment on a real workflow",
      "Model and infrastructure configuration matched to data handling, latency, and budget",
      "A practical deployment roadmap with governance and handoff",
    ],
    deliverables: [
      "Workflow assessment with representative tasks and a hosted-versus-local comparison",
      "Model selection and configuration — Anthropic Claude, OpenAI, xAI Grok, and local models",
      "Infrastructure planning for on-premise, private, or hybrid inference",
      "Deployment roadmap with data-handling and governance notes",
    ],
    process: [
      { title: "Workflow and data review", description: "We start with a workflow, not a model. We map the job, the records involved, who needs the output, and what data-handling rules apply. That determines whether hosted, local, or hybrid is even worth testing.", duration: "3-5 days" },
      { title: "Hosted and local comparison", description: "We run representative tasks against hosted and local options. The comparison covers output quality, data-handling requirements, latency, and operating budget so the choice is based on evidence rather than a vendor default.", duration: "3-5 days" },
      { title: "Deployment design", description: "For the chosen path, we configure the models, inference workflow, access controls, and data boundaries. Hosted work gets explicit approval boundaries; local and hybrid work gets the retention and isolation rules the environment requires.", duration: "3-5 days" },
      { title: "Roadmap and handoff", description: "We deliver a practical deployment roadmap with governance considerations, infrastructure specifications, and a clear timeline. This is a consulting engagement — you own the plan, the configuration, and the infrastructure.", duration: "2-3 days" },
    ],
    pricing: "Project-based. AI implementation engagements typically range from $3,000-$8,000 depending on use case complexity and infrastructure requirements. Does not include hardware or provider usage costs.",
    delivery: "Remote-first for assessment and planning. On-site available for infrastructure review in Upstate SC.",
    buyerPersonas: [
      "Organizations that want AI on a real workflow and need a clear hosted-versus-local answer",
      "Security teams evaluating private inference for sensitive records",
      "Businesses that want a realistic assessment of what hosted and local AI can each do for them",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["small-business", "medical-offices"],
    relatedLocations: ["greenville-sc", "clemson-sc", "anderson-sc"],
    technologies: ["Anthropic Claude", "OpenAI models", "xAI Grok", "Local LLM deployment", "Hybrid inference workflows"],
    relatedTechnologies: ["backup-systems"],
    relatedServices: ["ai-security", "ai-red-team-testing"],
    relatedPages: [{ href: "/local-first/", label: "Local-first systems" }],
    faq: [
      {
        question: "Which AI models can NextGridIT work with?",
        answer:
          "We configure hosted models including Anthropic's Claude, OpenAI's models, and xAI's Grok, alongside models you can run locally. The right choice depends on the workflow, the data involved, latency needs, and operating budget. Provider names describe integrations we can implement; they do not imply a partnership or reseller relationship.",
      },
      {
        question: "How do you decide between hosted and local AI?",
        answer:
          "We begin with a workflow and try representative tasks. A hosted model may be the better fit for a complex analysis when the organization permits that data to be sent. A local model may be better for classifying or extracting sensitive records close to the source. A hybrid workflow can keep originals on-premises and send only an approved excerpt to a hosted model. Quality, data handling, latency, and cost decide the combination — not a default preference.",
      },
      {
        question: "Do we need expensive GPU hardware?",
        answer:
          "Not necessarily. Many useful local models run on modest hardware, and a hosted model may remove the need for local compute entirely. The right approach depends on your use case, data volume, and performance requirements — which is exactly what the assessment covers.",
      },
    ],
  },
  {
    slug: "ai-security",
    shortLabel: "AI Security & Guardrails",
    title: "AI Security & Agent Guardrails in Upstate South Carolina",
    metaTitle: "AI Security & Agent Guardrails in Upstate SC",
    metaDescription:
      "Scoped AI governance and agent guardrails consulting: data flows, model routing, agent permissions and control validation across hosted, local and hybrid AI.",
    kicker: "AI Governance & Guardrails",
    summary:
      "Scoped AI governance and agent guardrails consulting for data flows, model routing, agent permissions, and control validation — hosted Claude, OpenAI, and Grok, plus private and hybrid deployments.",
    description:
      "NextGridIT treats AI security as a governance and engineering problem, not a product purchase. The engagement starts with a written model of how AI actually reaches the business: which hosted, private, or hybrid models are in use; what data each workflow sends; which accounts, tools, and systems an agent can reach; and where a human approval or rollback belongs. We then validate the controls that matter on a scoped basis — prompt injection and untrusted input handling, tool-permission boundaries, retrieval sources, logging, and failure behavior — and hand over a policy your team can operate. Recommendations are informed by public Aegis engineering: the WAF's request handling, SSH-MCP's rule-checked command scope, API-MCP's declared endpoint tools, and DNS policy enforcement. This is scoped consulting. There is no Aegis managed service SKU, and no guarantee that a tool or a policy eliminates AI risk. Provider names describe integrations NextGridIT can implement; they do not imply a partnership, reseller relationship, or a blanket guarantee that hosted work stays free of external data transfer.",
    audience:
      "For organizations already using AI, or about to give an agent access to real systems — Microsoft 365, line-of-business APIs, servers, or network devices. It also fits leaders who need a defensible acceptable-use and agent-permission policy before adoption expands, and security teams that need evidence rather than a vendor slide.",
    outcomes: [
      "A data-flow and model-routing map covering hosted, private, and hybrid AI",
      "A tested agent permission boundary with logging, approval, and rollback defined",
      "A scoped control validation record and a policy your team can own",
    ],
    deliverables: [
      "Data-flow and model-routing map: what leaves the environment, to which provider, under which terms",
      "Agent permissions and tool inventory: scope, credentials, retrieval sources, approval points, and failure behavior",
      "Scoped control validation: prompt-injection and untrusted-input handling, tool boundaries, logging, and rollback evidence",
      "Policy handoff: a written acceptable-use and guardrail policy with owners, review cadence, and rollback steps",
    ],
    process: [
      { title: "Scope and buyer goals", description: "We agree what decision the engagement has to support — a new agent rollout, an AI policy for the business, a customer or insurer question, or a specific workflow that already has access. The scoping call is free, and you leave it knowing whether this is a focused review or a broader guardrail program.", duration: "Free" },
      { title: "Map data and agent reach", description: "We document the models in use and the path each workflow takes: hosted provider or local runtime, what data is sent, which accounts and tools an agent can reach, and where approval or rollback is missing. The output is a plain account of exposure, not a product recommendation.", duration: "1-2 weeks" },
      { title: "Validate scoped controls", description: "On the agreed scope, we test prompt injection and untrusted input handling, tool-permission boundaries, retrieval sources, logging, and failure behavior. Findings are ranked by business impact, with evidence you can follow and the first fixes named.", duration: "1-2 weeks" },
      { title: "Policy handoff and rollback", description: "We deliver the guardrail policy, an owner for each control, a review cadence, and a tested rollback path for an agent or workflow that misbehaves. The plan is written for your team to operate after the engagement.", duration: "2-3 days" },
    ],
    pricing:
      "Scoped per engagement — a focused review, a full guardrail program, and validation-only work each carry their own project pricing, agreed before work begins. There is no Aegis managed service SKU; Aegis products remain free and self-hosted. Entry package: AI Security & Agent Guardrails Assessment — fixed $3,500 for one AI tool or agent deployment: data-flow map, permission inventory, control validation, and a written policy with a tested rollback. The scoping call is free.,",
    pricingEntry: { label: "AI Security & Agent Guardrails Assessment", href: "/pricing/#ai-security-agent-guardrails-assessment" },
    delivery:
      "Remote and scoped on-site work from Seneca across Greenville, Spartanburg, Anderson, Pickens, and Oconee counties. Remote-first for mapping, policy, and evidence review; project travel when the engagement requires it.",
    buyerPersonas: [
      "Organizations giving AI agents access to Microsoft 365, APIs, servers, or network devices",
      "Leaders who need an acceptable-use and agent-permission policy before adoption expands",
      "Security teams that need scoped control evidence, logging, and a rollback plan",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["medical-offices", "manufacturing-defense", "small-business", "municipalities"],
    relatedLocations: ["greenville-sc", "clemson-sc", "anderson-sc", "seneca-sc"],
    serviceAreaSchema: [
      { type: "AdministrativeArea", name: "Greenville County" },
      { type: "AdministrativeArea", name: "Spartanburg County" },
      { type: "AdministrativeArea", name: "Anderson County" },
      { type: "AdministrativeArea", name: "Pickens County" },
      { type: "AdministrativeArea", name: "Oconee County" },
    ],
    technologies: [
      "Anthropic Claude",
      "OpenAI models",
      "xAI Grok",
      "Private and hybrid models",
      "Aegis WAF",
      "Aegis SSH-MCP",
      "Aegis API-MCP",
      "MCP",
    ],
    relatedServices: ["private-ai", "cybersecurity-services", "security-audits-pentesting", "vciso-security-leadership", "ai-red-team-testing"],
    deploymentNote: {
      text: "The design bias behind those choices is explained in",
      linkLabel: "local-first and hybrid systems",
      href: "/local-first/",
    },
    relatedPages: [
      { href: "/case-studies/aegis-dns-policy-enforcement/", label: "Aegis DNS policy enforcement engineering case" },
      { href: "/labs/", label: "NextGrid Labs" },
      { href: "/products/aegis-waf/", label: "Aegis WAF" },
      { href: "/products/aegis-ssh-mcp/", label: "Aegis SSH-MCP" },
      { href: "/products/aegis-api-mcp/", label: "Aegis API-MCP" },
    ],
    mcpReview: {
      eyebrow: "Fixed-price offer",
      title: "MCP Server Security Review — $2,500 fixed",
      intro:
        "One MCP server or agent API you built or deploy, up to 10 tools, remote. We test access and credentials, tool permissions, input handling, prompt-injection paths and logging; you get a findings report, a walkthrough call, and one retest of the reported findings within 30 days. Written authorization from the owner before any testing. Not a certification.",
      includes: [
        "Access and credentials: how the server authenticates callers and what each identity can reach",
        "Tool permissions: the scope each tool grants, credentials it holds, and failure behavior",
        "Input handling and prompt-injection paths into tools and retrieval sources",
        "Logging: what is recorded, what an owner can audit after the fact",
        "Findings report, walkthrough call, and one retest of the reported findings within 30 days",
      ],
      boundary:
        "If the AI tool is a third-party product your team adopted (Copilot, a ChatGPT or Claude workspace), or you need data-flow mapping, permission inventory, policy and tested rollback, that is the AI Security & Agent Guardrails Assessment.",
      cta: {
        href: "/pricing/#mcp-server-security-review",
        label: "See the MCP Server Security Review pricing",
      },
    },
    faq: [
      {
        question: "What is AI security, and how is it different from AI implementation?",
        answer:
          "AI implementation chooses and configures the models and workflow. AI security governs how that work is allowed to operate: which data can leave the environment, what an agent can reach, where a human approves, what is logged, and how a bad action is rolled back. They are separate buyer intents. NextGridIT can implement hosted, local, or hybrid AI, review the guardrails around an existing deployment, or do both in sequence.",
      },
      {
        question: "Do you sell a managed Aegis WAF or another AI security product?",
        answer:
          "No. Aegis tools are free and self-hosted, and each product page states its own release status — check that page before relying on status for a specific project. NextGridIT can be hired to plan, configure, and validate a deployment as a scoped consulting engagement. There is no managed-service SKU and no reseller relationship.",
      },
      {
        question: "How do you handle hosted models versus private and hybrid deployment?",
        answer:
          "Hosted models send prompts and data to the provider under that provider's terms. Local models keep the workload on infrastructure you control. A hybrid design can keep originals on-premises and send only an approved excerpt to a hosted model. We map the egress path and name which workloads can stay local rather than claiming a blanket no-egress design. Claude, OpenAI, and Grok are named as providers we can work with; naming them does not imply a partnership or endorsement.",
      },
      {
        question: "What does scoped control validation actually test?",
        answer:
          "On the agreed scope: how the application handles untrusted input and prompt injection, whether tool permissions and credentials are limited to the task, which retrieval sources feed the model, what is logged, where a human approval sits, and whether a rollback works. It is evidence for the controls tested, not a certification, penetration test of every system, or guarantee that AI risk has been eliminated.",
      },
      {
        question: "Where do you provide AI security consulting?",
        answer:
          "NextGridIT is based in Seneca, South Carolina, and provides remote and scoped on-site work across Greenville, Spartanburg, Anderson, Pickens, and Oconee counties. Remote work is available for mapping, policy, and evidence review, with project travel when the engagement requires it. There are no branch offices.",
      },
    ],
  },
  {
    slug: "ai-red-team-testing",
    shortLabel: "AI Red Team Testing",
    title: "AI Red Team Testing in Upstate SC",
    metaTitle: "AI Red Team Testing in Upstate SC",
    kicker: "Adversarial AI Testing",
    summary:
      "Adversarial testing of your own AI systems — LLM applications, retrieval pipelines, and agent tool boundaries — with evidence-linked, prioritized fixes.",
    description:
      "Red teaming means authorized, adversarial testing: someone plays the attacker against your own system, on agreed terms, to find the weaknesses a real attacker would use. For AI, that means probing what a normal review cannot prove — how an application handles a crafted prompt, whether a retrieval pipeline returns documents it should not, what an agent does when a tool call is manipulated, and how far a model can reach once it holds a credential. NextGridIT scopes the work to your own deployment, agrees rules of engagement in writing, and tests only what you have authorized and scheduled. Findings are evidence-linked and ranked by business impact, so the first fixes are the ones that matter. Testing applies to hosted frontier, local, and hybrid AI systems — the same deployment parity NextGridIT applies across its AI work. Provider names describe integrations NextGridIT can implement; they do not imply a partnership, reseller relationship, or a blanket guarantee that hosted work stays free of external data transfer.",
    audience:
      "Best fit for organizations that already run an AI feature, retrieval pipeline, or agent and need proof of how it behaves under pressure: medical practices putting assistants near patient records, manufacturers and defense suppliers with controlled information in the workflow, municipalities answering to a council or auditor, and any regulated or high-consequence environment where a wrong answer or a leaked record carries real cost. The target is always your deployment — never a provider's own systems.",
    outcomes: [
      "Evidence-linked findings showing which AI weaknesses are real in your deployment, not which ones are theoretical",
      "A prioritized remediation list ranked by business impact, with the first fixes named",
      "Findings mapped to OWASP LLM Top 10 and NIST AI RMF, with MARS-E controls added for medical clients",
    ],
    deliverables: [
      "Scope and rules of engagement: systems in scope, test windows, abort conditions, named contacts, and what is explicitly out of bounds",
      "Adversarial test record: the scenario run, the input used, the response observed, and why it matters in business terms",
      "Prioritized remediation plan covering prompt and input handling, retrieval and document pipelines, agent tool and MCP boundaries, logging, and approval points",
      "Framework mapping for each finding — OWASP LLM Top 10 and NIST AI RMF, plus MARS-E where the client is medical; mapping only, with no certification, endorsement, or partnership implied",
    ],
    process: [
      { title: "Scoping and rules of engagement", description: "We agree what is tested — LLM applications, retrieval and document pipelines, agentic workflows, and their tool/MCP boundaries — along with the test window, abort conditions, and who is reachable while the work runs. Nothing outside that scope is touched.", duration: "3-5 days" },
      { title: "Adversarial testing", description: "On the agreed scope, we attempt the abuse a real attacker would try: crafted input and prompt injection, poisoned retrieval, manipulated tool calls, credential and permission reach, and data-exfiltration paths. Every attempt is recorded with the input, the response, and the evidence.", duration: "1-2 weeks" },
      { title: "Analysis and reporting", description: "Findings are ranked by business impact and written for two readers — the owner or practice manager who needs the decision, and the engineer who needs the reproduction. Each item is mapped to the framework it sits under.", duration: "3-5 days" },
      { title: "Remediation and optional re-test", description: "You receive a prioritized plan your team or IT provider can execute. A re-test is optional and separately scoped: when you ship a fix or a new AI feature, the scope and rules of engagement can be agreed in advance so the re-check is quick.", duration: "As scoped" },
    ],
    pricing:
      "Project-based and scoped per engagement — the scope, deliverables, and rate are agreed in writing before testing begins. An optional re-test or activation engagement is quoted on its own and is never a retainer requirement. The scoping call is free.",
    delivery:
      "Remote-first for scenario design, testing, and evidence review. A staging or isolated copy of the deployment is preferred; if the work has to run against production, it happens inside the agreed window with rate limits and abort conditions set in advance. Scoped on-site work from Seneca across Greenville, Spartanburg, Anderson, Pickens, and Oconee counties when the engagement requires it.",
    buyerPersonas: [
      "Organizations running an LLM application or agent that handles regulated or high-consequence data",
      "Teams that need evidence of how their AI behaves under an attempted attack, not another policy document",
      "Security and compliance owners who need findings mapped to a framework their auditor or customer recognizes",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["medical-offices", "manufacturing-defense", "municipalities", "small-business"],
    relatedLocations: ["greenville-sc", "clemson-sc", "anderson-sc", "seneca-sc"],
    technologies: [
      "LLM applications",
      "RAG and document pipelines",
      "Agentic workflows",
      "Tool and MCP boundaries",
      "OWASP LLM Top 10",
      "NIST AI RMF",
      "MARS-E",
    ],
    relatedServices: [
      "ai-security",
      "private-ai",
      "security-audits-pentesting",
      "cybersecurity-services",
    ],
    relatedPages: [{ href: "/process/", label: "How we work" }],
    faq: [
      {
        question: "Do you need access to our AI provider accounts?",
        answer:
          "Only what the agreed scope requires. Testing targets your application and the boundaries around it: the prompts it receives, the documents it retrieves, the tools it can call, and the accounts it can reach. Where the scope includes provider configuration, we review settings and key handling with access you grant. NextGridIT does not test a provider's own systems and does not act as an authorized tester for any AI provider.",
      },
      {
        question: "Is this safe for a production system?",
        answer:
          "The preferred path is a staging or isolated copy of the deployment. If the work has to run against production, it happens in an agreed window with rate limits, abort conditions, and a named contact, and destructive actions stay out of scope. Any test that could change data is agreed before it runs, not improvised during the engagement.",
      },
      {
        question: "How is this different from your cybersecurity assessment?",
        answer:
          "The assessment reviews how AI is used, where data goes, and which controls exist, then prioritizes the gaps. AI red team testing is the adversarial counterpart: we actively try to make the application fail — through crafted input, poisoned retrieval, or manipulated tool calls — and bring back evidence of what happened. Many organizations start with the assessment and test the highest-risk surface afterward.",
      },
      {
        question: "What do the findings map to?",
        answer:
          "OWASP LLM Top 10 and NIST AI RMF by default, with MARS-E controls added for medical and Medicaid environments. Mapping shows where a finding sits in a framework your auditor or customer already recognizes. It is not a certification, attestation, or endorsement of your program.",
      },
      {
        question: "Do we have to keep you on retainer for a re-test?",
        answer:
          "No. The re-test or activation engagement is optional and separately scoped. If you expect to ship AI changes regularly, the scope and rules of engagement can be agreed in advance so a re-check is quick — but there is no retainer requirement and no ongoing commitment.",
      },
    ],
  },
  {
    slug: "staff-security-briefing",
    shortLabel: "Staff Security Briefing",
    title: "Staff Security Briefing in Upstate SC",
    metaTitle: "Staff Security Briefing in Upstate SC",
    kicker: "Security Awareness",
    summary:
      "A 60-90 minute scenario-based session for up to 30 staff on the phishing, credential, and incident-response basics — on-site in Upstate SC or remote.",
    description:
      "Most security spending protects the infrastructure. The attacks that actually reach a small organization usually arrive through a person: an email written for the one employee who can approve a payment, a text message posing as the owner, a login page that looks like the real one. A firewall cannot help with any of that — and neither can a policy nobody has read. The Staff Security Briefing is a single, staff-facing session built for the people who receive those messages, not the people who configure the firewall. It runs 60 to 90 minutes, on-site or remote, and it is scenario-based: real message shapes, real failure moments, and the specific decisions staff are asked to make in each one. There is no vendor pitch, no product to buy afterward, and no exam — the goal is that the next suspicious email gets slowed down and reported instead of clicked. The session covers the handful of things that cause the real damage in small organizations: phishing that targets the person rather than the technology, how credentials are stolen and reused, why multi-factor authentication is the single most effective control a small organization can turn on, and what to do in the first ten minutes after someone suspects an incident — who to call, what to disconnect, and what not to touch. The Briefing is a fixed, one-time engagement, not a subscription or a training platform, and it is not a certification: staff leave with practical habits, a takeaway one-pager, and an attendance record the organization keeps with its own documentation.",
    audience:
      "Best fit for practices, manufacturers, municipalities, and multi-site operators across Upstate SC whose staff have never had anyone explain this to them in plain language: medical and dental offices where a receptionist holds real system access, small manufacturers whose office staff handle supplier and payment email, and any organization where a single click is the realistic attack surface. Also useful ahead of an audit or after a close call, when leadership wants staff briefed once, properly, without committing to a training platform.",
    outcomes: [
      "Staff who can recognize the message shapes that actually reach small organizations, and who know the reporting path when one arrives",
      "A shared, plain-language understanding of credential theft, multi-factor authentication, and why both matter on the systems this organization actually uses",
      "A first-ten-minutes habit for suspected incidents — who to call, what to disconnect, what not to touch — instead of improvising under pressure",
    ],
    deliverables: [
      "One 60-90 minute scenario-based session for up to 30 staff, on-site in the five-county area or remote",
      "A takeaway one-pager staff keep after the session: the message shapes to watch for and the reporting path",
      "An attendance record the organization keeps with its own documentation — for its own files, not as a certification or compliance attestation",
    ],
    process: [
      { title: "Scoping call", description: "A short call to learn the systems staff actually use, what has already gone wrong or nearly gone wrong, and any real scenarios the session should address. The session is built around your environment, not a generic deck.", duration: "30 minutes" },
      { title: "The session", description: "60-90 minutes, scenario-based and staff-facing: phishing aimed at the person, credential theft and reuse, multi-factor authentication, and the first ten minutes of a suspected incident. No vendor pitch, no exam.", duration: "60-90 minutes" },
      { title: "Takeaway and record", description: "The one-pager staff keep, and the attendance record the organization keeps with its own documentation.", duration: "Same day" },
    ],
    pricing:
      "$750 per session, fixed. One 60-90 minute session for up to 30 staff, on-site in Greenville, Spartanburg, Anderson, Pickens, and Oconee counties or remote, including the scoping call, preparation, the takeaway one-pager, and the attendance record. Larger groups and follow-up sessions are quoted separately. The scoping call is free.",
    delivery:
      "On-site across Greenville, Spartanburg, Anderson, Pickens, and Oconee counties — travel is included — or remote for teams that work that way. One session, scheduled around the staff's day; early morning, lunch, and after-hours windows are all workable.",
    buyerPersonas: [
      "Practice managers and office managers whose staff hold real system access but have never had a security conversation",
      "Owners and operators who want staff briefed once, properly, without buying a training platform",
      "Organizations responding to an audit finding or a near-miss that made the gap obvious",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["medical-offices", "small-business", "manufacturing-defense", "municipalities"],
    relatedLocations: ["seneca-sc", "clemson-sc", "anderson-sc", "greenville-sc"],
    technologies: ["Email security", "Multi-factor authentication", "Incident response"],
    relatedServices: [
      "cybersecurity-services",
      "hipaa-security-assessment",
      "ransomware-response-recovery",
      "vciso-security-leadership",
    ],
    relatedPages: [{ href: "/process/", label: "How we work" }],
    faq: [
      {
        question: "Is this a certification or compliance training?",
        answer:
          "No. The attendance record documents who attended, for the organization's own files — it is not a certification, not an audit outcome, and not a compliance attestation. If a standard or auditor requires formal awareness training with testing and tracking, that is a different product and this page will say so rather than imply otherwise.",
      },
      {
        question: "Is this a pitch for other services?",
        answer:
          "No. The session is staff-facing and scenario-based with no vendor pitch — no products to buy during or after it. If the session surfaces something that needs technical work, that conversation happens separately with whoever manages the environment.",
      },
      {
        question: "How many staff can one session cover?",
        answer:
          "Up to 30 staff per session so there is room for questions and real scenarios. Larger groups split across sessions, quoted separately.",
      },
      {
        question: "Can the session cover a specific incident or requirement?",
        answer:
          "Yes — that is what the scoping call is for. If the organization has had a near-miss, a specific system staff misuse, or an audit expectation to address, the scenarios are built around that instead of a generic outline.",
      },
    ],
  },
  {
    // Coding and automation offer — Content brief 2026-12-29
    // (fleet-ops/handoffs/coding-offer-brief-2026-12-29.md), prices from
    // finance decisions items 11-12 only. Proof limits bind: public Aegis
    // repos, this site, the two Founder-Interview jobs as professional
    // experience; no client names, no unconfirmed results. No freelance
    // floors or first-jobs exception on the page ([VERIFY 1] default).
    slug: "coding-automation",
    shortLabel: "Coding & Automation",
    title: "Coding and automation projects.",
    metaTitle: "Coding and Automation Projects",
    metaDescription:
      "Fixed-price coding and automation: $750 for one automation or integration, $2,500 for a small tool or agent pipeline. AI agents write the code; Ben reviews it.",
    kicker: "Services",
    summary:
      "Fixed-price coding and automation: $750 for one automation or integration, $2,500 for a small tool or agent pipeline. AI agents write the code; Ben reviews it.",
    description:
      "If you have one task that should stop being manual — a sync between two systems, a report someone copies by hand every Monday, a dashboard for the numbers you actually run on — that is a small build, and it has a fixed price. NextGridIT builds small automations, scripts, integrations, and internal tools for offices that do not need a development team on staff.",
    audience:
      "Small offices and solo operators with a named, bounded task. If you can describe the job in a paragraph and say what \"done\" looks like, it is probably a Starter. If it needs its own interface, several moving parts, or more than one integration, it is probably a Custom Build. If it needs a development team, a compliance program, or someone to own a system for years, it is not this offer — and we will say so.",
    outcomes: [
      "One automation, script, integration, or small internal tool, built to written acceptance tests",
      "AI agents write the code; Ben Sparks reviews, tests, and signs off every change",
      "The acceptance tests and a short runbook at handover",
    ],
    deliverables: [
      "Automation Starter — one automation, script, or single integration, $750 fixed",
      "Custom Build — a small internal tool, dashboard, or multi-step agent pipeline, $2,500 fixed",
      "Acceptance tests agreed in writing before the build starts",
      "Changes quoted at $125/hour in 30-minute increments, agreed in writing before they start",
    ],
    process: [
      { title: "You describe the task", description: "The project brief form asks what it is, what it touches, and what \"done\" looks like." },
      { title: "We agree the acceptance tests", description: "A short written list: the exact checks the finished work has to pass. This is the whole scope." },
      { title: "AI agents write the code", description: "Ben directs the build and reviews every change; nothing reaches you unreviewed." },
      { title: "Acceptance testing", description: "The tests from step 2 run against the real thing. Bugs found here are fixed at no charge — they are the work." },
      { title: "Handover", description: "You get the working automation, the tests, and a short runbook. The final 50% is due at delivery, net 15." },
    ],
    pricing:
      "Two fixed prices: $750 for the Automation Starter — one automation, script, or single integration with acceptance tests agreed before the build. $2,500 for a Custom Build — a small internal tool, dashboard, or multi-step agent pipeline, up to three integrations, up to four weeks. 50% to schedule, 50% at delivery, net 15. On freelance platforms the same shape applies: the first milestone is funded before the build starts.",
    pricingEntry: { label: "Coding and Automation", href: "/pricing/#coding-automation" },
    primaryCta: {
      label: "Tell us about the task",
      href: "/contact/#brief",
    },
    delivery:
      "Remote delivery: small builds, scripts, and integrations are specified, built, and handed over remotely. Scoped on-site work from Seneca across Greenville, Spartanburg, Anderson, Pickens, and Oconee counties when hardware or a walkthrough needs it.",
    buyerPersonas: [
      "Small-office owners and office managers with one repetitive task that should stop being manual",
      "Solo operators who want a small tool built once, with a price before committing",
      "Buyers arriving from freelance platforms who want to see who they are hiring",
    ],
    relatedCaseStudies: [],
    relatedIndustries: ["small-business"],
    relatedLocations: ["seneca-sc", "greenville-sc"],
    technologies: ["REST APIs", "Scheduled scripts", "Data syncs", "Dashboards", "Agent workflows"],
    relatedServices: ["private-ai", "ai-security", "infrastructure-hardening"],
    relatedPages: [
      { href: "/contact/#brief", label: "Tell us about the task" },
    ],
    // [VERIFY 2]: the FAQ handover answer carries the Delivery lane's coding
    // project kit terms verbatim when the kit lands (due Dec 31); the drafted
    // wording below is the kit-independent part only.
    codingOffer: {
      subheadline:
        "AI agents write the code. Ben Sparks reviews, tests, and signs off every line before you see it. Two fixed prices, agreed scope, no open-ended clock.",
      sizes: [
        {
          name: "Automation Starter",
          price: "$750 fixed",
          copy: "One automation, script, or single integration: a data sync, a scheduled report, a scrape-to-email, one API hookup, or one agent workflow. Before the build starts we agree the acceptance tests in writing — the exact checks the finished work has to pass. The build is done when those tests pass.",
        },
        {
          name: "Custom Build",
          price: "$2,500 fixed",
          copy: "A small internal tool, dashboard, or multi-step agent pipeline, up to three integrations, delivered within up to four weeks. Same discipline, bigger shape: acceptance tests agreed in writing before the build, and the deliverable is what passes them.",
        },
      ],
      // Both blocks are the pricing note's exact wording — render verbatim.
      deposit:
        "50% to schedule, 50% at delivery, net 15. On freelance platforms the same shape applies: the first milestone is funded before the build starts.",
      changeRule:
        "Scope is the agreed acceptance tests. Anything not in the tests is a change, quoted at $125/hour in 30-minute increments and agreed in writing before it starts. Bugs found during acceptance testing are never a change — they are the work. New ideas after the build starts go to a phase-two quote.",
      proofTitle: "What you can check before you hire us",
      proofItems: [
        "The Aegis repositories. NextGridIT's open-source security tools are public on GitHub (github.com/nextgridit-team) — read the code, the docs, and the release notes yourself.",
        "This site. nextgridit.com is built and run by NextGridIT.",
        "Ben's professional experience includes a full MSP transition for an electrical company — systems migrated, contractor access revoked — and deploying provider-backed AI for clients.",
      ],
      proofClosing:
        "We do not post client names or outcome numbers on this page. What you can verify is the work itself: public repositories, a working site, and a scope you approve in writing before any build starts.",
    },
    faq: [
      {
        question: "Who actually writes the code?",
        answer:
          "AI agents write the code, under Ben's review. Ben Sparks directs the build, reviews and tests every change, and signs off before anything is delivered. You are not buying unsupervised model output, and you are not paying a developer's hourly rate for typing.",
      },
      {
        question: "What does it cost?",
        answer:
          "$750 fixed for the Automation Starter — one automation, script, or single integration with acceptance tests agreed before the build. $2,500 fixed for a Custom Build — a small internal tool, dashboard, or multi-step agent pipeline, up to three integrations, up to four weeks. 50% to schedule, 50% at delivery, net 15.",
      },
      {
        question: "What happens if I need changes mid-build?",
        answer:
          "Scope is the agreed acceptance tests. Anything not in the tests is a change, quoted at $125/hour in 30-minute increments and agreed in writing before it starts. Bugs found during acceptance testing are never a change — they are the work. New ideas after the build starts go to a phase-two quote.",
      },
      {
        question: "What do you hand over?",
        answer:
          "The working automation, the acceptance tests, and a runbook. The handover pack covers how to install and run it — written for the person who will operate it and proven by an install-from-doc acceptance test — how to check it is working, common problems and fixes, dependencies and licenses, the signed acceptance test record, and the credentials used during the project, returned or revoked at handover. Code ownership is set out in the written scope you sign before work starts.",
      },
      {
        question: "How do we start?",
        answer:
          "The project brief form: /contact/#brief. Describe the task; we reply with the acceptance tests and the fixed price before anything is scheduled.",
      },
    ],
  },
];

export type Industry = {
  slug: string;
  title: string;
  metaTitle?: string;
  // Optional SERP-length description; the card lead and page intro keep using `summary`.
  metaDescription?: string;
  summary: string;
  description: string;
  needs: string[];
  relatedServices: string[];
};

export const industries: Industry[] = [
  {
    slug: "medical-offices",
    title: "Medical Offices and Healthcare Practices",
    metaDescription:
      "Practical HIPAA security assessments, Microsoft 365 cleanup, and confidentiality-aware support for independent medical practices — not a certification.",
    metaTitle: "HIPAA for Medical Offices in Upstate SC",
    summary:
      "HIPAA security assessments, Microsoft 365 cleanup, and compliance-aware support for independent medical practices.",
    description:
      "Medical offices often need cleaner Microsoft 365 administration, better access controls, more dependable backups, and better operational documentation — without adding enterprise overhead. NextGridIT supports the technical side of these environments with practical, confidentiality-aware execution grounded in real healthcare compliance experience, including daily Medicaid operations under MARS-E and NIST 800-53. This is a security assessment and readiness engagement; it is not a certification and does not make a practice HIPAA-certified. Legal advice and the covered entity's final compliance decisions remain with the practice and its counsel. The engagement is an assessment and readiness project: a risk analysis, a documentation review, a look at how identity and email are administered, and a prioritized remediation plan your practice can work through at its own pace. Recommendations are written for the person who runs the office as well as for whoever administers the systems, and the deliverable is documentation you keep. It is deliberately narrower than a full HIPAA program: legal advice, policy authorship, and the covered entity's final compliance decisions stay with the practice and its counsel. For practices that want the deeper technical testing described on the HIPAA security assessment service page, that work is scoped separately.",
    needs: [
      "HIPAA security assessments that find real risks, not just check boxes",
      "Safer identity and email administration",
      "Documentation and operational cleanup for audit readiness",
    ],
    relatedServices: [
      "hipaa-security-assessment",
      "microsoft-365",
      "infrastructure-hardening",
      "vulnerability-assessment",
    ],
  },
  {
    slug: "manufacturing-defense",
    title: "Manufacturers and Defense Suppliers",
    metaDescription:
      "NIST 800-171 readiness, DFARS flow-down obligations, and dependable infrastructure for Upstate SC manufacturers and defense suppliers.",
    summary:
      "NIST 800-171 readiness, DFARS flow-down obligations, and dependable infrastructure for Upstate SC manufacturers.",
    description:
      "Oconee County runs on manufacturing — machine shops, fabricators, and tier-2 suppliers feeding BMW Spartanburg, Michelin, and the region's defense primes. When those customers flow DFARS clauses down, small shops are suddenly accountable for NIST SP 800-171 controls and SPRS scores designed for much larger organizations. NextGridIT works with manufacturers on the security side — gap assessments, remediation planning, and the SPRS score preparation your customers ask for — plus the dependable networks and infrastructure a production floor depends on, without enterprise pricing or a bloated toolchain. This is assessment and documentation support, not a certification. Engagements start with the gap assessment and a written plan: which controls already exist, which are documented, what the SPRS submission will claim, and which fixes come first for the production floor. Remediation and documentation are scoped project work with a defined finish, remote-first for policy and evidence, and scheduled on-site for the network and infrastructure pieces a shop floor needs. The output is a set of records your customer's audit can read, not a certificate — NIST-informed work here is assessment and readiness, never a certification claim.",
    needs: [
      "NIST 800-171 gap assessments and SPRS score preparation without enterprise overhead",
      "Networks and Wi-Fi that hold up across shop floors, offices, and outbuildings",
      "Security hardening that protects production systems without slowing them down",
    ],
    relatedServices: [
      "nist-800-171-readiness",
      "vulnerability-assessment",
      "infrastructure-hardening",
      "network-wifi",
    ],
  },
  {
    slug: "small-business",
    title: "Small and Mid-Sized Businesses",
    summary:
      "MSP transitions, vendor independence, IT cleanup, and security hardening for businesses that need a technical partner who shows up.",
    description:
      "Small businesses often outgrow reactive vendor support before they're ready for a full internal IT department. NextGridIT helps bridge that gap with MSP transitions, vendor lockout recovery, infrastructure cleanup, and security hardening that improves reliability without overcomplicating the environment. You don't need enterprise solutions — you need someone who understands your situation and actually fixes things. Most engagements start with a scoping conversation and a written plan: what is failing, what the business actually depends on, and which fixes come first. From there the work is scoped as a project with a defined finish — an MSP transition, a lockout recovery, an infrastructure cleanup, a security assessment, or a hardening pass — rather than an open-ended retainer. Remote work covers assessment, administration, and documentation; on-site days are scheduled when hardware, cabling, or a walkthrough needs them. The deliverable is a documented environment you or a future provider can operate from, and the decision about what happens next stays with you.",
    needs: [
      "A clean break from an MSP that isn't delivering",
      "Security hardening and vulnerability assessments that make sense for your size",
      "Project guidance for growth and cleanup without overselling",
    ],
    relatedServices: [
      "msp-transition",
      "vendor-lockout-recovery",
      "infrastructure-hardening",
      "microsoft-365",
    ],
  },
  {
    slug: "municipalities",
    title: "Municipal and Public-Sector Organizations",
    metaDescription:
      "Vendor lockout recovery, public Wi-Fi, camera systems, and NIST-informed security assessments for Upstate SC local government operations.",
    summary:
      "Vendor lockout recovery, public Wi-Fi, camera systems, and NIST-informed security for local government operations.",
    description:
      "Municipal teams often need public-facing connectivity, more reliable infrastructure, stronger operational documentation, and practical security improvements across constrained budgets. NextGridIT has direct experience helping municipalities recover from vendor abandonment and build infrastructure that the organization actually controls. NIST-informed security improvements fit government compliance requirements without enterprise pricing. The work usually begins with an inventory: what the town actually owns, which accounts control it, what is still with a former provider, and where documentation is missing. From there, improvements are scoped as project work — public and staff network separation, camera and Wi-Fi deployments, identity cleanup, backups, and NIST-informed security improvements that fit a government budget cycle. Council-facing documentation is part of the deliverable, because a municipal project has to be explainable to people who are not administrators. Engagements are remote-first for assessment and planning, with scoped on-site work when the site needs it, and the town keeps the records when the project closes.",
    needs: [
      "Recovery from vendor lockout and abandoned IT providers",
      "Public Wi-Fi and segmented network design",
      "NIST-informed security improvements within budget constraints",
    ],
    relatedServices: [
      "vendor-lockout-recovery",
      "network-wifi",
      "camera-systems",
      "vulnerability-assessment",
    ],
  },
  {
    slug: "campgrounds",
    title: "Campgrounds and Guest Connectivity",
    summary:
      "Wi-Fi coverage, guest access separation, and infrastructure design for properties that need reliable connectivity for visitors.",
    description:
      "Campgrounds and similar guest environments need practical network coverage, guest access separation, equipment planning, and support for multi-building or outdoor connectivity. In areas where ISPs drop off a modem and call it done, NextGridIT focuses on realistic deployment planning that actually works across the property — not just at the front desk. A campground network is several different jobs in one property: a booking office that has to stay usable, guest Wi-Fi that has to be separated from business systems, cameras and access points spread across buildings and open ground, and equipment that has to cope with distance and weather. Engagements start with a walk of the property and a written scope — what covers where, what the guest network may reach, what is recorded and for how long — before anything is purchased. Design, configuration, and documentation are done remotely, with scoped on-site days when the property needs hands on hardware, and you keep the diagrams, credentials, and operating notes at the end. When a property grows in phases, the plan is written so a later phase can be added without redoing the first, and so staff can tell at a glance which network they are joining and what it is allowed to reach.",
    needs: [
      "Reliable guest Wi-Fi coverage across the entire property",
      "Staff and guest network separation",
      "Outdoor and multi-building connectivity planning that goes beyond ISP defaults",
    ],
    relatedServices: ["network-wifi", "camera-systems", "infrastructure-hardening"],
  },
  {
    slug: "multi-site-properties",
    title: "Multi-Site and Multi-Building Properties",
    summary:
      "Consistent infrastructure, centralized visibility, and scalable network and camera systems across distributed locations.",
    description:
      "Multi-site properties and distributed organizations need consistent connectivity, clear ownership, good documentation, and systems that can be supported without confusion. NextGridIT helps create cleaner infrastructure and operating baselines across those environments — whether it's three buildings on one property or offices across the region. Distributed properties tend to fail in the same few places: each site was built by a different vendor, nobody can say which account owns which service, the diagrams are out of date, and a change at one location is made twice because the two sites do not share a baseline. NextGridIT works through the estate as a set of documented standards — naming, addressing, wireless, identity, backup, and who to call — then applies them site by site as scoped project work. The work is remote-first for review and documentation, with scheduled on-site days where hardware or cabling needs hands, and every site ends with its own record so the next change does not start from scratch. Where a central team exists, the standards are written to be handed to them; where each site runs itself, the record is written for the person on that site. Either way, the estate stops depending on one vendor's private notes, and a new provider can be brought in without a discovery project.",
    needs: [
      "Standardized infrastructure across locations",
      "Centralized visibility and supportability",
      "Camera and network design that scale across buildings",
    ],
    relatedServices: ["network-wifi", "microsoft-365", "camera-systems"],
  },
];

export type LocationPage = {
  slug: string;
  city: string;
  title: string;
  summary: string;
  metaDescription?: string;
  description: string;
  county: string;
  coordinates: [number, number];
  nearbyCities: string[];
  focus: string[];
  relatedServices: string[];
  faq: { question: string; answer: string }[];
};

export const locations: LocationPage[] = [
  {
    slug: "seneca-sc",
    city: "Seneca",
    title: "IT Support, Security, and Network Services in Seneca, SC",
    summary:
      "Local IT, MSP transition, vendor lockout recovery, security assessments, and network support for organizations in and around Seneca, South Carolina.",
    description:
      "NextGridIT is based in Seneca and provides on-site IT, security, and network services to businesses and organizations across Oconee County. The work covers MSP transitions, vendor lockout recovery, network and Wi-Fi deployment, camera systems, and security assessments. Because the practice is based here, scoping, on-site work, and follow-up are handled by the same person who does the work. Because the practice is based in Seneca, scoping and site visits are handled directly rather than through a dispatch queue, and the same person who scopes the work does the work. Engagements are scoped projects with a written plan and a defined finish: an assessment, a transition, a deployment, or a cleanup, with documentation handed over at the end. Remote work covers most administration and review; on-site days cover the parts that need hands on hardware. If your organization sits just outside Oconee County, nearby communities are served the same way, with travel agreed during scoping.",
    county: "Oconee County",
    coordinates: [-82.96, 34.68194],
    nearbyCities: ["Clemson", "Anderson", "Greenville"],
    focus: [
      "Vendor lockout recovery for municipalities and businesses",
      "MSP transitions and IT independence",
      "Network infrastructure and Wi-Fi deployment",
    ],
    relatedServices: [
      "vendor-lockout-recovery",
      "msp-transition",
      "network-wifi",
      "camera-systems",
    ],
    faq: [
      {
        question: "What IT services does NextGridIT offer in Seneca, SC?",
        answer:
          "NextGridIT is based in Seneca and provides MSP transition, vendor lockout recovery, network infrastructure, camera systems, HIPAA security assessments, vulnerability assessments, and Microsoft 365 support for businesses across Oconee County.",
      },
      {
        question: "Can NextGridIT help my business transition away from an MSP in Seneca?",
        answer:
          "Yes. MSP transition is one of our core services. We help Seneca-area businesses assess their current MSP relationship, plan the transition, ensure all credentials and access are transferred, and set up independent IT management.",
      },
      {
        question: "Do you provide on-site IT support in Seneca?",
        answer:
          "Yes. Since NextGridIT is based in Seneca, on-site support is available for local businesses. We also provide remote support for ongoing projects.",
      },
      {
        question: "What industries do you serve in Oconee County?",
        answer:
          "We work with small businesses, municipalities, healthcare practices, construction companies, and multi-site properties throughout Oconee County and the Seneca area.",
      },
    ],
  },
  {
    slug: "clemson-sc",
    city: "Clemson",
    title: "HIPAA Assessments, Microsoft 365, and IT Security in Clemson, SC",
    summary:
      "Local small business IT support in Clemson, South Carolina: Microsoft 365 administration, HIPAA security assessments, and compliance-aware IT guidance.",
    description:
      "Clemson's mix of university-affiliated organizations, healthcare practices, and growing small businesses creates specific IT needs — especially around Microsoft 365 administration and HIPAA compliance for practices that aren't served by the hospital system. NextGridIT helps Clemson organizations improve Microsoft 365 administration, navigate HIPAA security requirements, and build a stronger security posture with practical, project-led support. Engagements around Clemson are usually scoped around a specific trigger: a practice preparing for a security review, an organization inheriting Microsoft 365 administration from a former provider, or a growing business whose network was built one addition at a time. Work starts with a written scope and an assessment of what exists, then proceeds as project work with a defined finish — identity and email cleanup, documentation, network changes, or a security assessment — with the output written so a non-administrator can follow it. Remote work covers administration and review; on-site days are scheduled when the site needs them.",
    county: "Pickens and Anderson Counties",
    coordinates: [-82.814777, 34.68493],
    nearbyCities: ["Seneca", "Anderson", "Greenville"],
    focus: [
      "HIPAA security assessments for independent medical practices",
      "Microsoft 365 tenant cleanup and identity hardening",
      "Compliance-aware IT support",
    ],
    relatedServices: [
      "hipaa-security-assessment",
      "microsoft-365",
      "infrastructure-hardening",
      "vulnerability-assessment",
    ],
    faq: [
      {
        question: "Do you provide HIPAA security assessments in Clemson, SC?",
        answer:
          "Yes. We perform HIPAA security assessments for independent medical practices and healthcare organizations in the Clemson area that need compliance documentation, risk assessments, and remediation planning outside of the hospital system.",
      },
      {
        question: "Can you help with Microsoft 365 administration for Clemson businesses?",
        answer:
          "Yes. We help Clemson-area organizations clean up Microsoft 365 tenants, implement proper identity management with Entra ID, set up conditional access, and improve overall M365 security and administration.",
      },
      {
        question: "What makes NextGridIT different from the university IT department?",
        answer:
          "NextGridIT serves the broader Clemson community, not the university itself. We help local businesses, medical practices, and organizations that don't have access to university IT resources. Our focus is on small and mid-sized organizations that need project-based IT and security support.",
      },
      {
        question: "Do you serve healthcare practices not affiliated with the hospital system in Clemson?",
        answer:
          "Yes. Many independent practices in the Clemson area are not served by hospital IT departments. We provide HIPAA security assessments, compliance documentation, and IT support specifically for those independent practices.",
      },
    ],
  },
  {
    slug: "anderson-sc",
    city: "Anderson",
    title: "Network Infrastructure, Security, and IT Support in Anderson, SC",
    summary:
      "Cyber insurance readiness, security assessments, and network work for Anderson, SC businesses — fixed prices, no retainer, remote-first with on-site days.",
    description:
      "Anderson's growing business community needs reliable network infrastructure and practical security improvements — not enterprise-priced solutions that don't fit. NextGridIT supports Anderson-area organizations with network upgrades, vulnerability assessments, security hardening, and documentation-driven cleanup projects. With many businesses operating across Anderson County's mix of urban and rural areas, network reliability and ISP coverage gaps are common problems that need hands-on solutions. Anderson-area engagements are scoped the same way as everywhere else: a written plan first, then project work with a defined finish, documentation handed over at the end, and remote-first delivery with on-site days where hardware or a walkthrough needs them. If you found this page by asking what cyber insurance costs or how to answer a carrier's questionnaire, that question is a good place to start, because it usually means a renewal date and a form nobody in the building can answer with proof. The Cyber Insurance Readiness Review is NextGridIT's lead offer for Anderson businesses with a policy: $1,500 fixed to walk your carrier's application or renewal questionnaire line by line, verify each control answer against real evidence — multi-factor authentication on email and remote access, endpoint detection coverage, backups that have actually been restored, a written incident response plan, staff training — and deliver an underwriter-ready evidence pack, a prioritized fix list, and a one-hour walkthrough. What the review does not do is promise coverage, approval, or any premium outcome; those decisions belong to the carrier. The fixed prices run the same way across the rest of the work: a Microsoft 365 Security Review at $1,250 (read-only, up to 50 users), an External Vulnerability Assessment at $2,500 (one primary domain, up to 32 public IPs), a HIPAA Security Risk Assessment at $3,000 for one location with up to 15 workstations ($750 per additional location) and the assessment refresh at $1,750 when a risk analysis from the last 24 months exists, and ad hoc work at $125/hour with a one-hour remote minimum. Up to the full assessment fee is credited toward a follow-on project booked within 60 days, capped at half the project fee, travel is included across Anderson County, and there is no retainer to buy. The common starting points are a network that has grown by addition rather than design, a Microsoft 365 tenant nobody has reviewed, a security assessment needed for a customer or insurer, and a provider relationship that needs a clean exit. Each of those is scoped on its own terms rather than sold as a package. Work covers downtown Anderson, the corridors out toward the county line, and the rural stretches between; Clemson is a short drive up SC-76 when an engagement on that side of the county needs hands on hardware.",
    county: "Anderson County",
    coordinates: [-82.64167, 34.50333],
    nearbyCities: ["Clemson", "Greenville", "Seneca"],
    focus: [
      "Network upgrades and ISP coverage gap solutions",
      "Vulnerability assessments and security hardening",
      "MSP transitions for growing businesses",
    ],
    relatedServices: [
      "cyber-insurance-readiness",
      "network-wifi",
      "vulnerability-assessment",
      "infrastructure-hardening",
      "microsoft-365",
      "msp-transition",
    ],
    faq: [
      {
        question: "What IT services are available in Anderson, SC?",
        answer:
          "NextGridIT provides network infrastructure upgrades, vulnerability assessments, security hardening, MSP transitions, and IT support for businesses throughout Anderson County. We focus on practical improvements rather than enterprise-priced solutions.",
      },
      {
        question: "Can you help with ISP coverage gaps in Anderson County?",
        answer:
          "Yes. Many Anderson County businesses operate in areas where ISP coverage drops off after the modem is installed. We help design network solutions that work around ISP limitations, including proper Wi-Fi deployment, network segmentation, and connectivity planning.",
      },
      {
        question: "Do you offer vulnerability assessments for Anderson businesses?",
        answer:
          "Yes. We run scoped vulnerability assessments using professional scanning tools, deliver a prioritized remediation plan, and can help execute the fixes. This is especially valuable for businesses that don't have dedicated security staff.",
      },
      {
        question: "How much does IT consulting cost in Anderson?",
        answer:
          "The prices are published, not quoted blind: a Cyber Insurance Readiness Review is $1,500 fixed, a Microsoft 365 Security Review $1,250, an External Vulnerability Assessment $2,500, a HIPAA Security Risk Assessment $3,000 for one location (up to 15 workstations, $750 per additional location), and ad hoc work $125/hour with a one-hour remote minimum. Every package is a fixed fee with a written scope. The scoping call is free.",
      },
      {
        question: "What does cyber insurance readiness cost in Anderson?",
        answer:
          "The Cyber Insurance Readiness Review is $1,500 fixed: your carrier's application or renewal questionnaire walked line by line, each control answer verified against real evidence, an underwriter-ready evidence pack, a prioritized fix list, and a one-hour walkthrough. Fixes are quoted before work starts — from $2,000 for a scoped hardening project or $125/hour ad hoc — and an annual renewal re-check is $750. No promise of coverage or premium outcome; the deliverable is answers that are true and provable.",
      },
    ],
  },
  {
    slug: "easley-sc",
    city: "Easley",
    title: "IT Infrastructure, Camera Systems, and Support in Easley, SC",
    summary:
      "Infrastructure planning, camera deployments, Microsoft 365 support, and IT services for businesses in Easley, South Carolina.",
    description:
      "Easley-area businesses often need camera systems, network infrastructure, and practical IT support that scales with their growth. Between Pickens County's mix of small businesses and properties that need surveillance coverage, and organizations that need Microsoft 365 help after a rushed setup, NextGridIT provides tailored engagements — not generic packages pushed through a one-size-fits-all model. Easley-area work usually starts with the physical side: what the building has, what the cameras and wireless actually cover, and which parts of the network were added without a plan. From there, engagements are scoped as projects with a defined finish — camera and network deployment, Microsoft 365 cleanup for tenants that were set up quickly, documentation, or a security assessment — and delivered remote-first with scheduled on-site days for installation and walkthroughs. The handover includes the records a future provider would need, so the next change does not depend on one person's memory.",
    county: "Pickens County",
    coordinates: [-82.60694, 34.82333],
    nearbyCities: ["Greenville", "Anderson", "Clemson"],
    focus: [
      "Camera system planning and installation",
      "Infrastructure cleanup and network support",
      "Microsoft 365 administration and cloud projects",
    ],
    relatedServices: ["camera-systems", "microsoft-365", "infrastructure-hardening"],
    faq: [
      {
        question: "What IT services does NextGridIT offer in Easley, SC?",
        answer:
          "NextGridIT provides camera system planning and installation, infrastructure cleanup, network support, Microsoft 365 administration, and IT support for businesses in the Easley and Pickens County area.",
      },
      {
        question: "Can you install security camera systems in Easley?",
        answer:
          "Yes. We plan and install local-first camera systems that don't require cloud subscriptions. Systems are designed to be maintainable by the business owner, with proper NVR setup, storage planning, and network segmentation.",
      },
      {
        question: "Do you help with Microsoft 365 setup and cleanup in Easley?",
        answer:
          "Yes. Many Easley-area businesses set up Microsoft 365 quickly and never properly configured it. We help with tenant cleanup, identity management, email security, and making sure the environment is properly administered.",
      },
      {
        question: "What types of businesses do you work with in Pickens County?",
        answer:
          "We work with small businesses, retail, medical offices, construction companies, and multi-site properties throughout Pickens County. Our focus is on organizations that need practical IT support without enterprise pricing.",
      },
    ],
  },
  {
    slug: "greenville-sc",
    city: "Greenville",
    title: "Business IT, Security Assessments, and Network Services in Greenville, SC",
    summary:
      "Small business IT support and security assessments in Greenville, South Carolina — HIPAA, Microsoft 365, vulnerability assessments, and network design for Greenville County organizations.",
    metaDescription:
      "Small business IT support in Greenville, SC: HIPAA, Microsoft 365, vulnerability assessments, and network design for Greenville County organizations.",
    description:
      "Greenville businesses do not all look alike. The city center and West End carry professional-services firms; medical practices are spread across Greenville County; and the I-85 corridor carries manufacturers and distributors with different uptime and access needs. NextGridIT scopes work around that reality — HIPAA security assessments for practices, Microsoft 365 migration and cleanup for growing teams, vulnerability assessments and penetration testing for organizations that need a clear picture, and network design for sites that are expanding or consolidating. The engagement is project-led, with the person who wrote the findings available for the follow-up. Greenville has no shortage of IT providers selling per-user managed plans. What is harder to find here is an independent senior security assessor who does the work personally, publishes fixed prices, and sells no retainer. Professional experience behind this practice includes more than 100 medical offices assessed for HIPAA security, Medicaid compliance environments (MARS-E, NIST 800-53) worked daily, and credit in Microsoft's own security advisory for CVE-2025-33051. Greenville engagements start where the money questions are concrete: a HIPAA Security Risk Assessment at $3,000 fixed for one location, up to 15 workstations ($750 per additional location; larger practices quoted inside the published $3,000-$7,000 range), or the assessment refresh at $1,750 when a risk analysis from the last 24 months exists. A Microsoft 365 Security Review is $1,250 fixed — read-only, up to 50 users, with a prioritized fix list and a one-hour walkthrough. An External Vulnerability Assessment is $2,500 fixed for one primary domain, up to 32 public IPs. The lead offer for Greenville businesses with a cyber policy is the Cyber Insurance Readiness Review: $1,500 fixed to walk your carrier's renewal questionnaire line by line and verify every control answer against real evidence. Every package is a fixed fee with a written scope; travel is included — Greenville County is inside the five-county service area — and up to the full assessment fee is credited toward a follow-on project booked within 60 days, capped at half the project fee. Where ongoing support makes sense it is planned in blocks, not locked into a contract that is hard to leave. Work covers the city center and West End, practices across the county, and the I-85 corridor from Greer to the county line; analysis and follow-up are handled remotely where that fits, with on-site days scoped to the project.",
    county: "Greenville County",
    coordinates: [-82.3940104, 34.8526176],
    nearbyCities: ["Easley", "Anderson", "Clemson"],
    focus: [
      "HIPAA security assessments for healthcare practices",
      "Microsoft 365 migration and administration",
      "Vulnerability assessments and penetration testing",
    ],
    relatedServices: [
      "cyber-insurance-readiness",
      "hipaa-security-assessment",
      "microsoft-365",
      "vulnerability-assessment",
      "security-audits-pentesting",
    ],
    faq: [
      {
        question: "What IT and security services does NextGridIT offer in Greenville, SC?",
        answer:
          "NextGridIT provides HIPAA security assessments, Microsoft 365 migrations, vulnerability assessments, penetration testing, network design, and MSP transition services for Greenville-area businesses.",
      },
      {
        question: "Can you perform a HIPAA security assessment for my Greenville medical practice?",
        answer:
          "Yes. We perform HIPAA security assessments for healthcare practices throughout Greenville County. Our assessments include risk analysis, policy gap identification, remediation planning, and compliance documentation aligned with NIST 800-53 and MARS-E frameworks.",
      },
      {
        question: "Do you offer penetration testing in Greenville, SC?",
        answer:
          "Yes. We provide penetration testing and vulnerability assessments for Greenville businesses. Our lead consultant has active bug bounty experience with Microsoft MSRC and HackerOne, bringing real-world security research depth to every engagement.",
      },
      {
        question: "Can you help my Greenville business transition away from an MSP?",
        answer:
          "Yes. MSP transition is one of our core services. We help Greenville businesses evaluate their current MSP relationship, plan the transition, manage the credential and access handoff, and establish independent IT operations.",
      },
      {
        question: "What parts of Greenville County does the work cover?",
        answer:
          "Project work covers Greenville County organizations — the city center and West End, medical practices across the county, and manufacturers and distributors along the I-85 corridor. On-site work is scoped to the project, with analysis and follow-up handled remotely where that fits.",
      },
      {
        question: "Can you assess an AI workflow that uses a hosted model?",
        answer:
          "Yes. The assessment covers where the data goes, what the model can reach, who can change it, and whether hosted, local, or hybrid deployment fits the workflow. Provider names describe model options; they do not imply a partnership or endorsement.",
      },
      {
        question: "What does a Greenville security assessment include?",
        answer:
          "An assessment covers how work actually happens — walking the space, interviewing your people, and reviewing identity, email, access, backups, and network exposure. Findings are ranked by business impact, with a remediation roadmap your team or IT provider can execute.",
      },
      {
        question: "What does a HIPAA security assessment cost in Greenville?",
        answer:
          "The entry package is fixed: a HIPAA Security Risk Assessment is $3,000 for one location, up to 15 workstations, with additional locations at $750 each; larger practices are quoted inside the published $3,000-$7,000 range. If a risk analysis from the last 24 months exists, the assessment refresh is $1,750. Up to the full assessment fee is credited toward a follow-on project booked within 60 days, capped at half the project fee.",
      },
      {
        question: "Do you sell a monthly IT plan in Greenville?",
        answer:
          "No. Engagements are scoped projects with a fixed fee and a written scope — for example, a Microsoft 365 Security Review at $1,250 or an External Vulnerability Assessment at $2,500. Where ongoing support makes sense, it is planned in blocks, not locked into a retainer. The scoping call is free.",
      },
      {
        question: "Can you help with a cyber insurance renewal in Greenville?",
        answer:
          "Yes — the Cyber Insurance Readiness Review is the lead offer: $1,500 fixed to walk your carrier's renewal questionnaire line by line, verify each control answer against real evidence (MFA, endpoint detection, tested backups, incident response plan, training), and deliver an underwriter-ready evidence pack with a prioritized fix list. No promise of coverage or premium outcome — answers that are true and provable, which is the part you control.",
      },
    ],
  },
];

export function relatedLocationsFor(serviceSlugs: string[]): LocationPage[] {
  const derived = locations.filter((location) =>
    location.relatedServices.some((serviceSlug) =>
      serviceSlugs.includes(serviceSlug),
    ),
  );
  const base = locations.find((location) => location.slug === "seneca-sc");
  const ordered = base
    ? [base, ...derived.filter((location) => location.slug !== base.slug)]
    : [...derived];

  // The aside is a local-support list, not a service-overlap report. Keep at
  // least four city links so sparse service sets do not reduce it to two.
  for (const location of locations) {
    if (ordered.length >= 4) break;
    if (!ordered.some((item) => item.slug === location.slug)) {
      ordered.push(location);
    }
  }

  return ordered;
}

export const technologyCatalog: TechnologyEntry[] = [
  {
    slug: "microsoft-365",
    name: "Microsoft 365",
    category: "Cloud and Identity",
    summary: "Tenant administration, collaboration tooling, email, identity cleanup, and day-to-day cloud support.",
    relatedServices: ["microsoft-365", "infrastructure-hardening", "hipaa-security-assessment"],
    relatedIndustries: ["medical-offices", "small-business", "multi-site-properties"],
  },
  {
    slug: "entra-id",
    name: "Entra ID",
    category: "Cloud and Identity",
    summary: "Identity, MFA, role cleanup, conditional access planning, and administration standards.",
    overview: [
      "Entra ID is the control plane most Microsoft shops touch every day: who can sign in, which device and network conditions are acceptable, and what a compromised account can reach. Work starts with an inventory of accounts, groups, roles, enterprise applications, and sign-in methods, then removes standing access that no longer has an owner.",
      "Conditional access is treated as an operating policy, not a one-time wizard. We map the exceptions that keep a practice running \u2014 shared clinic devices, service accounts, guest collaborators, break-glass access \u2014 and document how each exception is reviewed. Hybrid identity gets the same treatment: directory sync, password hash or pass-through choices, and the failure modes when the link between on-premises AD and the cloud tenant breaks.",
    ],
    fit:
      "Entra ID work is scoped to the tenant and the identities your staff actually use. It sits beside Microsoft 365 administration and infrastructure hardening; it does not replace endpoint management, licensing decisions, or Microsoft support.",
    relatedServices: ["microsoft-365", "infrastructure-hardening"],
    relatedIndustries: ["medical-offices", "small-business", "municipalities"],
  },
  {
    slug: "azure",
    name: "Azure",
    category: "Cloud and Identity",
    summary: "Azure-connected workloads, identity integration, migration planning, and administration support.",
    overview: [
      "Azure support starts with the boundary: which subscription owns the workload, who can change it, and what the network path looks like from users and from other systems. Resource groups, role assignments, service principals, private endpoints, and backup settings are reviewed as one operating picture rather than isolated portal screens.",
      "The work is usually a mix of migration planning and cleanup after someone else built quickly: unused resources, public endpoints that should be private, inconsistent tagging, missing alerts, and access granted for a project that ended. Identity integration with Entra ID is checked alongside the workload, because most Azure risk is an access decision.",
    ],
    fit:
      "Azure engagements are scoped to the workloads you run and the teams that support them. They do not include reselling cloud capacity or acting as your cloud provider; they are administration, review, and implementation support.",
    relatedServices: ["microsoft-365", "infrastructure-hardening"],
    relatedIndustries: ["medical-offices", "small-business", "multi-site-properties"],
  },
  {
    slug: "aws",
    name: "AWS",
    category: "Cloud and Identity",
    summary: "Practical support for AWS workloads that are part of the broader client operating environment.",
    overview: [
      "AWS work is usually about account structure and the identity that reaches it. The review looks at organizations and accounts, IAM users and roles, access keys, bucket and security-group exposure, VPC routing, logging, and the backup plan for the services that matter.",
      "The practical question is not whether a service is modern; it is whether the client can explain who can reach it and what happens when a key is lost or a region has a problem. Existing workloads get a cleanup pass and a short runbook, and new work gets a boundary that fits the rest of the environment.",
    ],
    fit:
      "AWS support is for workloads that are part of a broader client environment, often alongside Microsoft 365 or on-premises systems. It is not a reseller relationship and does not include continuous managed cloud operations.",
    relatedServices: ["microsoft-365", "infrastructure-hardening"],
    relatedIndustries: ["small-business", "multi-site-properties"],
  },
  {
    slug: "google-workspace",
    name: "Google Workspace",
    category: "Cloud and Identity",
    summary: "Email, collaboration, and account administration in mixed-platform environments.",
    overview: [
      "Google Workspace administration is mostly identity, mail, and sharing policy. The review looks at the domain and organizational units, admin roles, groups, SSO, mail authentication, Drive sharing defaults, and the devices that can reach company data.",
      "The risky parts are usually exceptions: a shared mailbox with a weak recovery path, an outside collaborator with broad Drive access, or an admin role assigned to someone who does not need it. Each exception gets an owner and a review path, and the change is documented before it is applied.",
    ],
    fit:
      "Google Workspace support is for organizations running Google alongside Microsoft or Apple environments. It is administration and security review, not a reseller or licensing arrangement.",
    relatedServices: ["microsoft-365", "infrastructure-hardening"],
    relatedIndustries: ["small-business", "campgrounds"],
  },
  {
    slug: "apple-environments",
    name: "Apple Environments",
    category: "Infrastructure",
    summary: "Support for Apple devices and mixed-platform environments where local administration still matters.",
    overview: [
      "Apple environments need a different administration model from a Windows domain. The review covers device enrollment, Apple IDs and managed Apple IDs, FileVault recovery keys, software update policy, local admin rights, and the line-of-business apps that only run on macOS or iOS.",
      "Mixed environments get a boundary map: which identity provider signs users in, which devices are trusted for email and file access, how company data is separated from personal data, and what happens when a device is lost or an employee leaves. The goal is a supportable Mac fleet, not a pile of one-off fixes.",
    ],
    fit:
      "Apple support is for small and mid-sized fleets in mixed-platform environments. It does not include acting as an Apple reseller, and hardware purchasing decisions stay with the client.",
    relatedServices: ["microsoft-365", "infrastructure-hardening"],
    relatedIndustries: ["small-business", "medical-offices"],
  },
  {
    slug: "windows-server",
    name: "Windows Server",
    category: "Infrastructure",
    summary: "Support for legacy and active Windows Server environments, cleanup, modernization, and role review.",
    relatedServices: ["infrastructure-hardening", "msp-transition"],
    relatedIndustries: ["small-business", "medical-offices", "municipalities"],
  },
  {
    slug: "active-directory",
    name: "Active Directory",
    category: "Infrastructure",
    summary: "Directory cleanup, group policy review, account hygiene, and handoff documentation.",
    overview: [
      "Active Directory still carries the authoritative identity for many practices: domain joins, file shares, line-of-business logins, and the group policy that shapes desktops. The first pass is a map of domains, sites, domain controllers, replication health, DNS dependencies, and the privileged groups that control the rest.",
      "Cleanup focuses on stale accounts, nested groups, service accounts with interactive logons, unnecessary domain admin rights, and GPOs nobody can explain. Before any migration or MSP transition, the directory gets a documented baseline: what exists, who owns it, what breaks if it changes, and how a domain controller is restored.",
    ],
    fit:
      "Active Directory support is for on-premises and hybrid environments where the directory is still part of daily operations. It is separate from Entra ID cloud policy work, though the two are reviewed together when directory synchronization is in place.",
    relatedServices: ["infrastructure-hardening", "msp-transition", "microsoft-365"],
    relatedIndustries: ["medical-offices", "small-business", "municipalities"],
  },
  {
    slug: "backup-systems",
    name: "Backup Systems",
    category: "Infrastructure",
    summary: "Backup review, retention planning, recovery expectations, and supportability improvements.",
    relatedServices: ["infrastructure-hardening", "msp-transition"],
    relatedIndustries: ["medical-offices", "small-business", "multi-site-properties"],
  },
  {
    slug: "ubiquiti-unifi",
    name: "Ubiquiti UniFi",
    category: "Networking and Wi-Fi",
    summary: "UniFi switching, Wi-Fi, guest access, routing, and maintainable small-site network design.",
    relatedServices: ["network-wifi", "camera-systems", "vendor-lockout-recovery"],
    relatedIndustries: ["small-business", "campgrounds", "municipalities"],
  },
  {
    slug: "wifi-design",
    name: "Wi-Fi Design",
    category: "Networking and Wi-Fi",
    summary: "Coverage planning, roaming expectations, client separation, and practical performance tuning.",
    relatedServices: ["network-wifi"],
    relatedIndustries: ["campgrounds", "municipalities", "multi-site-properties"],
  },
  {
    slug: "vlan-segmentation",
    name: "VLAN Segmentation",
    category: "Networking and Wi-Fi",
    summary: "Separation of staff, guest, payment, device, and camera traffic for cleaner operations.",
    relatedServices: ["network-wifi", "infrastructure-hardening"],
    relatedIndustries: ["medical-offices", "municipalities", "campgrounds"],
  },
  {
    slug: "public-wifi",
    name: "Public Wi-Fi",
    category: "Networking and Wi-Fi",
    summary: "Guest access design for municipal, campground, and customer-facing environments.",
    relatedServices: ["network-wifi"],
    relatedIndustries: ["municipalities", "campgrounds", "multi-site-properties"],
  },
  {
    slug: "tenable-sc",
    name: "Tenable.sc",
    category: "Security and Compliance",
    summary: "Vulnerability scanning, risk-based prioritization, and remediation tracking for enterprise compliance environments.",
    metaDescription: "Vulnerability scanning, risk-based prioritization, and remediation tracking for compliance environments.",
    relatedServices: ["vulnerability-assessment", "hipaa-security-assessment", "nist-800-171-readiness"],
    relatedIndustries: ["medical-offices", "small-business", "municipalities"],
  },
  {
    slug: "nist-800-53",
    name: "NIST 800-53",
    category: "Security and Compliance",
    summary: "Security control assessment and documentation aligned with NIST 800-53 requirements.",
    overview: [
      "NIST 800-53 work begins with the system boundary and the control baseline that applies to it. The useful output is not a stack of policy PDFs; it is a map from each selected control to the evidence the organization can actually produce \u2014 configuration, logs, tickets, training records, or a documented decision to accept risk.",
      "Assessment preparation covers control families, inherited controls, implementation statements, and the gaps that need a remediation owner. Existing evidence is reused where it is valid, and missing evidence is named plainly instead of papered over with a policy statement.",
    ],
    fit:
      "This is assessment and documentation support, not a certification. It fits organizations that need a defensible control narrative for a customer, auditor, or internal review, and it can be combined with vulnerability and infrastructure work.",
    relatedServices: ["hipaa-security-assessment", "vulnerability-assessment", "infrastructure-hardening"],
    relatedIndustries: ["medical-offices", "municipalities"],
  },
  {
    slug: "hipaa-compliance",
    name: "HIPAA Compliance",
    category: "Security and Compliance",
    summary: "HIPAA Security Rule assessments, documentation, and remediation planning for medical practices.",
    overview: [
      "HIPAA work is organized around the Security Rule safeguards and the evidence a practice can show: risk analysis, policies, access control, audit logging, contingency planning, and the handling of business associates. The assessment looks at where protected health information actually lives, including the EMR, email, file shares, backups, and the vendors who touch them.",
      "Remediation is prioritized by risk and operational disruption, not by a generic checklist. A small practice may need a cleaner access review and a tested restore before it needs another policy binder. The output is a documented plan with owners and dates the practice can maintain after the engagement.",
    ],
    fit:
      "This is a security assessment and readiness engagement; it is not a certification and does not make a practice HIPAA-certified. Legal advice and the covered entity's final compliance decisions remain with the practice and its counsel.",
    relatedServices: ["hipaa-security-assessment", "infrastructure-hardening"],
    relatedIndustries: ["medical-offices"],
  },
  {
    slug: "firewalls",
    name: "Firewalls",
    category: "Security and Compliance",
    summary: "Policy review, segmentation coordination, ingress and egress cleanup, and practical rule hardening.",
    overview: [
      "Firewall work is rule lifecycle work. A review starts with the traffic the business actually needs \u2014 staff, guests, payment devices, cameras, remote users, and vendors \u2014 then compares that to the rules, NAT, and logging that exist today. Shadowed rules, any-any paths, and rules with no owner are the usual findings.",
      "Changes are made in small, reversible steps with a before-and-after record. Ingress and egress are reviewed together, because an outbound rule can undo a careful inbound policy. Segmentation is coordinated with the switching and Wi-Fi design so a firewall rule matches the network it is meant to protect.",
    ],
    fit:
      "Firewall support is vendor-neutral policy and configuration work. It does not include selling circuits or acting as an ISP, and it does not replace the vendor's own support contract.",
    relatedServices: ["network-wifi", "infrastructure-hardening"],
    relatedIndustries: ["medical-offices", "small-business", "municipalities"],
  },
  {
    slug: "mfa-and-access-controls",
    name: "MFA and Access Controls",
    category: "Security and Compliance",
    summary: "Identity hardening and role cleanup tied to practical administration rather than checkbox theater.",
    metaDescription: "Identity hardening and role cleanup tied to practical administration, not checkbox theater.",
    overview: [
      "MFA and access controls are where policy meets the help desk. Enrollment has to survive a lost phone, a new hire, a shared front-desk workstation, and a vendor who needs one narrow account. The review starts with the authentication methods in use, the recovery paths around them, and the privileged roles that can change those settings.",
      "Access control also covers the unglamorous layer: local administrator rights, service accounts, group membership, remote access, and the accounts that exist only for a line-of-business application. Each one gets an owner, a purpose, and a removal path. The goal is fewer standing privileges and a clear answer when someone asks who can reach a system.",
    ],
    fit:
      "This work is practical identity hardening, not a compliance badge. It pairs with Entra ID or Active Directory administration and infrastructure cleanup, and it stays inside the tools and licensing you already own.",
    relatedServices: ["infrastructure-hardening", "microsoft-365"],
    relatedIndustries: ["medical-offices", "small-business", "municipalities"],
  },
  {
    slug: "documentation-and-standards",
    name: "Documentation and Standards",
    category: "Security and Compliance",
    summary: "Operational documentation, ownership clarity, and cleaner handoff materials for future support.",
    metaDescription: "Operational documentation, ownership clarity, and clean handoff materials for support.",
    relatedServices: ["infrastructure-hardening", "msp-transition"],
    relatedIndustries: ["medical-offices", "municipalities", "multi-site-properties"],
  },
  {
    slug: "ip-cameras",
    name: "IP Cameras",
    category: "Cameras and Local AI",
    summary: "Full camera planning, installation, and integration with the surrounding network environment.",
    relatedServices: ["camera-systems", "network-wifi"],
    relatedIndustries: ["municipalities", "campgrounds", "multi-site-properties"],
  },
  {
    slug: "local-nvr-systems",
    name: "Local NVR Systems",
    category: "Cameras and Local AI",
    summary: "Local-first recording, retention, ownership, and operational control close to the site.",
    relatedServices: ["camera-systems"],
    relatedIndustries: ["municipalities", "small-business", "multi-site-properties"],
  },
  {
    slug: "local-ai-processing",
    name: "Local AI Processing",
    category: "Cameras and Local AI",
    summary: "On-site analysis and local-first processing for secure AI workflows where data ownership matters.",
    relatedServices: ["camera-systems", "private-ai"],
    relatedIndustries: ["municipalities", "campgrounds", "multi-site-properties"],
  },
];

export const technologies = technologyCatalog.map((technology) => technology.name);

export const faqs = [
  {
    question: "What kinds of organizations does NextGridIT support?",
    answer:
      "NextGridIT supports medical practices, small and mid-sized businesses, municipalities, campgrounds, and multi-site properties across Upstate South Carolina. The common thread is organizations that need technically strong, compliance-aware IT support without enterprise overhead.",
  },
  {
    question: "What geographic areas does NextGridIT serve?",
    answer:
      "NextGridIT is based in Seneca, SC and provides remote and scoped on-site work from Seneca, serving Greenville, Spartanburg, Anderson, Pickens and Oconee counties. Remote and project-based work is available throughout South Carolina and beyond — including travel when the project requires it.",
  },
  {
    question: "Does NextGridIT provide ongoing support contracts?",
    answer:
      "NextGridIT is built around project-led engagements — MSP transitions, security assessments, vendor lockout recovery, infrastructure hardening, and network deployments. Ongoing support is available where it makes sense, but the goal is to make you self-sufficient, not to keep you on a retainer forever.",
  },
  {
    question: "What compliance frameworks does NextGridIT work with?",
    answer:
      "The technical work is commonly informed by HIPAA, PCI DSS, NIST 800-53, and MARS-E — especially where documentation, identity, segmentation, and operational controls matter. This comes from direct experience in Medicaid compliance operations.",
  },
  {
    question: "Can NextGridIT help with both networks and cameras?",
    answer:
      "Yes. Camera deployments are often planned alongside switching, Wi-Fi, and broader infrastructure work so the systems fit together cleanly.",
  },
  {
    question: "Does NextGridIT offer penetration testing?",
    answer:
      "Yes. NextGridIT provides scoped penetration testing — both black box (external attacker perspective) and trusted-access (internal review) — with remediation help and practical risk review for each finding. Active bug bounty research on Microsoft and HackerOne platforms keeps the methodology current.",
  },
  {
    question: "How do projects usually start?",
    answer:
      "Projects typically start with a conversation about what's not working, a review of the current environment, and a practical plan focused on the most impactful improvements first. No pressure, no hard sell — just an honest assessment of whether NextGridIT is the right fit.",
  },
  {
    question: "What does vendor lockout recovery involve?",
    answer:
      "When an IT provider walks away and takes your credentials with them, NextGridIT recovers access to the systems you legally own. Every engagement starts with signed authorization documentation, then proceeds through system-by-system access recovery, credential resets, and verification that the former provider no longer has access.",
  },
  {
    question: "Does NextGridIT implement hosted AI or only local models?",
    answer:
      "Both. NextGridIT implements hosted models including Anthropic's Claude, OpenAI's models, and xAI's Grok, alongside models you can run locally, plus hybrid workflows that keep originals on-premises and send only an approved excerpt to a hosted model. The recommendation follows the workflow's quality needs, data-handling rules, latency, and operating budget. Provider names describe integrations we can implement; they do not imply a partnership or reseller relationship.",
  },
  {
    question: "What is AI security, and how is it different from AI implementation?",
    answer:
      "AI implementation chooses and configures the models and workflow. AI security governs how that work is allowed to operate: which data can leave the environment, what an agent can reach, where a human approves, what is logged, and how a bad action is rolled back. NextGridIT provides both as separate scoped engagements — implement hosted, local, or hybrid AI, review the guardrails around an existing deployment, or do both in sequence.",
  },
  {
    question: "What kinds of technology platforms does NextGridIT work with?",
    answer:
      "Common environments include Microsoft 365, Entra ID, Azure, AWS, Google Workspace, Active Directory, Ubiquiti UniFi, IP cameras and NVR systems, Tenable.sc, hosted AI models such as Claude, OpenAI, and Grok, local AI workflows, and various firewall platforms. The focus is on practical cloud, hybrid, and on-prem technology choices — not trendy solutions that create vendor dependency.",
  },
];

export type CaseStudy = {
  slug: string;
  title: string;
  kind?: "customer" | "engineering";
  // Optional SERP-length description; the page body keeps using `challenge`.
  metaDescription?: string;
  challenge: string;
  approach: string;
  outcomes: string[];
  limits?: string[];
  sources?: { label: string; href: string }[];
  relatedLinks: { label: string; path: string }[];
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "msp-transition",
    title: "MSP Transition for a Growing Business",
    metaDescription:
      "A growing company had outgrown its MSP but could not risk losing access mid-transition: the audit, the internal hire, the cutover and the access revocation.",
    challenge:
      "A company had outgrown its MSP relationship. The provider was handling support but not driving the IT strategy the business needed. Leadership wanted to bring IT in-house but didn't know where to start — and couldn't risk losing access to anything during the transition.",
    approach:
      "NextGridIT audited everything the MSP managed, identified the right type of internal IT hire for the organization's size and needs, and supported the company through the hiring process. During the transition, all systems were documented and verified. When the cutover happened, credentials were reset and the former MSP's access was confirmed revoked across the in-scope systems.",
    outcomes: [
      "Confirmed removal of the former provider's access across in-scope systems",
      "New internal IT hire supported through onboarding with full documentation",
      "All systems under the organization's own control for the first time",
    ],
    relatedLinks: [
      { label: "Plan your MSP transition", path: "/services/msp-transition/" },
      { label: "Working with businesses in Seneca", path: "/service-areas/seneca-sc/" },
      { label: "Vendor lockout recovery at a municipality", path: "/case-studies/vendor-lockout-recovery/" },
      { label: "Microsoft 365 admin reset after growth", path: "/case-studies/m365-admin-reset/" },
    ],
  },
  {
    slug: "vendor-lockout-recovery",
    title: "Vendor Lockout Recovery for a Municipality",
    metaDescription:
      "A city IT provider walked away after deploying WiFi and cameras, taking every admin credential: how ownership, access and management were recovered in full.",
    challenge:
      "A city's IT provider walked away after deploying the WiFi and camera infrastructure — and took all the administrative credentials with them. The city owned the equipment but couldn't manage it, update it, or even change a password.",
    approach:
      "NextGridIT required proper authorization documentation signed by the mayor before any recovery work began, establishing a clear legal paper trail. Access was recovered system by system — network equipment, camera systems, and management platforms. New administrative credentials were created, former provider access was revoked, and everything was documented and handed over.",
    outcomes: [
      "Full administrative control returned to the city",
      "Documented authorization trail protecting both the city and NextGridIT",
      "New credential sets and security controls that the city owns going forward",
    ],
    relatedLinks: [
      { label: "Vendor lockout recovery", path: "/services/vendor-lockout-recovery/" },
      { label: "IT for municipalities", path: "/industries/municipalities/" },
      { label: "MSP transition for a growing business", path: "/case-studies/msp-transition/" },
      { label: "Microsoft 365 admin reset after growth", path: "/case-studies/m365-admin-reset/" },
    ],
  },
  {
    slug: "m365-admin-reset",
    title: "Microsoft 365 Administration Reset After Organic Growth",
    metaDescription:
      "Accounts, permissions and administration had grown informally for years: a Microsoft 365 tenant cleanup that established ownership, MFA and documentation.",
    challenge:
      "Accounts, permissions, and administration responsibilities had grown informally over time, creating risk and day-to-day confusion. No one was sure who had access to what, and the tenant had drifted into an unmanageable state.",
    approach:
      "The engagement prioritized tenant review, identity cleanup, safer administration patterns, and documentation that the client could actually use afterward. MFA was enforced, stale accounts were removed, and administrative roles were tightened to the minimum necessary.",
    outcomes: [
      "Cleaner tenant administration with documented ownership",
      "More consistent access control practices with MFA enforced",
      "Reduced operational confusion around identity and change management",
    ],
    relatedLinks: [
      { label: "Microsoft 365 support", path: "/services/microsoft-365/" },
      { label: "Infrastructure hardening", path: "/services/infrastructure-hardening/" },
      { label: "MSP transition for a growing business", path: "/case-studies/msp-transition/" },
      { label: "A scoped DNS policy change, tested end to end", path: "/case-studies/aegis-dns-policy-enforcement/" },
    ],
  },
  {
    slug: "aegis-dns-policy-enforcement",
    kind: "engineering",
    title: "A scoped DNS policy change, tested end to end",
    metaDescription:
      "An operator wants an AI-assisted workflow to contain a domain without handing an agent broad resolver control: a scoped change applied, observed and reversed.",
    challenge:
      "An operator wants an AI-assisted workflow to contain a domain quickly without handing the agent broad resolver control. The open question is whether a narrowly scoped policy change can be applied, observed and reversed — and whether a refused request leaves policy untouched.",
    approach:
      "The Aegis DNS public acceptance test drove the management API with an authenticated, scoped client against a disposable, network-isolated deployment. It applied a block for a synthetic domain, confirmed the blocked answer while a control name still resolved over UDP and TCP, checked the audit record, then deleted the policy and confirmed resolution returned. Requests outside the client's scope were refused without changing policy.",
    outcomes: [
      "Scoped block applied and observed over both UDP and TCP",
      "Audit record present and verified",
      "Change reversed; the blocked name resolved again",
      "Out-of-scope writes refused with policy unchanged",
    ],
    limits: [
      "This is a REST acceptance test with a programmatic client, not an AI agent choosing an indicator on its own; MCP remains in development.",
      "Synthetic names and a loopback-only fixture. No production traffic or customer environment is represented.",
      "No performance, detection-coverage, or compliance result is claimed.",
    ],
    sources: [
      {
        label: "The exact acceptance test at revision 7cb96f0e",
        href: "https://github.com/nextgridit-team/Aegis-DNS/blob/7cb96f0e1b219ee8ae50b17585d8813cb9e81360/test/acceptance/authorised_agent_test.go",
      },
      {
        label: "Aegis DNS operator guide",
        href: "https://github.com/nextgridit-team/Aegis-DNS/blob/main/README.md",
      },
    ],
    relatedLinks: [
      {
        label: "AI security and agent guardrails",
        path: "/services/ai-security/",
      },
      { label: "Aegis DNS development preview", path: "/products/aegis-dns/" },
      { label: "Microsoft 365 admin reset after growth", path: "/case-studies/m365-admin-reset/" },
      { label: "MSP transition for a growing business", path: "/case-studies/msp-transition/" },
    ],
  },
];

export function getService(slug: string) {
  return services.find((service) => service.slug === slug);
}

export function getIndustry(slug: string) {
  return industries.find((industry) => industry.slug === slug);
}

export function getLocation(slug: string) {
  return locations.find((location) => location.slug === slug);
}

export function getTechnology(slug: string) {
  return technologyCatalog.find((technology) => technology.slug === slug);
}

export function getCaseStudy(slug: string) {
  return caseStudies.find((cs) => cs.slug === slug);
}
