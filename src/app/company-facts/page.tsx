import Link from "next/link";
import { JsonLd } from "@/components/content/JsonLd";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig, industries, services, technologies } from "@/lib/site-data";

// Derived from the same service and industry records the site navigation
// uses, so the facts page cannot drift from the live offering.
type FactRow =
  | string
  | { prefix: string; links: Array<{ label: string; href: string }> };

const facts: FactRow[] = [
  `Business name: ${siteConfig.name}`,
  `Legal name: ${siteConfig.legalName}`,
  `Website: ${siteConfig.url}`,
  `Contact email: ${siteConfig.email}`,
  `Contact phone: ${siteConfig.phoneDisplay}`,
  `Primary region: ${siteConfig.region}`,
  `City service-area pages: ${[...siteConfig.serviceArea].sort().join(", ")}, South Carolina`,
  `Operating counties: ${siteConfig.operatingCounties.join(", ")}, South Carolina; remote and scoped on-site work from Seneca`,
  // R-335: the inventory rows link to the catalogue records they name. Both
  // lists are derived from site-data, so they cannot drift from the offering.
  {
    prefix: "Core service categories:",
    links: services.map((service) => ({
      label: service.shortLabel,
      href: `/services/${service.slug}/`,
    })),
  },
  {
    prefix: "Primary industries:",
    links: industries.map((industry) => ({
      label: industry.title,
      href: `/industries/${industry.slug}/`,
    })),
  },
  "Engagement model: project-led engagements across cloud, hybrid, on-prem, and local-first systems. Remote work and project travel are available",
  // R-162: the plain summary /about/ links must agree with /about/'s founder
  // credentials line, including the absence of an uncorroborated count.
  "Founder experience: 20+ years of professional IT experience; active security research through Microsoft MSRC and HackerOne, with public disclosure acknowledgments",
  // R-763: the privacy policy is the page that explains data handling; link it
  // from the facts themselves so the trust path exists in the body, not the footer.
  {
    prefix: "How contact and inquiry information is handled, and the policy's effective date:",
    links: [{ label: "Privacy policy", href: "/privacy/" }],
  },
];

export const metadata = createMetadata({
  title: "Company Facts",
  description:
    "A clean summary of company, service, contact, and operating model facts for NextGridIT.",
  path: "/company-facts/",
});

export default function CompanyFactsPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Company Facts", path: "/company-facts/" },
  ]);

  return (
    <>
      <OpeningBand
        eyebrow="Canonical Facts"
        title="Company Facts"
        headline="This page is intentionally plain and explicit. It gives a stable summary of what NextGridIT is, what it offers, and how it operates."
        buttonLabel="Send a project brief"
        buttonHref="/contact/#brief"
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Company Facts</span>
          </nav>
        }
      />
<div className="page-shell container mx-auto px-4 pt-16 pb-24">
      <JsonLd id="company-facts-breadcrumb-schema" data={breadcrumbSchema} />
      {/* R-509: visible counterpart to the BreadcrumbList above. */}

      <section className="glass-panel border border-[var(--border)] p-8">
        <div className="space-y-4">
          {facts.map((fact, index) =>
            typeof fact === "string" ? (
              <p key={index} className="theme-copy leading-relaxed">
                {fact}
              </p>
            ) : (
              /* Batch 3a round 1 fix 6: services and industries are
                 proper lists, no commas. */
              <div key={index}>
                {/* Not the eyebrow class: it uppercases, and the R-335
                    contract reads the prefix verbatim. */}
                <p className="facts-prefix">{fact.prefix}</p>
                <ul className="facts-link-list">
                  {fact.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-link">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ),
          )}
        </div>
      </section>

      <section className="glass-panel mt-16 border border-[var(--border)] p-8">
        <h2 className="theme-heading mb-4  text-2xl font-bold">
          Technologies frequently referenced
        </h2>
        <div className="flex flex-wrap gap-3">
          {technologies.map((technology) => (
            <span key={technology} className="theme-chip px-4 py-2 text-sm">
              {technology}
            </span>
          ))}
        </div>
      </section>

      <ProjectCTA title="Need the facts checked against your environment?" />
    </div>
    </>
  );
}
