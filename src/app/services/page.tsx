import { JsonLd } from "@/components/content/JsonLd";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ServicesPage2026,
  getOrderedServices,
} from "@/components/pages/ServicesPage2026";
import {
  createBreadcrumbSchema,
  createCollectionPageSchema,
  createMetadata,
} from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "IT Services in Seneca & Upstate SC",
  description:
    "IT services for Upstate SC businesses: hosted and local AI, AI security and agent guardrails, MSP transitions, security assessments, Microsoft 365 and networks.",
  path: "/services/",
  socialImage: {
    url: "/og/services.png",
    alt: "NextGridIT services — security, infrastructure, and the work that keeps it running",
  },
});

export default function ServicesPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Services", path: "/services/" },
  ]);
  // Same list the page renders, so the declared item count can never drift
  // from the visible cards.
  const ordered = getOrderedServices();
  const collectionSchema = createCollectionPageSchema({
    name: "NextGridIT Services",
    description: `IT services in Seneca and Upstate SC: ${ordered
      .map((service) => service.title)
      .join("; ")}.`,
    path: "/services/",
    items: ordered.map((service) => ({
      name: service.title,
      description: service.summary,
      path: `/services/${service.slug}/`,
    })),
  });

  return (
    <>
      <JsonLd id="services-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="services-collection-schema" data={collectionSchema} />
      <ServicesPage2026
        breadcrumbs={
          // R-515: visible counterpart to the BreadcrumbList — the R-454 markup.
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Services</span>
          </nav>
        }
      />
    </>
  );
}
