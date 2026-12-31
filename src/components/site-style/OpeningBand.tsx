import Link from "next/link";
import type { ReactNode } from "react";

// Shared style, part 1 (site-alignment 2026-12-30): the opening band from
// the products and Aegis WAF pages, on the site's theme colours with a
// real dark version — the surface flips with the theme via the .style-band
// rules in connected.css instead of staying one hard-coded colour.
//
// Shape: eyebrow, the page's H1 (must-not-change wording), one band
// headline that says one thing, one sentence of body, the price line
// beside one button, and the limit in small type.

export function OpeningBand({
  eyebrow,
  title,
  headline,
  body,
  priceLine,
  buttonLabel,
  buttonHref,
  limit,
  breadcrumb,
  drawing,
  id,
  children,
}: {
  eyebrow: string;
  title: string;
  // Batch 2: headline, body and the button are optional so the product
  // pages can port onto the band carrying only their existing hero copy
  // and actions — no invented copy, no forced contact CTA.
  headline?: string;
  body?: string;
  priceLine?: string;
  buttonLabel?: string;
  buttonHref?: string;
  limit?: string;
  breadcrumb?: ReactNode;
  drawing?: ReactNode;
  id?: string;
  children?: ReactNode;
}) {
  return (
    <section id={id} className="style-band">
      <div className="style-band-inner">
        <div className="style-band-copy">
        {breadcrumb}
        <p className="style-eyebrow">{eyebrow}</p>
        <h1 className="style-h1">{title}</h1>
        {headline && <p className="style-band-headline">{headline}</p>}
        {body && <p className="style-band-body">{body}</p>}
        {(priceLine || buttonLabel) && (
          <div className="style-band-actions">
            {priceLine && (
              <p
                className={
                  /^\$/.test(priceLine.trim())
                    ? "style-price-line"
                    : "style-price-note"
                }
              >
                {priceLine}
              </p>
            )}
            {buttonHref && buttonLabel && (
              <Link
                href={buttonHref}
                data-hero-cta
                className="style-button style-button-primary"
              >
                {buttonLabel}
              </Link>
            )}
          </div>
        )}
        {limit && <p className="style-limit">{limit}</p>}
        {children}
        </div>
        {drawing && <div className="style-band-drawing-slot">{drawing}</div>}
      </div>
    </section>
  );
}
