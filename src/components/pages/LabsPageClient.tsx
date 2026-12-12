"use client";

import {
  IconBug,
  IconBrandGithub,
  IconCpu2,
  IconShieldLock,
  IconTargetArrow,
} from "@tabler/icons-react";
import Link from "next/link";
import { PageIntro } from "@/components/content/PageIntro";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { SurfaceScanModule } from "@/components/scan/SurfaceScanModule";

type DnsProfile = {
  name: string;
  path: string;
  raw: string;
};

type OpenSourceProject = {
  name: string;
  slug: string;
  // Where the card action goes. The product page owns the quick start, the
  // demo media and the issue link, so a card linking straight to the repo
  // would bypass all three.
  productHref?: string;
  actionLabel?: string;
  description: string;
  tags: string[];
  details?: {
    profiles: DnsProfile[];
    installs: { tool: string; steps: string }[];
  };
};

const openSourceProjects: OpenSourceProject[] = [
  {
    name: "DNS Blocking",
    slug: "DNS_Blocking",
    productHref: "/products/dns-blocking/",
    actionLabel: "Read the product page →",
    description:
      "Public DNS blocklists for Pi-hole, AdGuard Home, and Unbound RPZ: hosts-style profiles, exact-host security feeds, and resolver-native policy zones, generated from a public source graph.",
    tags: ["DNS", "Network Security", "Self-Hosted"],
    details: {
      profiles: [
        {
          name: "Home Safe",
          path: "services/recommended/home_safe.txt",
          raw: "https://raw.githubusercontent.com/nextgridit-team/DNS_Blocking/main/services/recommended/home_safe.txt",
        },
        {
          name: "Family",
          path: "services/recommended/family.txt",
          raw: "https://raw.githubusercontent.com/nextgridit-team/DNS_Blocking/main/services/recommended/family.txt",
        },
        {
          name: "Aggressive",
          path: "services/recommended/aggressive.txt",
          raw: "https://raw.githubusercontent.com/nextgridit-team/DNS_Blocking/main/services/recommended/aggressive.txt",
        },
        {
          name: "Security",
          path: "security/recommended/security.txt",
          raw: "https://raw.githubusercontent.com/nextgridit-team/DNS_Blocking/main/security/recommended/security.txt",
        },
        {
          name: "Security RPZ",
          path: "rpz/recommended/security.rpz",
          raw: "https://raw.githubusercontent.com/nextgridit-team/DNS_Blocking/main/rpz/recommended/security.rpz",
        },
      ],
      installs: [
        {
          tool: "Pi-hole",
          steps:
            "Settings → Lists (v6) or Group Management → Adlists (v5) — add the raw URL, save, then update gravity.",
        },
        {
          tool: "AdGuard Home",
          steps:
            "Filters → DNS blocklists: add a custom blocklist and paste a raw URL.",
        },
        {
          tool: "Unbound",
          steps:
            "Include the Security RPZ file from your RPZ config and reload.",
        },
      ],
    },
  },
  {
    name: "Aegis SSH MCP",
    slug: "Aegis-SSH-MCP",
    productHref: "/products/aegis-ssh-mcp/",
    actionLabel: "Read the product page →",
    description:
      "MCP bridge that gives AI agents a host-scoped, rule-checked tool for single SSH commands — no shell and no file transfer.",
    tags: ["MCP", "SSH", "AI Automation"],
  },
  {
    name: "Aegis API MCP",
    slug: "Aegis-API-MCP",
    productHref: "/products/aegis-api-mcp/",
    actionLabel: "Read the product page →",
    description:
      "MCP bridge that exposes a declared set of REST endpoints as agent tools, with structured request handling and response parsing.",
    tags: ["MCP", "API", "AI Automation"],
  },
];

