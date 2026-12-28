import type { MetadataRoute } from "next";
import { getAllGuides } from "@/lib/guides";
import { getAllPolicies } from "@/lib/policies";
import { getFixListEditions } from "@/lib/fix-list";
import {
  caseStudies,
  industries,
  locations,
  services,
  siteConfig,
  technologyCatalog,
} from "@/lib/site-data";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.url;
  const guides = getAllGuides();
  const policies = getAllPolicies();

  // lastmod only where a real date field exists in the source (guides,
  // policies); no invented dates. priority omitted — Google ignores it.
  return [
    { url: `${base}/` },
    { url: `${base}/pricing/` },
    { url: `${base}/products/` },
    { url: `${base}/products/aegis-ssh-mcp/` },
    { url: `${base}/products/aegis-api-mcp/` },
    { url: `${base}/products/dns-blocking/` },
    { url: `${base}/products/aegis-dns/` },
    { url: `${base}/products/aegis-ai-dlp/` },
    { url: `${base}/products/exploit-detections/` },
    { url: `${base}/products/exposure-intelligence/` },
    { url: `${base}/labs/` },
    { url: `${base}/products/aegis-waf/` },
    { url: `${base}/services/` },
    ...services.map((service) => ({
      url: `${base}/services/${service.slug}/`,
    })),
    { url: `${base}/industries/` },
    ...industries.map((industry) => ({
      url: `${base}/industries/${industry.slug}/`,
    })),
    { url: `${base}/service-areas/` },
    ...locations.map((location) => ({
      url: `${base}/service-areas/${location.slug}/`,
    })),
    { url: `${base}/technologies/` },
    ...technologyCatalog.map((technology) => ({
      url: `${base}/technologies/${technology.slug}/`,
    })),
    { url: `${base}/faq/` },
    { url: `${base}/fix-list/` },
    ...getFixListEditions().map((edition) => ({
      url: `${base}/fix-list/${edition.editionDate}/`,
    })),
    { url: `${base}/process/` },
    { url: `${base}/case-studies/` },
    ...caseStudies.map((study) => ({
      url: `${base}/case-studies/${study.slug}/`,
    })),
    { url: `${base}/company-facts/` },
    { url: `${base}/compliance/` },
    { url: `${base}/guides/` },
    ...guides.map((guide) => ({
      url: `${base}/guides/${guide.slug}/`,
      lastModified: new Date(guide.updatedAt ?? guide.publishedAt),
    })),
    { url: `${base}/resources/` },
    { url: `${base}/resources/policy-starter-kit/` },
    ...policies.map((policy) => ({
      url: `${base}/resources/policy-starter-kit/${policy.slug}/`,
      lastModified: new Date(policy.updatedAt ?? policy.publishedAt),
    })),
    { url: `${base}/project-fit/` },
    { url: `${base}/local-first/` },
    { url: `${base}/about/` },
    { url: `${base}/contact/` },
    { url: `${base}/privacy/` },
  ];
}
