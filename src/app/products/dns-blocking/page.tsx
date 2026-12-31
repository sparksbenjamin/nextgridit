import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconBrandGithub,
  IconInfoCircle,
} from "@tabler/icons-react";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { BandFacts } from "@/components/site-style/BandFacts";
import { ProjectCTA } from "@/components/content/ProjectCTA";
import { ProductDirectory } from "@/components/content/ProductDirectory";
import { ProductVideo } from "@/components/content/ProductVideo";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";
import { Breadcrumbs } from "@/components/content/Breadcrumbs";
import { ProductCode } from "@/components/products/ProductCode";

const repo = "https://github.com/nextgridit-team/DNS_Blocking";
const readme = `${repo}#start-here`;
const raw = (path: string) =>
  `https://raw.githubusercontent.com/nextgridit-team/DNS_Blocking/main/${path}`;

const profiles = [
  {
    name: "Home Safe",
    best: "Most home networks. The recommended starting point.",
    path: "services/recommended/home_safe.txt",
  },
  {
    name: "Family",
    best: "Shared devices and networks that need a stricter baseline.",
    path: "services/recommended/family.txt",
  },
  {
    name: "Aggressive",
    best: "Lock-it-down hosts. Expect more breakage; step down if needed.",
    path: "services/recommended/aggressive.txt",
  },
  {
    name: "Security",
    best: "Exact-host phishing and malware blocking.",
    path: "security/recommended/security.txt",
  },
  {
    name: "Security RPZ",
    best: "Unbound and other RPZ-capable resolvers.",
    path: "rpz/recommended/security.rpz",
  },
];

export const metadata: Metadata = createMetadata({
  title: "DNS Blocking — Feeds for Your Existing Resolver",
  description:
    "Generated hosts, exact-host security and RPZ feeds you point an existing resolver at — Pi-hole, AdGuard Home, Unbound or NextDNS. A feed is not a DNS server.",
  path: "/products/dns-blocking/",
});

