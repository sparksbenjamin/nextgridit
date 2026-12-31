"use client";

import {
  IconBug,
  IconCpu2,
  IconShieldLock,
  IconTargetArrow,
} from "@tabler/icons-react";
import Link from "next/link";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { SurfaceScanModule } from "@/components/scan/SurfaceScanModule";
import { OpeningBand } from "@/components/site-style/OpeningBand";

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

export function LabsPageClient({
  breadcrumb,
}: {
  breadcrumb?: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      {/* Batch 2: the shared dark opening band (H1 unchanged); the body
          sentence is the batch-2 copy, claim-audit version. */}
      <OpeningBand
        breadcrumb={breadcrumb}
        eyebrow="NextGrid Labs"
        title="Security research, with a defender’s perspective."
        headline="What we study, how we disclose, and what we’ve published."
        body="Security research from NextGridIT, run by the same person who does the assessments."
        buttonLabel="See the services this informs"
        buttonHref="/services/"
        drawing={
          <div className="labs-platforms labs-platforms-band">
            <div>
              <p className="labs-card-label">Active research platforms</p>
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
        }
      />
      <section className="relative overflow-hidden border-b border-[var(--border)]">
        <div className="relative z-10 container mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <div className="mt-12 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <section className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)]/90 p-6">
              <div className="mb-5 flex items-center gap-3 style-eyebrow labs-card-label theme-accent">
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
              <div className="mb-5 flex items-center gap-3 style-eyebrow labs-card-label theme-accent">
                <IconBug className="h-5 w-5" />
                Research Methodology
              </div>
              <div className="space-y-4">
                {researchAreas.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--background-elevated)] px-4 py-4"
                  >
                    <p className="style-eyebrow labs-card-label-sm">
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
              <div className="mb-4 flex items-center gap-3 style-eyebrow labs-card-label theme-accent-strong">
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
              <div className="mb-4 flex items-center gap-3 style-eyebrow labs-card-label theme-accent-strong">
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
                designs keep selected workloads closer to the source material.</p>
      <p className="theme-copy mt-4 leading-relaxed">
        Claude, OpenAI models, and Grok are named as providers we can
                work with — naming them does not imply a partnership or
                endorsement.
              </p>
            </section>
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--border)] labs-scan">
        <div className="page-shell container mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <p className="theme-copy max-w-3xl leading-relaxed">
            The tools we build — the Aegis line, the DNS feeds and the rest —
            each have a page of their own in{" "}
            <Link href="/products/" className="text-link">
              Products
            </Link>
            . Labs is for the research.
          </p>
          <div className="mt-10">
            <p className="style-eyebrow labs-card-label theme-accent">
              Published research
            </p>
            <p className="theme-copy mt-4 max-w-3xl leading-relaxed">
              <strong>Exploit Detections</strong> — Detection and mitigation
              research for defenders: a v1.0.0 detection package (detections/,
              catalog.json, schema/, tests/) plus published methodology, gaps
              and mitigations with limitations stated.{" "}
              <Link href="/products/exploit-detections/" className="text-link">
                Read the research
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Round-2 fix 2: the closing band sits in the page column like
          About's. (Round-2 fix 3 moved to the Published research section
          below — that section's page-shell carried the 650px min-height.)
       */}
      <SurfaceScanModule
        anchorId="surface-scan"
        sectionTitle="Look Up Your Mail Provider"
        sectionDescription="Identify public mail routing from MX records and start a conversation about your security assessment."
      />

      <div className="page-shell container">
        <ProjectCTA title="Ready to apply any of this to your environment?" />
      </div>
    </div>
  );
}
