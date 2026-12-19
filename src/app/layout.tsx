import { AnalyticsClicks } from "@/components/AnalyticsClicks";
import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata, Viewport } from "next";
import {
  IBM_Plex_Mono,
  Instrument_Serif,
  Space_Grotesk,
} from "next/font/google";
import "./globals.css";
import "./studio.css";
import "./connected.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer2026 } from "@/components/layout/Footer2026";
import { MobileStickyBar } from "@/components/layout/MobileStickyBar";
import { SiteMotion } from "@/components/layout/SiteMotion";
import { SoftNavigationReset } from "@/components/layout/SoftNavigationReset";
import { locations, services, siteConfig } from "@/lib/site-data";

const themeInitScript = `
  (() => {
    try {
      const storageKey = "nextgridit-theme";
      const hackerKey = "nextgridit-hacker-unlocked";
      const savedTheme = window.localStorage.getItem(storageKey);
      const hackerUnlocked = window.localStorage.getItem(hackerKey) === "true";
      const nextTheme =
        savedTheme === "dark" || savedTheme === "light" || (savedTheme === "hacker" && hackerUnlocked)
          ? savedTheme
          : "light";
      document.documentElement.dataset.theme = nextTheme;
      document.documentElement.style.colorScheme = nextTheme === "light" ? "light" : "dark";
    } catch (error) {
      document.documentElement.dataset.theme = "light";
      document.documentElement.style.colorScheme = "light";
    }
  })();
`;

// R-98: the contact door is chosen by the URL hash, which the server cannot
// read. Resolving it before first paint keeps the door panels from being
// shown and then collapsed after hydration — that cost /contact/ 0.11 CLS at
// 390 and 0.399 on a direct #book load. Without JavaScript the attribute is
// never set and both panels stay visible, as they always were.
const doorInitScript = `
  (() => {
    try {
      const hash = (window.location.hash || "").replace("#", "");
      document.documentElement.dataset.door = hash === "book" ? "book" : "brief";
      document.documentElement.dataset.agent = hash === "agent" ? "open" : "closed";

      // R-117: between first paint and hydration the agent disclosure is a
      // native <details> whose visibility is decided by the attribute above, so
      // a click toggled details.open while the body stayed display:none and the
      // click looked inert. Mirroring the native state onto the attribute keeps
      // the two in step in that window. Nothing is written at load time, so the
      // first layout — and R-98's CLS — is untouched.
      // The listener is armed on the first user interaction, not at load: the
      // parser queues a toggle event for the open="" attribute in the markup,
      // and mirroring that one would reveal the body on first paint and bring
      // back R-98's layout shift.
      const mirror = (event) => {
        const target = event.target;
        if (!(target instanceof HTMLDetailsElement) || target.id !== "agent") {
          return;
        }
        document.documentElement.dataset.agent = target.open ? "open" : "closed";
      };
      const arm = () => {
        document.addEventListener("toggle", mirror, true);
        document.removeEventListener("pointerdown", arm, true);
        document.removeEventListener("keydown", arm, true);
      };
      document.addEventListener("pointerdown", arm, true);
      document.addEventListener("keydown", arm, true);

      // R-282: the markup renders <details id="agent" open> so the no-JS
      // fallback and R-98's first layout work, but the collapsed state was
      // carried only by CSS while the real open property stayed true — a
      // screen reader announced "expanded" with the body display:none and
      // absent from the accessibility tree (WCAG 2.1 SC 4.1.2). Clear the
      // property as soon as the disclosure is parsed so exposed state and
      // visible body agree; the attribute stays in the markup.
      const syncOpen = () => {
        const el = document.getElementById("agent");
        if (el instanceof HTMLDetailsElement) {
          el.open = document.documentElement.dataset.agent === "open";
        }
      };
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", syncOpen, { once: true });
      } else {
        syncOpen();
      }
    } catch (error) {
      document.documentElement.dataset.door = "brief";
      document.documentElement.dataset.agent = "closed";
    }
  })();
`;

