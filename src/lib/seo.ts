import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-data";

type MetadataOptions = {
  title: string;
  description: string;
  path: string;
  article?: {
    publishedTime: string;
    modifiedTime: string;
    tags?: string[];
  };
  socialImage?: {
    url: string;
    alt: string;
  };
  // Renders the title exactly as given instead of appending " | NextGridIT".
  // Used only where Ben has specified the full title string.
  absoluteTitle?: boolean;
};

type SchemaListItem = {
  name: string;
  path?: string;
  description?: string;
};

export function createMetadata({
  title,
  description,
  path,
  article,
  socialImage,
  absoluteTitle,
}: MetadataOptions): Metadata {
  const url = `${siteConfig.url}${path}`;
  const brandedTitle = absoluteTitle
    ? title
    : `${title} | ${siteConfig.name}`;
  const image = socialImage ?? {
    url: "/og-image.png",
    alt: siteConfig.name,
  };

  return {
    title: { absolute: brandedTitle },
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title: brandedTitle,
      description,
      url,
      siteName: siteConfig.name,
      locale: "en_US",
      ...(article
        ? {
            type: "article" as const,
            publishedTime: article.publishedTime,
            modifiedTime: article.modifiedTime,
            authors: [siteConfig.url],
            ...(article.tags?.length ? { tags: article.tags } : {}),
          }
        : { type: "website" as const }),
      images: [
        {
          url: image.url,
          width: 1200,
          height: 630,
          alt: image.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: brandedTitle,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}

export function createBreadcrumbSchema(
  items: Array<{ name: string; path: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${siteConfig.url}${item.path}`,
    })),
  };
}

function buildItemListEntity(items: SchemaListItem[]) {
  return {
    "@type": "ItemList",
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.description ? { description: item.description } : {}),
      ...(item.path ? { item: `${siteConfig.url}${item.path}` } : {}),
    })),
  };
}

export function createItemListSchema(options: {
  name: string;
  items: SchemaListItem[];
  path?: string;
  description?: string;
}) {
  return {
    "@context": "https://schema.org",
    ...buildItemListEntity(options.items),
    name: options.name,
    ...(options.description ? { description: options.description } : {}),
    ...(options.path ? { url: `${siteConfig.url}${options.path}` } : {}),
  };
}

export function createCollectionPageSchema(options: {
  name: string;
  description: string;
  path: string;
  items: SchemaListItem[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: options.name,
    description: options.description,
    url: `${siteConfig.url}${options.path}`,
    isPartOf: {
      "@id": `${siteConfig.url}/#website`,
    },
    mainEntity: buildItemListEntity(options.items),
  };
}

export function createArticleSchema(options: {
  title: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified?: string;
  keywords?: string[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: options.title,
    description: options.description,
    url: `${siteConfig.url}${options.path}`,
    mainEntityOfPage: `${siteConfig.url}${options.path}`,
    image: `${siteConfig.url}/og-image.png`,
    datePublished: options.datePublished,
    dateModified: options.dateModified ?? options.datePublished,
    author: {
      "@type": "Person",
      name: "Benjamin Sparks",
      jobTitle: "Senior Security Analyst and IT Consultant",
      url: `${siteConfig.url}/about/`,
      sameAs: [siteConfig.founderLinkedin, "https://github.com/sparksbenjamin"],
    },
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
      logo: {
        "@type": "ImageObject",
        url: `${siteConfig.url}/brand/app-icon-512.png`,
      },
    },
    ...(options.keywords?.length
      ? { keywords: options.keywords.join(", ") }
      : {}),
  };
}

export function createFaqSchema(
  items: Array<{ question: string; answer: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function createPlaceSchema(options: {
  city: string;
  county: string;
  description: string;
  path: string;
  latitude: number;
  longitude: number;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Place",
    name: `${options.city}, South Carolina`,
    description: options.description,
    url: `${siteConfig.url}${options.path}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: options.city,
      addressRegion: "SC",
      addressCountry: "US",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: options.latitude,
      longitude: options.longitude,
    },
    containedInPlace: {
      "@type": "AdministrativeArea",
      name: options.county,
      containedInPlace: {
        "@type": "State",
        name: "South Carolina",
      },
    },
  };
}

export type ServiceAreaSchema =
  | string
  | { type: "City" | "AdministrativeArea"; name: string };

export function createServiceSchema(options: {
  name: string;
  description: string;
  path: string;
  areaServed: ServiceAreaSchema[];
  serviceType: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${siteConfig.url}${options.path}#service`,
    name: options.name,
    description: options.description,
    serviceType: options.serviceType,
    // R-500: this used to re-declare #professionalservice inline with only
    // @type/name/url/telephone/email, so every page carrying a Service node
    // defined the same @id twice with different bodies and the second copy
    // dropped address (required for a LocalBusiness subtype) and logo. The full
    // node is emitted once by src/app/layout.tsx; here it is a bare reference.
    provider: {
      "@id": `${siteConfig.url}/#professionalservice`,
    },
    areaServed: options.areaServed.map((area) =>
      typeof area === "string"
        ? {
            "@type": "City",
            name: area,
            containedInPlace: {
              "@type": "State",
              name: "South Carolina",
            },
          }
        : {
            "@type": area.type,
            name: area.name,
            containedInPlace: {
              "@type": "State",
              name: "South Carolina",
            },
          },
    ),
    url: `${siteConfig.url}${options.path}`,
  };
}
