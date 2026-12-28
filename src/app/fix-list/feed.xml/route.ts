import { siteConfig } from "@/lib/site-data";
import {
  fixListEditionPath,
  formatFixListDate,
  getFixListEditions,
} from "@/lib/fix-list";

// RSS 2.0, one item per edition, newest first (the loader sorts that way).
// Not an HTML page: stays out of the sitemap (SEO ruling 4).
export const dynamic = "force-static";

function escape(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function GET(): Response {
  const base = siteConfig.url;
  const editions = getFixListEditions();
  const items = editions
    .map((edition) => {
      const url = `${base}${fixListEditionPath(edition)}`;
      const title = `This Week's Fix List — ${formatFixListDate(edition.editionDate)}`;
      const summary = edition.quietWeek
        ? "A quiet week: CISA added nothing in the last seven days that a typical small office runs. Nothing to patch."
        : `${edition.header.intro} ${
            edition.items?.length ?? 0
          } item${(edition.items?.length ?? 0) === 1 ? "" : "s"} this week.`;
      return `    <item>
      <title>${escape(title)}</title>
      <link>${escape(url)}</link>
      <guid isPermaLink="true">${escape(url)}</guid>
      <pubDate>${new Date(
        `${edition.editionDate}T09:00:00Z`,
      ).toUTCString()}</pubDate>
      <description>${escape(summary)}</description>
    </item>`;
    })
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>This Week's Fix List</title>
    <link>${escape(base)}/fix-list/</link>
    <description>Cut from CISA's list of vulnerabilities already being exploited. We keep only what a small office actually runs.</description>
    <language>en-us</language>
${items}
  </channel>
</rss>
`;
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml" },
  });
}