// R-98: the two rules the door flags depend on are inline in the head on
// purpose. Waiting for the external stylesheet let the agent guidance appear
// (and push the footer down) at ~2 s on a cold load, which measured 0.52 CLS at
// 390. Inline, they apply before the first paint of any content.
const doorInitStyle = `
  html[data-door="brief"] #book-panel,
  html[data-door="book"] #brief-panel,
  html:not([data-door]) #book-panel { display: none; }
  html[data-agent="closed"] .contact-agent-note > .contact-agent-body { display: none; }
  html[data-agent="open"] .contact-agent-note > .contact-agent-body { display: grid; }
  /* The brief door's own booking entry would be a second visible booking link
     without scripting (the agent guidance already carries one), so it is only
     shown when the door flag exists. Pre-paint, so no layout shift. */
  html:not([data-door]) .brief-booking { display: none; }
`;

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

const editorial = Instrument_Serif({
  variable: "--font-editorial",
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  display: "swap",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#f7f8f5",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: "AI Implementation & IT Security in Seneca & Upstate SC | NextGridIT",
    template: "%s | NextGridIT",
  },
  description: siteConfig.tagline,
  openGraph: {
    title: "AI Implementation & IT Security in Seneca & Upstate SC | NextGridIT",
    description: siteConfig.tagline,
    url: siteConfig.url,
    siteName: siteConfig.name,
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "NextGridIT — AI implementation and cybersecurity for Upstate South Carolina",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Implementation & IT Security in Seneca & Upstate SC | NextGridIT",
    description: siteConfig.tagline,
    images: ["/og-image.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/brand/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/brand/apple-touch-icon-180.png",
  },
  manifest: "/manifest.json",
  category: "technology",
  robots: {
    googleBot: { "max-image-preview": "large" },
  },
};

// SEO-31: keep knowsAbout to real, distinct capabilities.
const knowledgeAreas = [
  "MSP transition",
  "Vendor lockout recovery",
  "HIPAA security assessment",
  "Vulnerability assessment",
  "Penetration testing",
  "NIST 800-171 readiness",
  "Infrastructure hardening",
  "Microsoft 365 administration",
  "Network infrastructure and Wi-Fi",
  "Camera systems and surveillance",
  "Hosted and local AI implementation",
  "AI security and agent guardrails",
  "Security research",
];

const founderKnowsAbout = [
  "HIPAA compliance",
  "NIST 800-53",
  "MARS-E",
  "Vulnerability assessment",
  "Microsoft 365 administration",
  "Network infrastructure",
  "Vendor lockout recovery",
  "MSP transition",
  "Penetration testing",
  "Security research",
];

const founderPersonSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": `${siteConfig.url}/#founder`,
  name: "Benjamin Sparks",
  jobTitle: "Senior Security Analyst and IT Consultant",
  url: `${siteConfig.url}/about/`,
  sameAs: [siteConfig.founderLinkedin, "https://github.com/sparksbenjamin"],
  knowsAbout: founderKnowsAbout,
  worksFor: {
    "@id": `${siteConfig.url}/#organization`,
  },
};

