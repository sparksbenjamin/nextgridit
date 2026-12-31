import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";

const principles = [
  {
    title: "Ownership close to the site",
    description:
      "When local-first is the right fit, systems stay easier to control, easier to understand, and less dependent on a third-party platform deciding how the environment should operate.",
  },
  {
    title: "Performance and resilience",
    description:
      "On-site recording, local processing, and practical infrastructure design can reduce unnecessary cloud dependency and make systems more predictable in the real world.",
  },
  {
    title: "Fit over hype",
    description:
      "Local-first does not mean rejecting every cloud tool. It means choosing the right balance between cloud, hybrid, and on-site control for the project in front of us.",
  },
];

export const metadata: Metadata = createMetadata({
  title: "Local-First and Hybrid Systems",
  description:
    "Learn how NextGridIT approaches local-first, hybrid, cloud, and on-prem infrastructure for practical environments.",
  path: "/local-first/",
});

export default function LocalFirstPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Local-First Systems", path: "/local-first/" },
  ]);

  return (
    <>
      <div className="page-shell container mx-auto px-4 py-24 min-h-[70vh]">
      <JsonLd id="local-first-breadcrumb-schema" data={breadcrumbSchema} />
      {/* R-515: visible counterpart to the BreadcrumbList — the R-454 markup. */}
<OpeningBand
        eyebrow="Operating Model"
        title="Local-First and Hybrid Systems"
        headline="NextGridIT supports cloud, hybrid, and on-prem environments, favoring local visibility and on-site control whenever that creates a better operating outcome than defaulting everything into the cloud."
        buttonLabel="Send a project brief"
        buttonHref="/contact/#brief"
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Local-First Systems</span>
          </nav>
        }
      />

      <section className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="glass-panel border border-[var(--border)] p-8">
          <h2 className="theme-heading mb-4  text-2xl font-bold">
            What local-first means here
          </h2>
          <div className="theme-copy space-y-4 leading-relaxed">
            <p>
              Local-first is a practical design bias, not a slogan. For
              NextGridIT, it usually means keeping core control, recording,
              visibility, and system ownership as close to the client
              environment as possible when that makes the deployment easier to
              run, easier to trust, and easier to support.
            </p>
            <p>
              It does not mean every workload belongs on-site. Some systems are
              better in established cloud providers, some belong in a hybrid
              pattern, and some should stay fully local or isolated. The goal is
              to place each workload where it best serves security, reliability,
              supportability, and cost.
            </p>
            <p>
              Hosted frontier models are one of the three core options, not an
              exception. We configure Claude, OpenAI models, and Grok alongside
              local and hybrid deployments, choosing per workload.
            </p>
            <p>
              Claude, OpenAI, and Grok are named as providers we can work
              with; naming them does not imply a partnership or endorsement.
              Provider names describe integrations NextGridIT can implement;
              they do not imply a partnership, reseller relationship, or a
              blanket guarantee that hosted work stays free of external data
              transfer.
            </p>
            <p>
              This is especially relevant for camera systems, local NVR
              deployments, on-site image processing, edge infrastructure, and
              environments where connectivity is inconsistent or operational
              control matters more than trend-driven tooling.
            </p>
          </div>
        </div>

        <aside className="glass-panel border border-[var(--border)] p-8">
          <h2 className="theme-heading mb-4  text-2xl font-bold">
            Typical deployment patterns
          </h2>
          <div className="space-y-4">
            {[
              "Managed cloud workloads on established providers when public reachability and resilience matter",
              "Hybrid identity, backup, monitoring, or application patterns that connect cloud and on-prem systems",
              "Camera systems with on-site recording and retention",
              "Custom local AI video workflows where cloud lock-in is a poor fit",
              "Business and municipal deployments that need dependable local visibility without rejecting useful cloud tools",
            ].map((item) => (
              <div key={item} className="theme-chip px-5 py-4 leading-relaxed">
                {item}
              </div>
            ))}
          </div>
        </aside>
      </section>

      <section className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-3">
        {principles.map((principle) => (
          <section
            key={principle.title}
            className="glass-panel border border-[var(--border)] p-8"
          >
            <h2 className="theme-heading mb-4  text-2xl font-bold">
              {principle.title}
            </h2>
            <p className="theme-copy leading-relaxed">
              {principle.description}
            </p>
          </section>
        ))}
      </section>

      <section className="glass-panel mt-16 border border-[var(--border)] p-8">
        <h2 className="theme-heading mb-4  text-2xl font-bold">
          Related pages
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Camera Systems", href: "/services/camera-systems/" },
            { label: "Network and Wi-Fi", href: "/services/network-wifi/" },
            { label: "Technologies", href: "/technologies/" },
            { label: "Compliance", href: "/compliance/" },
            { label: "AI Implementation", href: "/services/private-ai/" },
            {
              label: "AI Security & Guardrails",
              href: "/services/ai-security/",
            },
            // R-555: the AI positioning path had no in-body route to the
            // red-team offering, so this page now names that destination in the
            // same related-pages grid rather than sending readers to the header.
            { label: "AI Red-Team Testing", href: "/services/ai-red-team-testing/" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-4 text-sm theme-copy hover:border-[var(--border-strong)]"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      <ProjectCTA title="Planning a system that has to run on-site?" />
    </div>
    </>
  );
}
