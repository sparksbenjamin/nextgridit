import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight, IconArrowUpRight, IconShieldCheck } from "@tabler/icons-react";
import { JsonLd } from "@/components/content/JsonLd";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import "./aegis.css";
import { Breadcrumbs } from "@/components/content/Breadcrumbs";

// Aegis line overhaul, row E (2026-12-29): written from a blank page against
// the Aegis-WAF README at main f7401587 (v1.0.0 tag cross-checked for
// version labels), the safety map (fleet-ops/handoffs/aegis-safety-map-
// 2026-12-29.md, Review row D: PASS) and SEO's row C ruling. Claim rules:
// no "safe/secure/prevents/guarantees" without the named control and its
// limit; no "AI-powered"; test numbers exactly as the README states them.
// The rc1 walkthrough video, storyboard and rc1-era art are retired; the
// README's own graphics replace them.
const repo = "https://github.com/nextgridit-team/Aegis-WAF";
const docs = `${repo}/blob/main/docs`;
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

const refusals = [
  {
    title: "The agent endpoint is off until a person turns it on.",
    text: "There is no agent surface at all until an administrator enables it.",
  },
  {
    title: "Every key is scoped, expiring and tied to where it connects from.",
    text: "A key works only for its chosen applications, only until it expires, only from its allowed source addresses, and it can be revoked on the next request. A tighten_only key can only raise protections, never lower them.",
  },
  {
    title: "No untested protection change goes live.",
    text: "An agent cannot change rules, policies, applications, protection settings or feeds through MCP without a simulation receipt: a single-use pass, valid for two minutes, bound to the exact change and the configuration it was tested against.",
  },
  {
    title: "An agent key cannot mint authority.",
    text: "The agent-administration scope can revoke keys and toggle the endpoint, but cannot create keys or accounts, even with every scope.",
  },
  {
    title: "Every change is recorded.",
    text: "Tool calls, management operations, simulations, proposals and approvals all land in the audit log naming the key that did it; a failed audit write stops the action.",
  },
  {
    title: "A person can be the gate.",
    text: "With the Propose permission, an agent can stage a change — with its reason, its simulation result and a before/after difference — for a person to approve or reject in the console, and a Propose key cannot apply anything itself. Propose is newer than v1.0.0: it is in the newest build, not in the v1.0.0 release.",
  },
];

const notStops = [
  {
    title: "Enforce keys can still lower protections.",
    text: "Scopes grant whole management domains, not isolated safety: an Enforce key can remove protections and a Configuration key can change routing. Review what each key can reach.",
  },
  {
    title: "A passing simulation is not proof a change is safe.",
    text: "Previously allowed traffic is not verified legitimate traffic; the README says so plainly.",
  },
  {
    title: "Aegis is not anti-DDoS or a CDN.",
    text: "It does not protect against attacks big enough to fill your internet connection, and it is not a worldwide network that speeds up your site.",
  },
  {
    title: "No firewall catches everything.",
    text: "Keep your apps updated and use strong passwords too.",
  },
];

