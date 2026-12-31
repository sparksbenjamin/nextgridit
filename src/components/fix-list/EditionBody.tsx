import Link from "next/link";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import { IconArrowRight, IconCheck, IconExternalLink } from "@tabler/icons-react";
import {
  fixListEditionPath,
  formatFixListDate,
  type FixListEdition,
  type FixListItem,
} from "@/lib/fix-list";

// This Week's Fix List — the edition body, shared by the hub (current
// edition) and the dated edition page. Copy structure is Content's
// template (§1); the standing footer is code-owned copy, not per-edition
// data (§4). No severity inflation, no invented numbers — every fact comes
// from the data file, which Content verifies against the vendor advisory.

function minutesLabel(minutes: number): string {
  return minutes >= 60
    ? `${Math.floor(minutes / 60)} hour${minutes >= 120 ? "s" : ""}`
    : `${minutes} minutes`;
}

function ItemBlock({ item }: { item: FixListItem }) {
  return (
    <article className="related-link" id={`fix-${item.id}`}>
      <h3>{item.product}</h3>
      <p>
        <strong>Who has it:</strong> {item.who}
      </p>
      <p>
        <strong>What it is:</strong> {item.what}
      </p>
      <p>
        <strong>How to tell if you have it:</strong> {item.tell}
      </p>
      <p>
        <strong>What to do:</strong> {item.do}
      </p>
      <p className="theme-soft text-xs">
        How long: {minutesLabel(item.minutes)} · CISA date added:{" "}
        {item.cisaDateAdded}
        {item.cisaDueDate
          ? ` (CISA's fix-by date for federal agencies: ${item.cisaDueDate})`
          : ""}
      </p>
      <a
        className="text-link"
        href={item.vendorUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        Vendor advisory
        <IconExternalLink size={17} aria-hidden="true" />
      </a>
    </article>
  );
}

export function EditionBody({
  edition,
  undatedH1 = false,
}: {
  edition: FixListEdition;
  // SEO (releases/479eff5 seo.md, finding 1): the hub H1 stays undated so the
  // hub and the dated edition page do not compete as near-duplicate pages;
  // only the edition page carries the dated H1.
  undatedH1?: boolean;
}) {
  const items = edition.items ?? [];
  const top = (edition.topThree ?? [])
    .map((id) => items.find((item) => item.id === id))
    .filter((item): item is FixListItem => Boolean(item));
  // Batch 3b round 1: the top three already render above; "The list"
  // carries only the REST, and drops out when there is none.
  const rest = items.filter((item) => !top.includes(item));
  return (
    <>
      {/* Batch 3b: the shared opening band — H1 and intro unchanged;
          the trail is the band breadcrumb (round 1, item 3). */}
      <OpeningBand
        eyebrow="This week's fix list"
        title={
          undatedH1
            ? edition.header.title
            : `${edition.header.title} — ${formatFixListDate(edition.editionDate)}`
        }
        headline={edition.header.intro}
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/fix-list/">This Week&#x27;s Fix List</Link>
            {!undatedH1 ? (
              <>
                <span aria-hidden="true">/</span>
                <span aria-current="page">
                  {formatFixListDate(edition.editionDate)}
                </span>
              </>
            ) : null}
          </nav>
        }
      />

      <div className="page-shell container">
      {edition.quietWeek ? (
        <section className="detail-section">
          <h2>A quiet week</h2>
          <p className="theme-copy max-w-prose">
            CISA added nothing in the last seven days that a typical small
            office runs. Nothing to patch. Here is this week&rsquo;s
            ten-minute check anyway.
          </p>
        </section>
      ) : (
        <>
          {top.length > 0 && (
            <section className="detail-section">
              <h2>If you only do three things this week</h2>
              <div className="related-grid">
                {top.map((item) => (
                  <ItemBlock key={item.id} item={item} />
                ))}
              </div>
            </section>
          )}

          {rest.length > 0 && (
            <section className="detail-section">
              <h2>The list</h2>
              <div className="related-grid">
                {rest.map((item) => (
                  <ItemBlock key={item.id} item={item} />
                ))}
              </div>
            </section>
          )}

          {edition.ignore && edition.ignore.length > 0 && (
            <section className="detail-section fix-ignore">
              <h2>You can ignore (this week)</h2>
              <p className="theme-copy max-w-prose">
                CISA also added these; a small office rarely runs them, but
                forward this to your IT person if you are not sure:
              </p>
              <ul className="check-list">
                {edition.ignore.map((entry) => (
                  <li key={entry.product}>
                    <IconCheck size={18} aria-hidden="true" />
                    <span>
                      <strong>{entry.product}</strong> (added{" "}
                      {entry.cisaDateAdded}) — {entry.note}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {edition.insuranceCheck && (
        <section className="detail-section">
          <h2>This week&rsquo;s 10-minute check</h2>
          <p className="theme-copy max-w-prose">
            {edition.insuranceCheck.question}
          </p>
          <p className="theme-copy max-w-prose">{edition.insuranceCheck.check}</p>
          <p className="theme-copy max-w-prose">
            {edition.insuranceCheck.offerText.split(
              "that is the Cyber Insurance Readiness Review",
            )[0]}
          </p>
          <Link
            className="text-link"
            href={edition.insuranceCheck.offerHref}
          >
            The Cyber Insurance Readiness Review — $1,500 fixed
            <IconArrowRight size={17} aria-hidden="true" />
          </Link>
        </section>
      )}

      <section className="detail-section">
        <h2>About this list</h2>
        <p className="theme-copy max-w-prose">
          Source: CISA Known Exploited Vulnerabilities catalog (
          <a
            href="https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
            rel="noopener noreferrer"
            target="_blank"
          >
            the feed
          </a>
          ). We cut it to what a small office runs; a copy of the feed is
          worth nothing. No fear, no invented numbers — every item links the
          vendor&rsquo;s own advisory. A quiet week says so; we never pad. If
          we get something wrong, we correct it here and say what changed.
        </p>
        <p className="theme-copy max-w-prose">
          Machine-readable copy:{" "}
          <Link className="text-link" href="/fix-list/latest.json">
            /fix-list/latest.json
          </Link>{" "}
          · RSS:{" "}
          <Link className="text-link" href="/fix-list/feed.xml">
            /fix-list/feed.xml
          </Link>
          . NextGridIT does cybersecurity and IT for small offices and
          medical practices in Upstate South Carolina — nextgridit.com, or{" "}
          <Link className="text-link" href="/contact/#brief">
            tell us what you need
          </Link>
          .
        </p>
      </section>
      </div>
    </>
  );
}

export function EditionArchive({
  editions,
  current,
}: {
  editions: FixListEdition[];
  current?: string;
}) {
  return (
    <section className="detail-section">
      <h2>Archive</h2>
      <ul className="check-list">
        {editions.map((edition) => (
          <li key={edition.editionDate}>
            <IconCheck size={18} aria-hidden="true" />
            <span>
              <Link className="text-link" href={fixListEditionPath(edition)}>
                {edition.header.title} — {formatFixListDate(edition.editionDate)}
              </Link>
              {edition.editionDate === current ? " (current edition)" : ""}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
