import type { Metadata } from "next";
import { JsonLd } from "@/components/content/JsonLd";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { AegisWafBody } from "@/components/aegis-waf/AegisWafBody";
import { siteConfig } from "@/lib/site-data";

// Aegis WAF page redesign (2026-12-30): Ben's approved design
// (brand/mockups/aegis-waf-page-2026-12-30.dc.html) ported by
// src/components/aegis-waf/AegisWafBody.tsx with Content's changes 1-8.
// Facts against the README on main (v1.0.1 released 2026-12-30): the test
// numbers live in content/waf-results.json, one file for the visible
// numbers, the chart alt text and the tests. Title, canonical, breadcrumb
// and schema stay; the page reads fully without JavaScript.
const repo = "https://github.com/nextgridit-team/Aegis-WAF";
const description =
  "Aegis WAF is an open-source, self-hosted web application firewall. Protect websites and APIs with OWASP CRS, automatic TLS, and application-specific policies.";
const base = createMetadata({
  title: "Aegis WAF — Open-Source Web Application Firewall",
  description,
  path: "/products/aegis-waf/",
});
export const metadata: Metadata = {
  ...base,
  openGraph: {
    ...base.openGraph,
    images: [
      {
        url: "/aegis/social.png",
        width: 1200,
        height: 630,
        alt: "Aegis WAF: open-source web application firewall by NextGridIT",
      },
    ],
  },
  twitter: { ...base.twitter, images: ["/aegis/social.png"] },
};

export default function AegisWafPage() {
  const breadcrumb = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
    { name: "Aegis WAF", path: "/products/aegis-waf/" },
  ];
  return (
    <>
      <JsonLd id="aegis-breadcrumb-schema" data={createBreadcrumbSchema(breadcrumb)} />
      <JsonLd
        id="aegis-software-schema"
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Aegis WAF",
          softwareVersion: "v1.0.1",
          description,
          url: `${siteConfig.url}/products/aegis-waf/`,
          sameAs: repo,
          applicationCategory: "SecurityApplication",
          operatingSystem: "Docker",
          isAccessibleForFree: true,
          license: `${repo}/blob/main/LICENSE`,
          author: {
            "@type": "Organization",
            name: "nextgridit-team",
            url: "https://github.com/nextgridit-team",
          },
          image: "https://www.nextgridit.com/aegis/social.png",
        }}
      />
      <AegisWafBody />
    </>
  );
}
