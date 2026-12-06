import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import { ContactPageClient } from "@/components/pages/ContactPageClient";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";

const pageMetadata = createMetadata({
  title: "Contact",
  description:
    "Book an IT project consultation with NextGridIT or send your project details. Discuss IT transitions, security, and infrastructure in Seneca and Upstate SC.",
  path: "/contact/",
});

// llmstxt.org v2.1: the clean markdown version of this page lives at
// /contact.md, generated at build from content/llms/pages/contact.md.
export const metadata: Metadata = {
  ...pageMetadata,
  alternates: {
    ...pageMetadata.alternates,
    types: {
      "text/markdown": "/contact.md",
    },
  },
};

export default function ContactPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Contact", path: "/contact/" },
  ]);
  const contactPageSchema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    url: `${siteConfig.url}/contact/`,
    name: "Contact NextGridIT",
    mainEntity: {
      "@id": `${siteConfig.url}/#professionalservice`,
    },
    potentialAction: {
      "@type": "ReserveAction",
      name: "Book an IT project consultation",
      target: siteConfig.bookingUrl,
    },
  };

  return (
    <>
      <JsonLd id="contact-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="contact-page-schema" data={contactPageSchema} />
      <ContactPageClient />
    </>
  );
}
