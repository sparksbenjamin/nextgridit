import { JsonLd } from "@/components/content/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconBrandGithub,
  IconInfoCircle,
  IconMail,
} from "@tabler/icons-react";
import { FlowSteps } from "@/components/content/FlowSteps";
import { InPageJumpLink } from "@/components/content/InPageJumpLink";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { BandFacts } from "@/components/site-style/BandFacts";
import { ProductDirectory } from "@/components/content/ProductDirectory";
import { ProductVideo } from "@/components/content/ProductVideo";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-data";
import { Breadcrumbs } from "@/components/content/Breadcrumbs";
import { ProductCode } from "@/components/products/ProductCode";

const repo = "https://github.com/nextgridit-team/Aegis-DNS";
const guide = `${repo}/blob/main/README.md`;
const pullRequest = `${repo}/pull/1`;
const exampleConfig = `${repo}/blob/main/examples/local-demo/config.json`;
const restProofRevision = "7cb96f0e1b219ee8ae50b17585d8813cb9e81360";
const restProof = `${repo}/blob/${restProofRevision}/test/acceptance/authorised_agent_test.go`;

const flow = [
  {
    title: "A question arrives",
    text: "A client sends a DNS question to the resolver over UDP or TCP.",
  },
  {
    title: "The local policy decides",
    text: "The question is checked against a local policy snapshot. A matching block rule answers immediately.",
  },
  {
    title: "Two outcomes",
    text: "A blocked name receives NXDOMAIN. A permitted name follows the configured upstream route.",
  },
  {
    title: "The answer returns",
    text: "The client receives either the local block response or the upstream answer. No policy service is consulted per query.",
  },
];

const observed = [
  "ok.test over UDP returned NOERROR with an A record of 192.0.2.7 from the synthetic upstream.",
  "blocked.test over UDP returned NXDOMAIN from the local policy.",
  "The same two queries returned the same results over TCP.",
  "The names, addresses and upstream are synthetic fixtures; the resolver was bound to a loopback test port.",
];

// One pair of constants for metadata and JSON-LD so the discovery surfaces
// cannot drift from each other.
const pageTitle = "Aegis DNS — Self-Hosted DNS Firewall in Development";
const pageDescription =
  "Aegis DNS is a self-hosted DNS firewall in development, aimed at agent-operated defense in depth. The source is public on the default branch with docs, examples and deploy manifests; a public REST acceptance test verifies scoped apply, observe and reverse, while the management API and MCP surface ship in main as development artifacts.";

const pageMetaDescription =
  "Aegis DNS is a self-hosted DNS firewall in development for agent-operated defense in depth: source public, plus a REST test of scoped apply, observe, reverse.";

export const metadata: Metadata = createMetadata({
  title: pageTitle,
  description: pageMetaDescription,
  path: "/products/aegis-dns/",
});

