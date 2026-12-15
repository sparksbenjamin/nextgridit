import { JsonLd } from "@/components/content/JsonLd";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import type { Metadata } from "next";
import Link from "next/link";
import {
  IconChecklist,
  IconCreditCard,
  IconHeartbeat,
  IconShieldCheck,
} from "@tabler/icons-react";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Compliance and Frameworks",
  description:
    "Compliance-aware posture, local-first analysis options, and framework-informed technical services across HIPAA, PCI DSS, and NIST-aligned environments.",
  path: "/compliance/",
});

const frameworks = [
  {
    title: "HIPAA-Aware Support",
    icon: <IconHeartbeat className="w-7 h-7 text-[#39ff14]" />,
    appliesTo:
      "Medical offices, healthcare-adjacent practices, and organizations handling protected information.",
    support:
      "We help with secure Microsoft 365 administration, access controls, documentation, infrastructure cleanup, backups, endpoint posture, and practical coordination with the systems you already rely on.",
    links: [
      {
        label: "HIPAA Assessment",
        href: "/services/hipaa-security-assessment/",
      },
      {
        label: "Infrastructure Hardening",
        href: "/services/infrastructure-hardening/",
      },
      { label: "Cloud Services", href: "/services/microsoft-365/" },
    ],
  },
  {
    title: "PCI DSS-Aware Projects",
    icon: <IconCreditCard className="w-7 h-7 text-[#00f0ff]" />,
    appliesTo:
      "Organizations that process payments and need cleaner network boundaries, documentation, and security practices.",
    support:
      "We help with segmentation, public or guest Wi-Fi separation, access control improvements, documentation, and infrastructure decisions that support safer payment environments.",
    links: [
      { label: "Network & Wi-Fi", href: "/services/network-wifi/" },
      {
        label: "Vulnerability Assessment",
        href: "/services/vulnerability-assessment/",
      },
      { label: "Camera Systems", href: "/services/camera-systems/" },
    ],
  },
  {
    title: "NIST-Informed Security Practices",
    icon: <IconShieldCheck className="w-7 h-7 text-[#b026ff]" />,
    appliesTo:
      "Municipal, regulated, and security-conscious organizations that want a stronger operational baseline.",
    support:
      "Our approach is informed by practical security frameworks, including NIST-aligned thinking, so technical improvements can map back to risk reduction, documentation, and a more defensible operating posture.",
    links: [
      {
        label: "Infrastructure Hardening",
        href: "/services/infrastructure-hardening/",
      },
      {
        label: "Penetration Testing",
        href: "/services/security-audits-pentesting/",
      },
      {
        label: "Vulnerability Assessment",
        href: "/services/vulnerability-assessment/",
      },
      { label: "Cloud Services", href: "/services/microsoft-365/" },
    ],
  },
];

export default function CompliancePage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Compliance and Frameworks", path: "/compliance/" },
  ]);

  return (
    <div className="page-shell container mx-auto px-4 py-24 min-h-[70vh]">
      <JsonLd id="compliance-breadcrumb-schema" data={breadcrumbSchema} />
      {/* R-509: this page declared a BreadcrumbList no visitor could see. Same
          trail and same markup the /about/ template (R-454) renders. */}
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Compliance and Frameworks</span>
      </nav>
      <div className="max-w-4xl mb-14">
        <p className="theme-accent-strong mb-4 text-sm font-mono uppercase tracking-[0.3em]">
          Compliance and frameworks
        </p>
        <h1 className="theme-heading mb-6  text-4xl font-bold   md:text-5xl">
          Compliance-Aware{" "}
          <span className="theme-accent">Security Operations</span>
        </h1>
        <div className="theme-rule mb-6 h-1 w-24" />
        <p className="theme-copy text-lg leading-relaxed">
          NextGridIT helps organizations improve real systems and daily
          operations in ways that support compliance expectations. We focus on
          technical execution, documentation, and risk reduction rather than
          empty checklist language.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        {frameworks.map((framework) => (
          <section
            key={framework.title}
            className="glass-panel border border-[var(--border)] p-8"
          >
            <div className="mb-5 inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-strong)] p-4">
              {framework.icon}
            </div>
            <h2 className="theme-heading mb-4  text-2xl font-bold">
              {framework.title}
            </h2>
            <p className="theme-soft mb-3 text-sm font-mono uppercase tracking-[0.2em]">
              Common fit
            </p>
            <p className="theme-copy mb-5 leading-relaxed">
              {framework.appliesTo}
            </p>
            <p className="theme-soft mb-3 text-sm font-mono uppercase tracking-[0.2em]">
              How we help
            </p>
            <p className="theme-copy mb-6 leading-relaxed">
              {framework.support}
            </p>
            <div className="border-t border-[var(--border)] pt-5">
              <p className="theme-soft mb-3 text-sm font-mono uppercase tracking-[0.2em]">
                Related services
              </p>
              <div className="flex flex-wrap gap-2">
                {framework.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="theme-chip px-3 py-2 font-mono text-sm hover:border-[var(--border-strong)] hover:text-[var(--accent-strong)]"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>

      <section className="mt-16 grid grid-cols-1 gap-8 lg:grid-cols-[1.3fr_0.9fr]">
        <div className="glass-panel border border-[var(--border)] p-8">
          <div className="theme-accent-strong mb-4 flex items-center gap-3 font-mono text-sm uppercase tracking-[0.2em]">
            <IconChecklist className="w-5 h-5" />
            What this means in practice
          </div>
          <div className="theme-copy space-y-4 leading-relaxed">
            <p>
              We do not treat compliance like a disconnected paperwork exercise.
              We connect security, documentation, identity, networking, Wi-Fi,
              cameras, and cloud administration to the real operating
              environment.
            </p>
            <p>
              That means helping teams improve the technical foundation behind
              HIPAA-aware healthcare environments, PCI DSS-sensitive payment
              systems, and NIST-informed security programs without burying the
              project in enterprise theater.
            </p>
            <p>
              The sanitized case studies show how that work is written up: the
              problem, the approach, and the limits stated plainly.{" "}
              <Link href="/case-studies/" className="theme-accent underline">
                Read the case studies
              </Link>
            </p>
          </div>
        </div>

        <div className="glass-panel border border-[var(--border)] p-8">
          <h2 className="theme-heading mb-4  text-2xl font-bold">
            Local-First Mindset
          </h2>
          <p className="theme-copy mb-4 leading-relaxed">
            Many of our solutions are designed to keep ownership, visibility,
            and performance close to the client environment whenever that is the
            right fit.
          </p>
          <p className="theme-copy leading-relaxed">
            That includes infrastructure choices, camera deployments, and custom
            local AI processing options where on-site control matters more than
            handing everything to a third-party platform.
          </p>
          <Link
            href="/local-first/"
            className="theme-accent mt-6 inline-block font-mono text-sm uppercase tracking-[0.2em]"
          >
            Explore local-first systems
          </Link>
        </div>
      </section>

      <ProjectCTA />
    </div>
  );
}