const professionalServiceSchema = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${siteConfig.url}/#professionalservice`,
  name: siteConfig.name,
  legalName: siteConfig.legalName,
  url: siteConfig.url,
  telephone: siteConfig.phone,
  email: siteConfig.email,
  logo: `${siteConfig.url}/brand/app-icon-512.png`,
  image: `${siteConfig.url}/og-image.png`,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Seneca",
    addressRegion: "SC",
    // R-836: public ZIP confirmed by Ben 2026-12-19 (vault GBP and Citations
    // Package, conflict-ledger rows 5 and 8). Service-area business: no
    // street address.
    postalCode: "29678",
    addressCountry: "US",
  },
  // Owner-confirmed operating area: the five Upstate counties, with Seneca as
  // the base. The city nodes follow so the city landing pages stay linked.
  areaServed: [
    ...siteConfig.operatingCounties.map((county) => ({
      "@type": "AdministrativeArea",
      name: `${county} County`,
      containedInPlace: {
        "@type": "State",
        name: "South Carolina",
      },
    })),
    ...locations.map((location) => ({
      "@type": "City",
      name: location.city,
      url: `${siteConfig.url}/service-areas/${location.slug}/`,
      containedInPlace: {
        "@type": "State",
        name: "South Carolina",
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: location.coordinates[1],
        longitude: location.coordinates[0],
      },
    })),
  ],
  description: siteConfig.tagline,
  sameAs: siteConfig.googleBusinessUrl
    ? [...siteConfig.sameAs, siteConfig.googleBusinessUrl]
    : siteConfig.sameAs,
  knowsAbout: knowledgeAreas,
  founder: {
    "@type": "Person",
    name: "Benjamin Sparks",
    jobTitle: "Senior Security Analyst and IT Consultant",
    knowsAbout: founderKnowsAbout,
  },
  contactPoint: [
    {
      "@type": "ContactPoint",
      contactType: "sales",
      email: siteConfig.email,
      telephone: siteConfig.phone,
      areaServed: "US-SC",
      availableLanguage: ["English"],
    },
  ],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "NextGridIT Services",
    itemListElement: services.map((service) => ({
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: service.title,
        description: service.summary,
        url: `${siteConfig.url}/services/${service.slug}/`,
        areaServed: locations.map((l) => l.city),
      },
    })),
  },
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${siteConfig.url}/#website`,
  url: siteConfig.url,
  name: siteConfig.name,
  description: siteConfig.tagline,
  inLanguage: "en-US",
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${siteConfig.url}/#organization`,
  name: siteConfig.name,
  legalName: siteConfig.legalName,
  url: siteConfig.url,
  email: siteConfig.email,
  telephone: siteConfig.phone,
  logo: `${siteConfig.url}/brand/app-icon-512.png`,
  sameAs: siteConfig.googleBusinessUrl
    ? [...siteConfig.sameAs, siteConfig.googleBusinessUrl]
    : siteConfig.sameAs,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Seneca",
    addressRegion: "SC",
    // R-836: public ZIP confirmed by Ben 2026-12-19; no street address
    // (service-area business).
    postalCode: "29678",
    addressCountry: "US",
  },
  knowsAbout: knowledgeAreas,
  founder: {
    "@type": "Person",
    name: "Benjamin Sparks",
    jobTitle: "Senior Security Analyst and IT Consultant",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          id="theme-init"
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
        <script
          id="door-init"
          dangerouslySetInnerHTML={{ __html: doorInitScript }}
        />
        <style
          id="door-style"
          dangerouslySetInnerHTML={{ __html: doorInitStyle }}
        />
      </head>
      <body
        className={`${spaceGrotesk.variable} ${ibmPlexMono.variable} ${editorial.variable} min-h-screen antialiased`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:px-4 focus:py-2 focus:text-[var(--selection-text)]"
          style={{ backgroundColor: "var(--selection-bg)" }}
        >
          Skip to content
        </a>
        <JsonLd id="website-schema" data={websiteSchema} />
        <JsonLd id="organization-schema" data={organizationSchema} />
        <JsonLd id="local-business-schema" data={professionalServiceSchema} />
        <JsonLd id="founder-schema" data={founderPersonSchema} />
        {/* First-party Umami analytics: the script is proxied through this
            site's own worker (/analytics.js), so no third-party analytics
            endpoint is contacted. Renders only when the website id is set at
            build time — activation needs the id, the build var, and the
            worker's UMAMI_ORIGIN (Ben's tunnel for the public Umami host). */}
        {process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID && (
          <script
            src="/analytics.js"
            data-website-id={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
            data-domains={
              process.env.NEXT_PUBLIC_UMAMI_DOMAINS ??
              "www.nextgridit.com,nextgridit.com"
            }
            async
            defer
          />
        )}
        {process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID && <AnalyticsClicks />}
        <div className="relative z-10 flex flex-col min-h-screen">
          <Navbar />
          <SiteMotion />
          <SoftNavigationReset />
          <main id="main-content" className="flex-grow" tabIndex={-1}>
            {children}
          </main>
          <Footer2026 />
          <MobileStickyBar />
        </div>
      </body>
    </html>
  );
}
