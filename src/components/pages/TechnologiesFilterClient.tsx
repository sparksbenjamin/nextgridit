"use client";

import { BriefLink } from "@/components/content/BriefLink";

import { useMemo, useState } from "react";
import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { getIndustry, getService, technologyCatalog } from "@/lib/site-data";

// R-436: hides the JS-only filter affordances when scripting is off — the three
// inputs, the category buttons and Reset filters — leaving the 22-card list and
// the "Showing N of M" status readable.
const noScriptFilterStyle =
  "<style>.catalog-filters .filter-fields,.catalog-filters .category-filters,.catalog-filters .filter-status .text-link{display:none !important}</style>";

const categories = [
  "All",
  ...new Set(technologyCatalog.map((item) => item.category)),
];

// Batch 3: the five PAGE COPY group headings, in the copy's order. The
// one-line notes under each are Website's, flagged for the visual look.
const GROUPS: Array<[string, string]> = [
  ["Cloud and identity", "The sign-in, mail, and cloud platforms organizations run on."],
  ["Infrastructure", "The servers, directories, and backup systems underneath the work."],
  ["Networking and Wi-Fi", "The networks people and devices depend on day to day."],
  ["Security and compliance", "The tooling and frameworks that shape defensible security work."],
  ["Cameras and local AI", "Camera systems and AI workloads that stay on your own hardware."],
];
const serviceOptions = [
  ...new Set(technologyCatalog.flatMap((item) => item.relatedServices)),
]
  .map(getService)
  .filter((item) => item !== undefined);
const industryOptions = [
  ...new Set(technologyCatalog.flatMap((item) => item.relatedIndustries)),
]
  .map(getIndustry)
  .filter((item) => item !== undefined);

// R-142: the three Wi-Fi technologies are named with a hyphen ("Wi-Fi Design",
// "Public Wi-Fi"), so a literal substring test could not find them from the
// spelling people actually type — "wifi" and "WiFi" both returned nothing.
// Comparing hyphen-stripped, lowercased text on both sides makes the search
// insensitive to case and to the hyphen, without changing what is displayed.
function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[-\u2010-\u2015]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function TechnologiesFilterClient() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [service, setService] = useState("all");
  const [industry, setIndustry] = useState("all");
  const filtered = useMemo(
    () =>
      technologyCatalog.filter(
        (item) =>
          (category === "All" || item.category === category) &&
          (service === "all" || item.relatedServices.includes(service)) &&
          (industry === "all" || item.relatedIndustries.includes(industry)) &&
          normalizeSearch(`${item.name} ${item.summary}`).includes(
            normalizeSearch(query),
          ),
      ),
    [query, category, service, industry],
  );
  return (
    <div>
      {/* R-436: without JavaScript these filters have no handler, so they must
          not present as actionable controls. The full card list stays in the
          served DOM; the hydrated tree is untouched. Raw HTML like R-435's
          header rule so hydration stays byte-stable. */}
      <noscript
        dangerouslySetInnerHTML={{ __html: noScriptFilterStyle }}
      />
      <section
        className="catalog-filters"
        aria-label="Filter technology expertise"
      >
        <div className="filter-fields">
          <div className="form-field">
            <label htmlFor="technology-filter">Search technologies</label>
            <input
              className="theme-input w-full"
              id="technology-filter"
              type="search"
              placeholder="Microsoft 365, firewalls, Wi-Fi…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="technology-service-filter">Related service</label>
            <select
              className="theme-input w-full"
              id="technology-service-filter"
              value={service}
              onChange={(event) => setService(event.target.value)}
            >
              <option value="all">All services</option>
              {serviceOptions.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.shortLabel}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="technology-industry-filter">Industry</label>
            <select
              className="theme-input w-full"
              id="technology-industry-filter"
              value={industry}
              onChange={(event) => setIndustry(event.target.value)}
            >
              <option value="all">All industries</option>
              {industryOptions.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.title}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div
          className="category-filters"
          role="group"
          aria-label="Technology categories"
        >
          {categories.map((item) => (
            <button
              type="button"
              key={item}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="filter-status">
          <p role="status">
            Showing {filtered.length} of {technologyCatalog.length} technologies
          </p>
          <button
            type="button"
            className="text-link"
            onClick={() => {
              setQuery("");
              setCategory("All");
              setService("all");
              setIndustry("all");
            }}
          >
            Reset filters
          </button>
        </div>
      </section>
      {/* Batch 3 (copy batch 3, PAGE COPY group headings): the 22 cards
          render inside the records' five categories — group headings
          first, one line under each, cards unchanged inside. */}
      {GROUPS.map(([group, line]) => {
        const cards = filtered.filter(
          (item) => item.category.toLowerCase() === group.toLowerCase(),
        );
        if (cards.length === 0) return null;
        return (
          <section
            key={group}
            className="tech-group"
            aria-labelledby={`tech-group-${group.replace(/[^a-z]/gi, "")}`}
          >
            <h2 id={`tech-group-${group.replace(/[^a-z]/gi, "")}`}>{group}</h2>
            <p className="tech-group-line theme-copy">{line}</p>
            <ul className="resource-grid" role="list">
              {cards.map((item) => (
                <li key={item.slug} role="listitem">
                  <article className="resource-card">
                    <p className="eyebrow">{item.category}</p>
                    <h3>
                      <Link href={`/technologies/${item.slug}/`}>{item.name}</Link>
                    </h3>
                    <p>{item.summary}</p>
                    <Link
                      className="text-link mt-3"
                      href={`/technologies/${item.slug}/`}
                    >
                      Explore support
                      <IconArrowRight size={17} aria-hidden="true" />
                    </Link>
                    <div className="resource-related-links mt-3 flex flex-wrap gap-x-5 gap-y-1">
                      {item.relatedServices
                        .map(getService)
                        .filter((entry) => entry !== undefined)
                        .map((entry) => (
                          <Link
                            className="theme-soft text-xs underline"
                            key={entry.slug}
                            href={`/services/${entry.slug}/`}
                          >
                            {entry.shortLabel}
                          </Link>
                        ))}
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {filtered.length === 0 && (
        <div className="detail-section" id="tech-no-matches">
          <h2>No direct matches.</h2>
          <p className="theme-copy mt-3">
            Try a broader search or reset the filters. If you have a specialized
            platform in mind, we can help you assess whether it fits the
            project.
          </p>
          <BriefLink className="text-link mt-3" />
        </div>
      )}
    </div>
  );
}