export default function DnsBlockingPage() {
  const breadcrumb = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
    { name: "DNS Blocking", path: "/products/dns-blocking/" },
  ];
  const breadcrumbSchema = createBreadcrumbSchema(breadcrumb);
  const pageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "DNS Blocking — Feeds for Your Existing Resolver",
    description:
      "Generated host, exact-host security and RPZ feeds for existing DNS resolvers, published as continuously updated files.",
    url: `${siteConfig.url}/products/dns-blocking/`,
  };

  return (
    <>
      <OpeningBand
        eyebrow="Feeds · continuously updated"
        title="DNS Blocking."
        headline="Blocklist feeds for the resolver you already run — not another resolver."
        breadcrumb={<Breadcrumbs items={breadcrumb} />}
        drawing={<BandFacts rows={[["What it is", "Blocklist feeds"], ["Works with", "Pi-hole, AdGuard Home, Unbound or NextDNS"]]} />}
      >
          <div className="style-band-actions">
        <a
                  className="style-button style-button-primary"
                  href={readme}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <IconBrandGithub size={18} aria-hidden="true" />
                  Read the feed README
                </a>
                <Link href="/products/" className="text-link">
                  All NextGridIT products
                  <IconArrowRight size={17} aria-hidden="true" />
                </Link>
          </div>
        </OpeningBand>
    <div className="page-shell container">
      <JsonLd id="dns-blocking-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="dns-blocking-page-schema" data={pageSchema} />

      <section className="detail-section">
        <h2>A feed is not a DNS server.</h2>
        <p className="theme-copy max-w-prose">
          This project publishes files. It does not answer DNS queries, and it
          has no console to log into. Your resolver — Pi-hole, AdGuard Home,
          Unbound, NextDNS, or another product that accepts a hosts or RPZ file
          — fetches a feed, applies it, and enforces the result. You keep
          operating the resolver; this project keeps the lists generated.
        </p>
        <p className="theme-copy max-w-prose mt-4">
          The repository ships standard hosts-style lists, exact-host security
          feeds, Unbound-ready RPZ zone files, and optional hardening layers
          that are deliberately kept out of the default profiles.
        </p>
        <figure className="product-diagram">
          <img
            src="/media/products/dns-blocking/subscription-flow.svg"
            alt="How a feed reaches a resolver: the daily publisher builds and validates the lists, stable raw URLs serve the latest build or a pinned one, a resolver such as Pi-hole, AdGuard Home or Unbound subscribes, and rollback means pinning the previous build or removing the URL and refreshing."
            width={860}
            height={470}
            loading="lazy"
          />
          <figcaption>
            Subscription and rollback flow. The public guide carries the same
            diagram with a written text alternative.
          </figcaption>
        </figure>
      </section>
      <section className="detail-section">
        <h2>Watch the 21-second walkthrough.</h2>
        <ProductVideo
          src="/media/products/dns-blocking/walkthrough.mp4"
          poster="/media/products/dns-blocking/poster.png"
          captions="/media/products/dns-blocking/walkthrough.vtt"
          width={1024}
          height={600}
          label="21-second narrated terminal walkthrough of feed selection, verification and rollback"
          description={
            <>
              Lenore walks through a recorded shell session. Read the build date,
              add the feed URL, check a hostname, and roll back. Every hostname in it is a reserved{" "}
              <code>example.*</code> name, and every request is read-only.
            </>
          }
          transcript={[
            {
              time: "0:00",
              text: "Start with the feed’s build date.",
            },
            {
              time: "0:03",
              text: "Add its address to your DNS filter.",
            },
            {
              time: "0:06",
              text: "Check the downloaded list for the hostname you want to block.",
            },
            {
              time: "0:11",
              text: "Pin a revision to keep an exact copy.",
            },
            {
              time: "0:16",
              text: "To roll back, remove the subscription and refresh your filter.",
            },
          ]}
        />
        <h3 className="mt-8">The three-step path.</h3>
        <p className="theme-copy max-w-prose mb-4">
          The same task, as text, from the public guide&apos;s Quick Start:
        </p>
        <ol className="plain-list">
          <li>
            Pick one recommended profile URL. Every feed lives under the same
            stable base, so only the path changes between profiles.
          </li>
          <li>
            Paste it into one client: Pi-hole under Settings → Lists (v6) or
            Group Management → Adlists (v5), AdGuard Home under Filters → DNS
            blocklists, or Unbound as an RPZ{" "}
            <code>zone</code> line.
          </li>
          <li>
            Refresh the client&rsquo;s list data — update gravity in Pi-hole,
            update filters in AdGuard Home, or reload the zone in Unbound —
            so the new entries are actually being served.
          </li>
          <li>
            Confirm it arrived: fetch the URL and read the build date in the
            header, then count the <code>0.0.0.0</code> entries you are actually
            serving.
          </li>
        </ol>
        <p className="form-note">
          Nothing in the guide writes to your resolver, and no step needs write
          access to the repository.
        </p>
      </section>
      <section className="detail-section" id="profiles">
        <h2>Choose one profile to start.</h2>
        <p className="theme-copy max-w-prose mb-6">
          Start with one recommended profile, not ten category feeds. Each
          profile has a raw URL you paste into your resolver.
        </p>
        <div className="resource-grid">
          {profiles.map((profile) => (
            <article key={profile.name} className="related-link">
              <h3>{profile.name}</h3>
              <p>{profile.best}</p>
              <a
                className="text-link"
                href={raw(profile.path)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open the raw feed
                <IconArrowUpRight size={16} aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
        <p className="form-note">
          The raw URL is the subscription address. The repository file page is
          for reading; point the resolver at the raw host.
        </p>
      </section>
      <section className="detail-section">
        <h2>Check the raw format before you subscribe.</h2>
                  <p className="theme-copy max-w-prose mb-4">
          The hosts-style profiles — Home Safe, Family, and Aggressive — use one
          blocked name per line, prefixed with <code>0.0.0.0</code>, and their
          header says an entry covers the domain rather than its subdomains.
          The security profiles serve a different header, one that names{" "}
          <code>hostname</code> and preserves exact hostnames, so no single
          header describes every file.</p>
      <p className="theme-copy max-w-prose mb-4">
        Open the raw URL in a browser first: if
          the first lines do not match the format for that profile, you are
          looking at the wrong file for your resolver.
        </p>
        <ProductCode>
          <code>{`# Format: Hosts file (0.0.0.0 domain.com) - blocks the domain, not its subdomains
0.0.0.0 example-one.test
0.0.0.0 example-two.test`}</code>
        </ProductCode>
        <p className="theme-copy max-w-prose mt-4">
          The RPZ profile uses zone-file syntax instead and belongs only in a
          resolver with RPZ support. The security feeds are exact-host lists, so
          they do not block every subdomain of a listed domain.
        </p>
      </section>
      <section className="detail-section">
        <h2>Undoing a subscription.</h2>
        <ol className="plain-list">
          <li>
            Remove the feed URL from the resolver&apos;s blocklist settings.
          </li>
          <li>
            Refresh the resolver&apos;s blocklist data — run gravity in
            Pi-hole, update filters in AdGuard Home, or reload the zone in
            Unbound, depending on what you run.
          </li>
          <li>
            Confirm that the name you expected to be blocked now resolves
            again. Nothing else on the network is changed by the subscription.
          </li>
        </ol>
      </section>
      <section className="detail-section">
        <h2>False positives are possible.</h2>
        <div className="product-aside">
          <IconInfoCircle size={22} stroke={1.5} aria-hidden="true" />
          <p>
            Any blocklist can match a name you need. The repository&apos;s
            guidance is to start with one profile and move down a level if
            something breaks: Aggressive, then Family, then Home Safe. The
            published quality reports describe a single generation run; they are
            not a coverage guarantee, an SLA, or a promise that a name will
            never be listed.
          </p>
        </div>
        <p className="theme-copy max-w-prose mt-4">
          Domain additions and removals go through a pull request against the
          source configuration, with ownership and scope reviewed before the
          generated files are rebuilt.
        </p>
        <a
          className="text-link"
          href={`${repo}#request-a-domain-addition`}
          target="_blank"
          rel="noopener noreferrer"
        >
          How to request a domain change
          <IconArrowUpRight size={17} aria-hidden="true" />
        </a>
        <p className="theme-copy max-w-prose mt-4">
          See how enforcement work like this is written up in the{" "}
          <Link href="/case-studies/" className="text-link">
            sanitized case studies
          </Link>
          .
        </p>
      </section>
      <section className="detail-section">
        <h2>Related product.</h2>
        <p className="theme-copy max-w-prose">
          These feeds need a resolver to enforce them. Aegis DNS is our own
          self-hosted resolver, still in development with its source public on
          the default branch — a different piece of the same problem.
        </p>
        <Link href="/products/aegis-dns/" className="text-link">
          Explore Aegis DNS
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
      <section className="detail-section">
        <h2>All product pages.</h2>
        <ProductDirectory current="/products/dns-blocking/" />
      </section>

      <ProjectCTA title="Ready to apply these feeds to your own resolver?" />
    </div>
    </>
  );
}
