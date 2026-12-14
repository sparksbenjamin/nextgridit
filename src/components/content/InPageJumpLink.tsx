"use client";

import type { MouseEvent, ReactNode } from "react";

type Props = {
  href: `#${string}`;
  className?: string;
  children: ReactNode;
};

// R-601: on /products/aegis-dns/ the in-body "#quick-start" control relied on the
// browser's fragment navigation, which animates because globals.css sets
// `scroll-behavior: smooth`. Over a ~3,900 px (desktop) / ~5,600 px (phone)
// distance that animation is a multi-second ride, and anything that reflows the
// page above the target while it runs leaves the first activation parked
// part-way (measured scrollY 1566 against a required 3857, stable for seconds)
// where only a second activation lands. The other two product pages are
// shorter and were clean.
//
// This control asks the browser for the jump itself — `scrollIntoView` honours
// the same `scroll-margin-top` the stylesheet already sets on `#quick-start`, so
// the shared clearance contract is untouched — but forces it to be instant (the
// same override SoftNavigationReset uses for route changes) so there is no
// animation to interrupt. A bounded correction pass re-checks the landing after
// the next layout, in case fonts or media above the target still settle, and the
// hash is written without a second native scroll.
export function InPageJumpLink({ href, className, children }: Props) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    const id = href.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    // Let modified clicks (new tab/window) keep the plain anchor behaviour.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();

    const jump = () => {
      const root = document.documentElement;
      const previous = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      target.scrollIntoView({ block: "start", inline: "nearest" });
      root.style.scrollBehavior = previous;
    };
    const offBy = () => {
      const margin =
        Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      return target.getBoundingClientRect().top - margin;
    };

    jump();
    // Two bounded correction passes: the first after the next paint, the second
    // once late layout (webfonts, media boxes) has certainly settled.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (Math.abs(offBy()) > 2) jump();
      });
    });
    window.setTimeout(() => {
      if (Math.abs(offBy()) > 2) jump();
    }, 300);

    window.history.pushState(null, "", href);
  }

  return (
    <a className={className} href={href} onClick={onClick}>
      {children}
    </a>
  );
}
