import Link from "next/link";
import { Fragment } from "react";

export type BreadcrumbItem = { name: string; path: string };

/**
 * Visible product breadcrumb. Renders exactly the crumb list the page already
 * hands to createBreadcrumbSchema — Home, Products, and the page itself — so the
 * visible trail and the JSON-LD cannot drift apart in count, name or order.
 *
 * R-539: this used to drop the leading Home hop and render only "Products" and
 * the page, which left the visible trail disagreeing with a three-item
 * BreadcrumbList on all eight product pages. The trail is now the schema list
 * verbatim; the current page stays text with aria-current="page", never a link
 * to itself.
 */
export function Breadcrumbs({ items }: { items: readonly BreadcrumbItem[] }) {
  const trail = items;

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      {trail.map((item, index) => {
        const isCurrent = index === trail.length - 1;
        return (
          <Fragment key={item.path}>
            {index > 0 && <span aria-hidden="true">/</span>}
            {isCurrent ? (
              <span aria-current="page">{item.name}</span>
            ) : (
              <Link href={item.path}>{item.name}</Link>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
