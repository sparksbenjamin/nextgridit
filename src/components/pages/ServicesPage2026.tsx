import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { PageIntro } from "@/components/content/PageIntro";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { services } from "@/lib/site-data";

const groups = [
  {
    id: "networks",
    label: "Networks & cloud",
    title: "Make the everyday work better.",
    slugs: ["network-wifi", "microsoft-365", "camera-systems", "private-ai"],
  },
  {
    id: "security",
    label: "Security",
    title: "Understand the risk. Make a practical plan.",
    slugs: [
      "hipaa-security-assessment",
      "vulnerability-assessment",
      "infrastructure-hardening",
      "security-audits-pentesting",
    ],
  },
  {
    id: "ownership",
    label: "Ownership",
    title: "Get your environment back under your control.",
    slugs: ["msp-transition", "vendor-lockout-recovery"],
  },
];
export function ServicesPage2026() {
  return (
    <div className="page-shell container">
      <PageIntro
        eyebrow="Our expertise"
        title="IT services in Seneca"
        accent="and Upstate SC."
        description="Recover access, strengthen security, or build more dependable infrastructure. Find the service that fits the problem you need solved."
      />
      {groups.map((group) => (
        <section key={group.label} id={group.id} className="service-group">
          <div className="service-group-heading">
            <p className="eyebrow">{group.label}</p>
            <h2>{group.title}</h2>
          </div>
          <div className="service-catalog">
            {group.slugs.map((slug, index) => {
              const service = services.find((item) => item.slug === slug)!;
              return (
                <Link
                  className="service-card"
                  href={`/services/${slug}/#scope`}
                  key={slug}
                >
                  <span className="service-number" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3>{service.title}</h3>
                  <p>{service.summary}</p>
                  <span className="text-link">
                    See what’s included
                    <IconArrowRight size={17} aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
      <p className="mt-8 text-sm" style={{ color: "var(--muted)" }}>
        Not sure where your problem fits? Read the{" "}
        <Link href="/faq/" className="text-link">
          frequently asked questions
        </Link>{" "}
        or check{" "}
        <Link href="/project-fit/" className="text-link">
          what kind of work fits
        </Link>
        .
      </p>
      <ProjectCTA
        title="Not sure which service fits?"
        description="Start with your environment and the problem in front of you. We will help identify a useful next step."
      />
    </div>
  );
}