export default function AegisDnsPage() {
  const breadcrumb = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products/" },
    { name: "Aegis DNS", path: "/products/aegis-dns/" },
  ];
  const breadcrumbSchema = createBreadcrumbSchema(breadcrumb);
  const pageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: pageTitle,
    description: pageDescription,
    url: `${siteConfig.url}/products/aegis-dns/`,
  };

  return (
    <>
      <OpeningBand
        eyebrow="In development · source public"
        title="Aegis DNS firewall."
        headline="A self-hosted DNS firewall in development: a resolver that answers permitted names and refuses blocked ones — the limits are in the tool, not the prompt."
        breadcrumb={<Breadcrumbs items={breadcrumb} />}
        drawing={<BandFacts rows={[["Status", "In development"], ["Source", "Public"], ["Supported release", "None yet"]]} />}
      >
          <div className="style-band-actions">
        <a
                  className="style-button style-button-primary"
                  href={guide}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <IconBrandGithub size={18} aria-hidden="true" />
                  Read the reviewed guide
                </a>
                <a className="text-link" href="#where-it-stands">
                  See the development status
                  <IconArrowRight size={17} aria-hidden="true" />
                </a>
                <a
                  className="text-link"
                  href={`mailto:${siteConfig.email}?subject=${encodeURIComponent(
                    "Tell me when Aegis DNS ships",
                  )}`}
                >
                  <IconMail size={17} aria-hidden="true" />
                  Ask to be told when it ships
                </a>
                <Link className="text-link" href="/contact/#brief">
                  Contact NextGridIT
                  <IconArrowRight size={17} aria-hidden="true" />
                </Link>
          </div>
        </OpeningBand>
    <div className="page-shell container">
      <JsonLd id="aegis-dns-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="aegis-dns-page-schema" data={pageSchema} />

      <section className="detail-section">
        <p className="product-status">
          Status: In development · source public. There is no version tag and
          no supported release. main is public, CI publishes commit-tagged
          development images for the resolver and management planes, and the
          local demo builds its own isolated fixture — development artifacts,
          not a supported release.
        </p>
        <h2>Contain a domain, verify it, reverse it.</h2>
                  <p className="theme-copy max-w-prose">
          The evaluator&apos;s path is a scoped policy change: contain one
          domain, confirm the answer, and reverse the change if the indicator
          was wrong. The public REST acceptance test below exercises that loop
          through the authenticated management API, with the tested result and
          its limit stated plainly.</p>
      <p className="theme-copy max-w-prose">
        Automated threats compress response time;
          programmable controls can shorten the path from decision to
          enforcement.
        </p>
        <FlowSteps
          label="A scoped DNS policy change: contain, verify, reverse"
          steps={[
            {
              title: "An indicator is identified",
              text: "An analyst or a feed identifies a domain that should stop resolving.",
            },
            {
              title: "A scoped block is requested",
              text: "The path is a narrow policy change — one indicator, one scope — through the authenticated management API.",
            },
            {
              title: "The answer is verified",
              text: "A query for the affected name confirms the block answers locally, and permitted names still resolve.",
            },
            {
              title: "A mistake can be rolled back",
              text: "The same scoped change is deleted and republished; the affected name resolves again and the change is recorded.",
            },
          ]}
        />
        <div className="product-actions">
          <a
            className="text-link"
            href={restProof}
            target="_blank"
            rel="noopener noreferrer"
          >
            Read the public REST test at revision{" "}
            {restProofRevision.slice(0, 7)}
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
          <a
            className="text-link"
            href={guide}
            target="_blank"
            rel="noopener noreferrer"
          >
            Read the operator guide
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
        <div className="product-aside">
          <IconInfoCircle size={22} stroke={1.5} aria-hidden="true" />
          <p>
            The REST test proves the loop with a programmatic client. The
            management API and MCP surface ship in main as development
            artifacts, but this test does not prove an agent choosing an
            indicator and driving the API on its own. This page does not promise
            a measured response time or a turnkey workflow.
          </p>
        </div>
        <h2 className="mt-10" id="what-it-is">What it is.</h2>
                  <p className="theme-copy max-w-prose">
          Aegis DNS is a DNS threat detection, intelligence and response
          platform in development. What runs today is the layer underneath
          that aim: a self-hosted DNS firewall — a resolver answering
          permitted names from an upstream and refusing blocked ones, driven
          from policy snapshots you can change at runtime through a REST API
          or MCP server.</p>
      <p className="theme-copy max-w-prose">
        It runs as a container, keeps working while its
          management surface is down, and records every change in an audit
          chain you can verify. It is not a SIEM, a case manager or a general
          log store.
        </p>
      </section>
      <section className="detail-section">
        <h2>How a question travels.</h2>
        <FlowSteps label="How a DNS question is answered by Aegis DNS" steps={flow} />
        <p className="theme-copy max-w-prose mt-4">
          To run both outcomes yourself, use the{" "}
          <InPageJumpLink className="text-link" href="#quick-start">
            developer quick start
          </InPageJumpLink>
          .
        </p>
      </section>
      <section className="detail-section">
        <h2>The synthetic test, on video.</h2>
        <ProductVideo
          src="/media/products/aegis-dns/walkthrough.mp4"
          poster="/media/products/aegis-dns/poster.png"
          captions="/media/products/aegis-dns/walkthrough.vtt"
          width={1280}
          height={720}
          label="20-second narrated walkthrough of a synthetic Aegis DNS deployment test"
          description={
            <>
              Twenty seconds of terminal output from the synthetic deployment
              test at revision <code>73fd772</code>: one permitted name and one
              blocked name, each queried over UDP and TCP. Synthetic names and a
              loopback-only fixture — this is not production traffic. The demo
              verifies DNS blocking and allowing only; it is not an end-to-end
              agent integration.
            </>
          }
          transcript={[
            {
              time: "0:00",
              text: "Over UDP, the first name resolves to the test address.",
            },
            {
              time: "0:05",
              text: "A local rule blocks the second name.",
            },
            {
              time: "0:10",
              text: "Switch to TCP. The allowed name still resolves.",
            },
            {
              time: "0:15",
              text: "The same rule blocks the second name on both transports.",
            },
          ]}
        />
        <h3 className="mt-8">What the test showed.</h3>
        <ul className="check-list">
          {observed.map((item) => (
            <li key={item}>
              <IconArrowRight size={18} aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="detail-section" id="tested-capabilities">
        <h2>What the isolated REST test demonstrated.</h2>
        <p className="theme-copy max-w-prose">
          The public acceptance test applied a scoped block for a synthetic
          domain, confirmed the blocked answer while a control name still
          resolved over UDP and TCP, checked the audit record, then reversed the
          change and confirmed resolution returned. Requests outside the
          client&apos;s scope were refused without changing policy. It ran on a
          disposable, network-isolated deployment.
        </p>
        <div className="product-aside">
          <IconInfoCircle size={22} stroke={1.5} aria-hidden="true" />
          <p>
            This proves the scoped REST loop with a programmatic client. The
            management API and MCP surface ship in main as development
            artifacts, but this test does not prove an agent choosing an
            indicator on its own. No response time or turnkey outcome is
            promised.
          </p>
        </div>
        <div className="product-actions">
          <a
            className="text-link"
            href={guide}
            target="_blank"
            rel="noopener noreferrer"
          >
            Read the operator guide
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
          <a
            className="text-link"
            href={restProof}
            target="_blank"
            rel="noopener noreferrer"
          >
            Read the exact test at revision {restProofRevision.slice(0, 7)}
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
      </section>
      <section className="detail-section" id="quick-start">
        <h2>Run the local demo.</h2>
        <p className="theme-copy max-w-prose">
          The public repository&apos;s local example builds its own isolated
          fixture: one rule and a synthetic upstream, bound to{" "}
          <code>127.0.0.1</code> on port <code>15353</code>, so it does not
          answer queries from your network or change your device&apos;s DNS
          settings. It is a development build from <code>main</code>; there is
          no version tag and no supported release.
        </p>
        <ProductCode>
          <code>{`git clone --branch main https://github.com/nextgridit-team/Aegis-DNS.git
cd Aegis-DNS
docker compose -f examples/local-demo/compose.yaml up --build -d

# The permitted name is answered by the synthetic upstream.
dig @127.0.0.1 -p 15353 ok.test A +short

# The blocked name is refused locally with NXDOMAIN.
dig @127.0.0.1 -p 15353 blocked.test A +noall +comments

# Tear the fixture down when you are done.
docker compose -f examples/local-demo/compose.yaml down`}</code>
        </ProductCode>
        <p className="theme-copy max-w-prose">
          You should see <code>192.0.2.7</code> for <code>ok.test</code> and{" "}
          <code>status: NXDOMAIN</code> for <code>blocked.test</code>. Append{" "}
          <code>+tcp</code> to either query to check the TCP listener. The
          acceptance test in the repository covers the scoped policy change and
          its reversal; this demo proves the blocking and allowing paths.
        </p>
        <div className="product-actions">
          <a
            className="text-link"
            href={`${guide}#quick-start`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Read the repository quick start
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
      </section>
      <section className="detail-section" id="what-it-refuses">
        <p className="eyebrow mb-3">What the tool refuses</p>
        <h2>The prompt asks. Aegis refuses.</h2>
        <div className="resource-grid">
          {[
            {
              title: "Credentials are scoped, and scopes do not imply each other beyond the stated chain.",
              text: "A session can call only the tools its credential's scopes allow: admin implies respond implies read; evidence implies nothing, not even read. An out-of-scope call is refused with the scope it needs.",
            },
            {
              title: "The creator of a permanent block cannot activate it.",
              text: "A permanent enforce policy created by an agent arrives as pending_approval; a second, distinct admin approves it, and the approval compiles the new policy generation.",
            },
            {
              title: "Temporary blocks follow different rules — time is their limit.",
              text: "A respond-scoped credential can apply a temporary policy that carries a time-to-live and an incident id and expires on its own, without the second-admin approval a permanent policy needs.",
            },
            {
              title: "A responder cannot roll back.",
              text: "A read+respond credential is not even offered the revert operation, and direct rollback calls are refused: rollback is admin-only, and an admin revert can itself be refused by policy while a stored policy would re-apply the rule.",
            },
          ].map((item) => (
            <article key={item.title} className="related-link">
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="detail-section" id="what-it-does-not-stop">
        <p className="eyebrow mb-3">What it does not stop</p>
        <h2>Stated plainly.</h2>
        <ul className="plain-list">
          <li>
            Detection is in the management plane. Nothing on the answer path
            waits for it.
          </li>
          <li>
            It is a working demonstration, not a production sign-off. No
            independent security review, no load test beyond synthetic
            fixtures, no multi-node or HA behaviour, no real-upstream
            behaviour beyond the shipped stub.
          </li>
          <li>
            In development: the wider detection platform (findings, response,
            agent-native operation) is planned in tracked milestones, not
            built.
          </li>
        </ul>
      </section>
      <section className="detail-section" id="where-it-stands">
        <p className="eyebrow mb-3">Where it stands</p>
        <h2>In development, source public.</h2>
        <p className="theme-copy max-w-prose">
          Published images build from tested changes on main; upgrades apply
          the schema step on start, refuse a store written by a newer
          release, and the only rollback is the backup taken before
          upgrading.
        </p>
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
      <section className="detail-section">
        <h2>What is public, and what is not.</h2>
        <ul className="plain-list">
          <li>
            The source is public on the default branch, with documentation,
            examples and deploy manifests alongside the resolver. There is no
            release.
          </li>
          <li>
            The reviewed guide documents the intended behaviour and the
            synthetic test path.
          </li>
          <li>
            There is no tagged or supported release and no date for one. CI
            publishes commit-tagged development images for the resolver and
            management planes; they are development artifacts, not a supported
            release.
          </li>
          <li>
            The management API is exercised by the public acceptance test at
            revision 7cb96f0e; it is not a released interface. The management API
            and MCP surface ship in main as development artifacts, and this page
            does not promise a management console or live monitoring.
          </li>
        </ul>
        <div className="product-actions">
          <a
            className="text-link"
            href={pullRequest}
            target="_blank"
            rel="noopener noreferrer"
          >
            Review the merged pull request #1
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
          <a
            className="text-link"
            href={exampleConfig}
            target="_blank"
            rel="noopener noreferrer"
          >
            Review the example configuration
            <IconArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
        <p className="theme-copy max-w-prose mt-4">
          See how a scoped policy change like this is written up in the{" "}
          <Link href="/case-studies/" className="text-link">
            sanitized case studies
          </Link>.
        </p>
      </section>
      <section className="detail-section">
        <h2>Independent layers, not one platform.</h2>
        <p className="theme-copy max-w-prose mb-4">
          Aegis DNS is one layer. Aegis WAF checks requests before they reach an
          application, Aegis SSH-MCP scopes commands on a host, and Aegis
          API-MCP scopes HTTP operations an agent may call. Each is
          independently adoptable, each keeps its own log, and there is no
          shared control plane across them.
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/products/aegis-waf/" className="text-link">
            Aegis WAF
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link href="/products/aegis-ssh-mcp/" className="text-link">
            Aegis SSH-MCP
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link href="/products/aegis-api-mcp/" className="text-link">
            Aegis API-MCP
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <section className="detail-section">
        <h2>Related product.</h2>
        <p className="theme-copy max-w-prose">
          DNS Blocking publishes ready-to-subscribe feeds for the resolver you
          already run. Aegis DNS is the resolver side of the same problem, and
          the feed files are a separate product you can adopt today.
        </p>
        <Link href="/products/dns-blocking/" className="text-link">
          Explore DNS Blocking
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
      <section className="detail-section">
        <h2>All product pages.</h2>
        <ProductDirectory current="/products/aegis-dns/" />
      </section>
    </div>
    </>
  );
}