const researchAreas = [
  {
    title: "Identity and authentication research",
    copy: "Investigating how public identity endpoints and mail-discovery workflows can leak information about valid accounts, tenant relationships, and organizational structure before authentication occurs.",
  },
  {
    title: "Operational impact",
    copy: "When these patterns are reproducible, they compress the reconnaissance stage for password spraying, tenant profiling, and business email compromise preparation.",
  },
  {
    title: "Defender perspective",
    copy: "Every finding is paired with practical mitigations — symmetric pre-auth behavior, legacy discovery reduction, tighter identity controls, and monitoring guidance for defenders.",
  },
];

const bugBountyPlatforms = [
  "Microsoft MSRC",
  "HackerOne",
  "Coordinated disclosure",
  "Vendor security programs",
];

export function LabsPageClient() {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <section className="relative overflow-hidden border-b border-[var(--border)]">
        <div className="relative z-10 container mx-auto px-4 py-20 sm:px-6 lg:px-8">
          <PageIntro
            eyebrow="NextGrid Labs"
            title="Research with"
            accent="a defender’s perspective."
            description="Active security research informs the same methodology behind client assessments, vulnerability prioritization, and practical remediation guidance."
          />
          <div className="labs-platforms">
            <div>
              <p className="eyebrow">Active research platforms</p>
              <div className="labs-platform-tags">
                {bugBountyPlatforms.map((item) => (
                  <span className="theme-chip" key={item}>
                    {item}
                  </span>
                ))}
              </div>
            </div>
            <p>
              Research findings follow coordinated disclosure processes. Exact
              exploit paths remain inside disclosure boundaries while the
              research track is active.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <section className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)]/90 p-6">
              <div className="mb-5 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] theme-accent">
                <IconTargetArrow className="h-5 w-5" />
                Current Research Focus
              </div>
              <div className="space-y-5 theme-copy leading-relaxed">
                <p>
                  Active research investigates whether public identity and
                  mail-discovery endpoints can leak enough differential behavior
                  to confirm a valid principal or tenant relationship without
                  first obtaining credentials.
                </p>
                <p>
                  The analysis concentrates on response symmetry, protocol
                  branching, timing variance, and legacy discovery heuristics
                  that may allow an external actor to turn low-noise
                  reconnaissance into higher-confidence account enumeration.
                </p>
                <p>
                  In practical terms, this is the kind of weakness that can
                  compress the reconnaissance stage for password spraying,
                  tenant profiling, and downstream social-engineering
                  operations. That is why the work is framed around both root
                  cause and defender-oriented mitigation.
                </p>
              </div>
            </section>

            <section className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)]/90 p-6">
              <div className="mb-5 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] theme-accent">
                <IconBug className="h-5 w-5" />
                Research Methodology
              </div>
              <div className="space-y-4">
                {researchAreas.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--background-elevated)] px-4 py-4"
                  >
                    <p className="font-mono text-[11px] uppercase tracking-[0.22em] theme-soft">
                      {item.title}
                    </p>
                    <p className="theme-copy mt-2 text-sm leading-6">
                      {item.copy}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)]/90 p-6">
              <div className="mb-4 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] theme-accent-strong">
                <IconShieldLock className="h-5 w-5" />
                From Research to Remediation
              </div>
              <h2 className="theme-heading text-2xl font-bold">
                Labs output drives real-world security work.
              </h2>
              <p className="theme-copy mt-4 leading-relaxed">
                The same methodology used in bug bounty research feeds client
                security assessments, vulnerability prioritization, and
                remediation planning. Research isn&apos;t separate from the
                services — it&apos;s what makes them better than a generic
                scan-and-report.
              </p>
              <Link href="/services/ai-security/" className="text-link mt-4">
                Scope AI security and agent guardrails
              </Link>
            </section>

            <section className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)]/90 p-6">
              <div className="mb-4 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] theme-accent-strong">
                <IconCpu2 className="h-5 w-5" />
                AI for Research
              </div>
              <h2 className="theme-heading text-2xl font-bold">
                Hosted, local, and hybrid AI for analysis and code review.
              </h2>
              <p className="theme-copy mt-4 leading-relaxed">
                NextGrid Labs uses a mix of hosted frontier models and models we
                run ourselves to accelerate technical analysis, code review, and
                vulnerability triage. Hosted work sends prompts and data to the
                provider under that provider&apos;s terms; local and hybrid
                designs keep selected workloads closer to the source material.
                Claude, OpenAI models, and Grok are named as providers we can
                work with — naming them does not imply a partnership or
                endorsement.
              </p>
            </section>
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--border)]">
        <div className="page-shell container mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] theme-accent">
            <IconBrandGithub className="h-5 w-5" />
            Open Source Projects
          </div>
          <h2 className="theme-heading text-3xl font-bold">Tools We Build</h2>
          <p className="theme-copy mt-4 max-w-3xl leading-relaxed">
            Security and automation tools from NextGridIT. Open source,
            self-hosted, no vendor lock-in.
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {openSourceProjects.map((project) => {
              const cardBody = (
                <>
                  <h3 className="theme-heading text-lg font-bold group-hover:theme-accent">
                    {project.name}
                  </h3>
                  <p className="theme-copy mt-3 text-sm leading-relaxed">
                    {project.description}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[var(--border)] bg-[var(--background-elevated)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] theme-soft"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </>
              );
              const cardClass =
                "group rounded-xl border border-[var(--border)] bg-[var(--surface)]/90 p-6 transition-all hover:border-[var(--accent)] hover:shadow-[0_0_30px_-10px_var(--accent)]";

              if (project.details) {
                return (
                  <article key={project.slug} className={`${cardClass} md:col-span-2`}>
                    {cardBody}
                    <details className="mt-4 border-t border-[var(--border)] pt-4">
                      <summary className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.18em] theme-accent">
                        Profiles, raw URLs and install steps
                      </summary>
                      <div className="mt-3 space-y-4">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.2em] theme-soft">
                            Profiles
                          </p>
                          <ul className="mt-2 grid gap-3 sm:grid-cols-2">
                            {project.details.profiles.map((profile) => (
                              <li key={profile.name}>
                                <p className="text-sm font-medium">
                                  {profile.name}
                                </p>
                                <a
                                  href={profile.raw}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="break-all font-mono text-[10px] leading-4 theme-accent hover:underline"
                                >
                                  {`${profile.name} — raw blocklist`}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.2em] theme-soft">
                            Install
                          </p>
                          <ul className="mt-2 grid gap-3 text-sm theme-copy sm:grid-cols-3">
                            {project.details.installs.map((install) => (
                              <li key={install.tool}>
                                <strong>{install.tool}:</strong>{" "}
                                {install.steps}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </details>
                    {project.productHref ? (
                      <Link
                        href={project.productHref}
                        className="mt-4 inline-flex font-mono text-xs uppercase tracking-[0.2em] theme-accent hover:underline"
                      >
                        {project.actionLabel ?? "Read the product page →"}
                      </Link>
                    ) : (
                      <a
                        href={`https://github.com/nextgridit-team/${project.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex font-mono text-xs uppercase tracking-[0.2em] theme-accent hover:underline"
                      >
                        View on GitHub →
                      </a>
                    )}
                  </article>
                );
              }

              if (project.productHref) {
                return (
                  <Link
                    key={project.slug}
                    href={project.productHref}
                    className={cardClass}
                  >
                    {cardBody}
                    <div className="mt-4 font-mono text-xs uppercase tracking-[0.2em] theme-accent group-hover:underline">
                      {project.actionLabel ?? "Read the product page →"}
                    </div>
                  </Link>
                );
              }

              return (
                <a
                  key={project.slug}
                  href={`https://github.com/nextgridit-team/${project.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cardClass}
                >
                  {cardBody}
                  <div className="mt-4 font-mono text-xs uppercase tracking-[0.2em] theme-accent group-hover:underline">
                    View on GitHub →
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <SurfaceScanModule
        anchorId="surface-scan"
        sectionTitle="Look Up Your Mail Provider"
        sectionDescription="Identify public mail routing from MX records and start a conversation about your security assessment."
      />

      <ProjectCTA title="Ready to apply any of this to your environment?" />
    </div>
  );
}
