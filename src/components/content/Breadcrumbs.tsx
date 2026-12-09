import Link from "next/link";
import { Fragment } from "react";

export type BreadcrumbItem = { name: string; path: string };

/**
 * Visible product breadcrumb. Takes the same crumb list the page already hands
 * to createBreadcrumbSchema, so the visible trail and the JSON-LD cannot drift
 * apart on the product name.
 *
 * The trail is deliberately two hops: "Products" and the page itself. The site
 * header logo already links home on every page, and on a phone that leaves a
 * visitor one tap from the hub instead of a trip through the footer. The
 * current page is text with aria-current="page", never a link to itself.
 */
export function Breadcrumbs({ items }: { items: readonly BreadcrumbItem[] }) {
  const current = items[items.length - 1];
  const trail: BreadcrumbItem[] = [
    { name: "Products", path: "/products/" },
    { name: current.name, path: current.path },
  ];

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