export default function AegisWafPage() {
  const breadcrumb = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
    { name: "Aegis WAF", path: "/products/aegis-waf/" },
  ];
  return (
    <div className="aegis-page">
      <JsonLd id="aegis-breadcrumb-schema" data={createBreadcrumbSchema(breadcrumb)} />
      <JsonLd
        id="aegis-software-schema"
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Aegis WAF",
          description,
          url: "https://www.nextgridit.com/products/aegis-waf/",
          sameAs: repo,
          applicationCategory: "SecurityApplication",
          operatingSystem: "Linux",
          license: `${repo}/blob/main/LICENSE`,
          author: {
            "@type": "Organization",
            name: "nextgridit-team",
            url: "https://github.com/nextgridit-team",
          },
          image: "https://www.nextgridit.com/aegis/social.png",
        }}
      />
      <section className="aegis-hero">
        <div className="site-shell">
          <Breadcrumbs items={breadcrumb} />
          <div className="aegis-product-line">
            <span className="aegis-wordmark">
              <IconShieldCheck size={30} aria-hidden="true" />
              Aegis<span>WAF</span>
            </span>
            <span className="aegis-byline">Open source from NextGridIT</span>
          </div>
          <div className="aegis-hero-grid">
            <div>
              <p className="aegis-kicker">
                v1.0.0 · free, open source (AGPL-3.0)
              </p>
              <h1>Aegis WAF.</h1>
              <p className="aegis-hero-lede">
                Aegis stands between the internet and the websites and apps
                you run yourself. Visitors get in. Attacks are stopped.
              </p>
              <p className="theme-copy max-w-prose">
                Free, open source, self-hosted — and if you let an AI agent
                help run it, the limits are enforced by the tool, not asked
                for in the prompt. Agent keys are scoped and expiring, no
                protection change goes live untested, and every change is
                recorded. AI is optional: Aegis works fully without it, and
                has none built in.
              </p>
              <div className="aegis-actions">
                <a href="#get-started" className="aegis-primary">
                  Get started
                  <IconArrowRight size={18} aria-hidden="true" />
                </a>
                <a href={repo} className="aegis-secondary">
                  <IconShieldCheck size={19} aria-hidden="true" />
                  Explore on GitHub
                  <IconArrowUpRight size={18} aria-hidden="true" />
                </a>
              </div>
            </div>
            <figure className="aegis-hero-figure">
              <picture>
                <source
                  media="(prefers-color-scheme: dark)"
                  srcSet="/aegis/readme-banner-dark.png"
                />
                <img
                  src="/aegis/readme-banner-light.png"
                  alt="Aegis WAF banner graphic: the firewall standing between the internet and your applications, checking every request before it is forwarded."
                  width={880}
                  height={495}
                />
              </picture>
              <figcaption>
                The project&rsquo;s own README graphic.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <div className="site-shell">
        <section className="detail-section" id="what-it-is">
          <p className="eyebrow mb-3">What it is</p>
          <h2>A guard at the door.</h2>
          <p className="theme-copy max-w-prose">
            If you run something at home or at work that people can open in a
            browser — a photo library, a shop, a company tool — strangers will
            test it for weak spots, and most of them are automated programs
            that never stop trying. A web application firewall is the guard at
            the door: it looks at every request before your app sees it, and
            turns away the ones that look like an attack.
          </p>
          <p className="theme-copy max-w-prose">
            Aegis checks requests with the well-known OWASP attack rules plus
            any you add, decides who gets in (by country or address, or a
            sign-in gate), slows floods and bots, takes care of HTTPS
            certificates for you, and shows what happened in a live view. It
            runs as two containers — Aegis and PostgreSQL — on your own
            machine, and you manage it in your browser.
          </p>
        </section>

        <section className="detail-section" id="what-it-refuses">
          <p className="eyebrow mb-3">What the tool refuses</p>
          <h2>The prompt asks. Aegis refuses.</h2>
          <p className="theme-copy max-w-prose">
            An AI agent with a prompt is asked to behave. Aegis WAF holds the
            limits itself, so the limits hold whatever the prompt says:
          </p>
          <div className="related-grid">
            {refusals.map((item) => (
              <article className="related-link" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
          <p className="theme-copy max-w-prose mt-6">
            There is no AI inside Aegis. No model, no inference, nothing in
            the request path — you choose your own agent, and Aegis decides
            what it is allowed to do.
          </p>
        </section>

        <section className="detail-section" id="how-that-works">
          <p className="eyebrow mb-3">How that works</p>
          <h2>Keys, scopes and the simulation gate.</h2>
          <p className="theme-copy max-w-prose">
            Agents connect through an optional MCP endpoint on the management
            listener. You create a named key, choose its source addresses,
            scopes and expiry, and hand it to your agent. Permissions come in
            tiers — read only, evidence, draft, enforce, configuration,
            certificates — and a key bounded to certain applications cannot
            touch the others. When the agent wants a protection change, it
            must first call the offline simulation, which replays recorded
            traffic against the exact change and reports what would newly be
            blocked or allowed; only then can it submit the change, with the
            receipt. The simulation sends nothing upstream and stores no
            request bodies.
          </p>
          <a className="text-link mt-5" href={`${docs}/agent-access.md`}>
            Read the agent access documentation
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
        </section>

        <section className="detail-section" id="what-it-does-not-stop">
          <p className="eyebrow mb-3">What it does not stop</p>
          <h2>Stated plainly.</h2>
          <div className="related-grid">
            {notStops.map((item) => (
              <article className="related-link" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="detail-section" id="get-started">
          <p className="eyebrow mb-3">How to start</p>
          <h2>One line in a terminal.</h2>
          <p className="theme-copy max-w-prose">
            With Docker on the machine, this installs Aegis:
          </p>
          <pre>
            <code>
              curl -fsSL https://raw.githubusercontent.com/nextgridit-team/Aegis-WAF/main/install.sh | sh
            </code>
          </pre>
          <p className="theme-copy max-w-prose">
            It checks your computer and ports, downloads one version, creates
            the keys, starts Aegis and shows the dashboard address and setup
            code. Read the script first. The same installer can target a
            Kubernetes, OKD or OpenShift cluster — new and experimental — and
            64-bit ARM (Raspberry Pi 4/5, Apple-silicon Macs) is also
            experimental. The dashboard is never published on a public
            address; never put it on the public internet.
          </p>
          <p className="theme-copy max-w-prose">
            Then: add a certificate, add your app, point its DNS at Aegis,
            and watch before you block — new apps start by watching so you
            can catch false alarms before anything is stopped.
          </p>
          <figure className="aegis-flow-figure">
            <picture>
              <source
                media="(prefers-color-scheme: dark)"
                srcSet="/aegis/request-path-dark.png"
              />
              <img
                src="/aegis/request-path-light.png"
                alt="A visitor and an attacker both reach Aegis, which checks that the request is valid, that the visitor is allowed in, the request rate, known attack patterns and your own rules. The visitor reaches your application. The attacker is blocked, and the reason is logged."
                width={960}
                height={540}
                loading="lazy"
              />
            </picture>
            <figcaption>
              The README&rsquo;s request-path graphic.
            </figcaption>
          </figure>
          <figure className="aegis-flow-figure">
            <picture>
              <source
                media="(prefers-color-scheme: dark)"
                srcSet="/aegis/states-dark.png"
              />
              <img
                src="/aegis/states-light.png"
                alt="A request can be allowed, blocked, challenged or unroutable; each state is shown with what the firewall checked and what it recorded."
                width={960}
                height={540}
                loading="lazy"
              />
            </picture>
            <figcaption>
              The README&rsquo;s request-states graphic.
            </figcaption>
          </figure>
          <figure className="aegis-flow-figure">
            <img
              src="/aegis/live-page-light.png"
              alt="The Aegis live page: a clear message about what is happening now, a world map of where traffic comes from, and the apps it reaches."
              width={960}
              loading="lazy"
            />
            <figcaption>
              The live page, with made-up traffic.
            </figcaption>
          </figure>
        </section>

        <section className="detail-section" id="how-well-it-works">
          <p className="eyebrow mb-3">Published results, including the miss</p>
          <h2>How well it works.</h2>
          <p className="theme-copy max-w-prose">
            We publish our test results, including where we fall short. With
            default protection, tested December 28, 2026 with GoTestWAF and
            our own set of everyday requests:
          </p>
          <ul className="check-list">
            <li>
              Attacks stopped: 674 of 675 (99.9%). Goal: 90% or more.
            </li>
            <li>
              Harmless tests stopped by mistake: 7 of 141 (5.0%). Goal: 5% or
              less.
            </li>
            <li>
              Everyday requests stopped by mistake: 41 of 1,247 (3.3%). Goal:
              3% or less — not met yet.
            </li>
          </ul>
          <p className="theme-copy max-w-prose">
            About 3 in 100 everyday requests in our test were stopped by
            mistake. That is why new apps start by watching. In our October
            25, 2026 test on one PC, a small request took 1.03 ms straight to
            the app, 1.22 ms through Aegis with no attack rules, and 1.47 ms
            with attack rules on. These are results from a lab, not a
            promise; real attackers are harder to stop.
          </p>
          <figure className="aegis-flow-figure">
            <picture>
              <source
                media="(prefers-color-scheme: dark)"
                srcSet="/aegis/results-dark.png"
              />
              <img
                src="/aegis/results-light.png"
                alt="Measured protection results: 674 of 675 attacks stopped (99.9%) against a 90% goal; 7 of 141 harmless tests stopped (5.0%) against a 5% goal; 41 of 1,247 everyday requests stopped (3.3%) against a 3% goal, not met."
                width={960}
                height={540}
                loading="lazy"
              />
            </picture>
            <figcaption>
              The README&rsquo;s results graphic — the same numbers, goals and
              dates.
            </figcaption>
          </figure>
          <figure className="aegis-flow-figure">
            <picture>
              <source
                media="(prefers-color-scheme: dark)"
                srcSet="/aegis/speed-dark.png"
              />
              <img
                src="/aegis/speed-light.png"
                alt="Measured latency on one PC, October 25, 2026: 1.03 ms straight to the app, 1.22 ms through Aegis with no attack rules, 1.47 ms with attack rules on."
                width={960}
                height={540}
                loading="lazy"
              />
            </picture>
            <figcaption>
              The README&rsquo;s speed graphic.
            </figcaption>
          </figure>
        </section>

        <section className="detail-section" id="where-it-stands">
          <p className="eyebrow mb-3">Where it stands</p>
          <h2>Young, released, and honest about it.</h2>
          <p className="theme-copy max-w-prose">
            Aegis is young and under active development. Version 1.0 is
            released — v1.0.0 is the finished release — but the newest build
            keeps changing. For something you rely on, choose the stable or a
            fixed version; before you update, make a backup and read the
            release notes. Aegis never updates itself.
          </p>
        </section>

        <section className="detail-section" id="licence">
          <p className="eyebrow mb-3">Licence</p>
          <h2>Free and open source, AGPL v3.0.</h2>
          <p className="theme-copy max-w-prose">
            Aegis is free and open source under the GNU AGPL v3.0: use it
            freely at home or at work for as many applications as you like;
            keep the credit notice; share your changes when you distribute or
            offer a modified version over a network. Community rules and the
            agent skill are MIT, and earlier versions published under MIT stay
            MIT.
          </p>
          <a className="text-link mt-5" href={`${repo}/blob/main/LICENSE`}>
            Read the licence
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
        </section>

        <section className="detail-section" id="agent-tools">
          <p className="eyebrow mb-3">One offer</p>
          <h2>Built your own agent tools?</h2>
          <p className="theme-copy max-w-prose">
            Want them checked? The{" "}
            <Link
              className="text-link"
              href="/services/ai-security/#mcp-server-security-review"
            >
              MCP Server Security Review
            </Link>{" "}
            checks one MCP server or agent API — access and credentials, tool
            permissions, input handling, prompt-injection paths and logging.
          </p>
        </section>

        <section className="detail-section" id="paid-setup">
          <p className="eyebrow mb-3">Paid setup</p>
          <h2>Want someone to set it up for you?</h2>
          <p className="theme-copy max-w-prose">
            NextGridIT, the company behind Aegis, does that as paid work.{" "}
            <Link className="text-link" href="/contact/#brief">
              Tell us what you need
              <IconArrowRight size={17} aria-hidden="true" />
            </Link>
          </p>
        </section>

        <section className="detail-section">
          <h2>See how this kind of work is written up.</h2>
          <p className="theme-copy max-w-prose">
            See how application-edge work like this is written up in the{" "}
            <Link href="/case-studies/" className="text-link">
              sanitized case studies
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
