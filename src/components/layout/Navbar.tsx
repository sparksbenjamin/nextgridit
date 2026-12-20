"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconArrowRight,
  IconChevronDown,
  IconMail,
  IconMenu2,
  IconPhone,
  IconX,
} from "@tabler/icons-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { siteConfig } from "@/lib/site-data";

// C-HOME navigation (assignments/homepage-ai-security-2026-12-07.md §2):
// six buyer paths, in Ben's order. Case studies, Products, Guides and the
// service areas stay one click away in the drawer and the footer.
const primaryNav = [
  ["AI & Security Assessments", "/services/cybersecurity-services/"],
  ["AI Implementation", "/services/private-ai/"],
  ["Compliance (HIPAA / NIST)", "/compliance/"],
  ["MSP Transitions", "/services/msp-transition/"],
  ["Research & Labs", "/labs/"],
  // R-51: /project-fit/ and /faq/ were reachable only from the footer. Both
  // labels are the ones already public in the footer, no new copy.
  ["Project fit", "/project-fit/"],
  ["Common questions", "/faq/"],
  ["About", "/about/"],
] as const;

// R-69: /products/ had no visible desktop header path at all. "Products" is the
// label already public in the footer, drawer, breadcrumbs and hub title.
// R-94: /resources/ was footer-only on desktop. "Resources" is the label already
// public as the footer column heading, the hub breadcrumb and its eyebrow.
// R-195: /services/ had no visible desktop header path either — the header's two
// service links are named buyer paths, not the hub. "Services" is the footer
// column heading and hub label, unchanged.
// R-290: /industries/ was the only top-level route in neither primary nav —
// footer-only from the homepage. "Industries" is the hub's own breadcrumb/schema
// label (the footer keeps "Who we help"), no new copy.
// R-441 (header half): /service-areas/ was reachable only by opening the "Who we
// help" panel, expanding the drawer's <details>, or scrolling to the footer. It is
// now a top-level header item with the label the footer and drawer already use.
const catalogueNav = [
  ["Services", "/services/"],
  ["Products", "/products/"],
  ["Industries", "/industries/"],
  ["Resources", "/resources/"],
  ["Service areas", "/service-areas/"],
  // R-465: Case studies was footer-only for a desktop visitor. The label is the
  // one the drawer, footer and hub already use.
  ["Case studies", "/case-studies/"],
  // R-832: the pricing page — Content's nav rule: More panel (desktop) and
  // drawer, never a seventh desktop-row link.
  ["Pricing", "/pricing/"],
] as const;

// R-720: fourteen top-level labels only fit the desktop row at 9 px type with
// zero spacing (0.56rem, gap 0), and the label row ran into the wordmark at
// 1440. The row now carries the four buyer paths plus About at a readable
// size; every other destination stays one click away under "More" — a native
// <details>, so it also opens without JavaScript. Labels are unchanged.
const desktopRowHrefs = new Set([
  "/services/cybersecurity-services/",
  "/services/private-ai/",
  "/compliance/",
  "/services/msp-transition/",
  "/about/",
]);
const allNav = [...primaryNav, ...catalogueNav];
const desktopRow = allNav.filter(([, href]) => desktopRowHrefs.has(href));
const moreOrder = [
  "/services/",
  "/products/",
  "/labs/",
  "/case-studies/",
  "/industries/",
  "/service-areas/",
  "/resources/",
  "/project-fit/",
  "/faq/",
  "/pricing/",
];
const moreNav = moreOrder.map(
  (href) => allNav.find(([, navHref]) => navHref === href)!,
);

const secondaryNav = [
  ["Services", "/services/"],
  ["Case studies", "/case-studies/"],
  ["Products", "/products/"],
  ["Industries", "/industries/"],
  ["Guides & field notes", "/guides/"],
  ["Resources", "/resources/"],
  // R-832: the pricing page ships in the drawer here and in the desktop
  // "More" panel above; never a seventh desktop-row link.
  ["Pricing", "/pricing/"],
  // R-441 (header half, refit): "Service areas" moved out of this "More" list.
  // The drawer's top-level mobile-main-link above is now the single entry —
  // keeping it here rendered two visible /service-areas/ links at 390 (the
  // Review-blocked duplicate). The desktop nav and the no-JS static nav are
  // unaffected; only this drawer section carried it twice.
] as const;

// R-317: with JavaScript off the drawer's trigger cannot open anything and the
// 12 header destinations have no reachable path at mobile widths. This is the
// static copy rendered inside <noscript>; it is not the JS drawer and never
// becomes focusable for JS users.
// R-435: hides the JS drawer trigger when scripting is off (it has no handler
// there), leaving the static .noscript-nav as the header's only menu affordance.
const noScriptMenuTriggerStyle =
  "<style>.menu-trigger{display:none !important}</style>";

// R-466: this used to be a flat <nav> inside the sticky header, which at 320 px
// with root 200 % text grew to 854 px and pinned over the page. It is now a
// native <details> disclosure: closed by default at small widths so the header
// stays short, expanded inline where the desktop row is absent.
const noScriptNavHtml = `<details class="noscript-nav site-shell"><summary>Menu<span class="noscript-nav-count">${[
  ...primaryNav,
  ...catalogueNav,
].length} pages</span></summary><ul>${[
  ...primaryNav,
  ...catalogueNav,
]
  .map(([label, href]) => `<li><a href="${href}">${label}</a></li>`)
  .join("")}</ul></details>`;

// R-179: one source of truth for how the served path relates to a nav href.
// `active` keeps the historical prefix rule for is-active styling (a section
// stays highlighted on its child pages); `current` is the exact match that
// aria-current="page" requires — a prefix rule would mark the drawer's
// "Guides & field notes" current on every guide page and Home current on
// every page.
function navState(path: string, href: string) {
  const current = path.replace(/\/$/, "") === href.replace(/\/$/, "");
  return {
    current,
    active: current || path.startsWith(href),
  };
}

export function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const more = useRef<HTMLDetailsElement>(null);
  const [previousPath, setPreviousPath] = useState(pathname);
  if (previousPath !== pathname) {
    setPreviousPath(pathname);
    setIsOpen(false);
  }
  function close() {
    setIsOpen(false);
  }
  function closeMore() {
    if (more.current) more.current.open = false;
  }

  // R-720: a soft navigation keeps the header mounted, so close "More" when
  // the route changes rather than leaving the panel over the new page.
  useEffect(() => {
    closeMore();
  }, [pathname]);

  useEffect(() => {
    if (!header.current || !mobileTrigger.current) return;
    const trigger = mobileTrigger.current;
    let compact = getComputedStyle(trigger).display !== "none";
    const reset = () => {
      const nextCompact = getComputedStyle(trigger).display !== "none";
      if (nextCompact === compact) return;
      compact = nextCompact;
      setIsOpen(false);
    };
    // Observe actual layout so text resizing also releases an open menu's
    // background lock when the header returns to its desktop arrangement.
    const observer = new ResizeObserver(reset);
    observer.observe(header.current);
    return () => observer.disconnect();
  }, []);

  // R-604: activating .menu-trigger (Enter or Space) set aria-expanded and showed
  // the panel, but focus stayed on the trigger — a keyboard or screen-reader
  // visitor had to press Tab again before reaching any of the drawer's links.
  // Move focus into the drawer as soon as it opens. The panel is inert while it
  // is closed, and on a loaded host that commit can land a frame or two after
  // this effect, so retry across frames rather than trusting a single one — a
  // one-frame wait lost the 390 px gate cell once under load.
  useEffect(() => {
    if (!isOpen) return;
    const panel = document.getElementById("mobile-navigation");
    const target = panel?.querySelector<HTMLElement>(
      ".mobile-main-link, a[href], button, summary",
    );
    if (!target) return;
    let frame = 0;
    let attempts = 0;
    const move = () => {
      attempts += 1;
      const stillHidden =
        target.closest("[inert]") !== null ||
        target.getClientRects().length === 0;
      if (!stillHidden) {
        target.focus({ preventScroll: true });
        return;
      }
      if (attempts < 12) frame = window.requestAnimationFrame(move);
    };
    frame = window.requestAnimationFrame(move);
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const outside = [
      ...document.querySelectorAll<HTMLElement>(
        "main, footer, .mobile-contact-bar",
      ),
    ];
    const previous = outside.map((element) => element.inert);
    outside.forEach((element) => {
      element.inert = true;
    });
    return () => {
      document.body.style.overflow = overflow;
      outside.forEach((element, index) => {
        element.inert = previous[index];
      });
    };
  }, [isOpen]);

  useEffect(() => {
    function pointer(event: PointerEvent) {
      if (
        more.current?.open &&
        event.target instanceof Node &&
        !more.current.contains(event.target)
      )
        closeMore();
      if (
        event.target instanceof Node &&
        !header.current?.contains(event.target)
      )
        close();
    }
    function key(event: KeyboardEvent) {
      if (event.key === "Escape" && more.current?.open) {
        closeMore();
        more.current.querySelector("summary")?.focus();
        return;
      }
      if (event.key === "Escape") {
        const trigger = header.current?.querySelector<HTMLButtonElement>(
          'button[aria-expanded="true"]',
        );
        trigger?.focus();
        close();
      }
      if (event.key === "Tab" && isOpen) {
        const focusable = [
          ...(header.current?.querySelectorAll<HTMLElement>(
            "a[href],button:not([disabled]),summary",
          ) ?? []),
        ].filter(
          (element) =>
            element.getClientRects().length &&
            element.tabIndex >= 0 &&
            getComputedStyle(element).visibility !== "hidden" &&
            !element.closest("[inert]"),
        );
        const first = focusable[0],
          last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    }
    document.addEventListener("pointerdown", pointer);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", pointer);
      document.removeEventListener("keydown", key);
    };
  }, [isOpen]);

  return (
    <header ref={header} className="site-header">
      <div className="site-shell header-row">
        <Link href="/" className="wordmark" onClick={close}>
          <span className="brand-symbol" aria-hidden="true">
            <img
              src="/brand/symbol.svg"
              alt=""
              aria-hidden="true"
              className="brand-symbol-default"
            />
            <img
              src="/brand/symbol-reversed.svg"
              alt=""
              aria-hidden="true"
              className="brand-symbol-reversed"
            />
          </span>
          <span>
            Next<span className="brand-green">Grid</span>IT
            <span className="wordmark-dot">.</span>
          </span>
        </Link>
        <nav className="desktop-nav" aria-label="Primary">
          {desktopRow.map(([label, href]) => {
            const state = navState(pathname, href);
            return (
              <Link
                key={href}
                className={`nav-link ${state.active ? "is-active" : ""}`}
                aria-current={state.current ? "page" : undefined}
                href={href}
                onClick={close}
              >
                {label}
              </Link>
            );
          })}
          <details
            ref={more}
            className={`nav-more ${
              moreNav.some(([, href]) => navState(pathname, href).active)
                ? "is-active"
                : ""
            }`}
          >
            <summary className="nav-link">
              More
              <IconChevronDown size={14} aria-hidden="true" />
            </summary>
            <ul className="nav-more-panel">
              {moreNav.map(([label, href]) => {
                const state = navState(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      className={`nav-link ${state.active ? "is-active" : ""}`}
                      aria-current={state.current ? "page" : undefined}
                      href={href}
                      onClick={closeMore}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </details>
        </nav>
        <a className="header-phone" href={`tel:${siteConfig.phone}`}>
          <IconPhone size={16} aria-hidden="true" />
          {siteConfig.phoneDisplay}
        </a>
        <Link
          href="/contact/#brief"
          className="button-primary header-cta"
          onClick={close}
        >
          {/* R-720: the full "Request a Security & AI Readiness Review" label
              stays in the hero, the drawer and page bodies; the header row
              cannot fit it beside readable navigation. */}
          Request a review
          <IconArrowRight size={17} aria-hidden="true" />
        </Link>
        <button
          ref={mobileTrigger}
          className="menu-trigger"
          type="button"
          aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <IconX size={22} aria-hidden="true" /> : <IconMenu2 size={22} aria-hidden="true" />}
        </button>
      </div>
      <nav
        id="mobile-navigation"
        className="mobile-navigation"
        aria-label="Mobile primary"
        data-open={isOpen}
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        <div className="mobile-nav-content">
          <Link
            href="/"
            className="mobile-main-link"
            // R-179: drawer items are marked only while the drawer is open
            // (client-side), so the static export carries exactly one
            // aria-current="page" per route — the desktop link's.
            aria-current={
              isOpen && navState(pathname, "/").current ? "page" : undefined
            }
            onClick={close}
          >
            Home
            <IconArrowRight size={18} aria-hidden="true" />
          </Link>
          {/* R-441: the drawer already had Service areas, but only inside the
              collapsed "Who we help" details. This copy is top level. */}
          <Link
            href="/service-areas/"
            className="mobile-main-link"
            aria-current={
              isOpen && navState(pathname, "/service-areas/").current
                ? "page"
                : undefined
            }
            onClick={close}
          >
            Service areas
            <IconArrowRight size={18} aria-hidden="true" />
          </Link>
          {primaryNav.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="mobile-main-link"
              aria-current={
                isOpen && navState(pathname, href).current ? "page" : undefined
              }
              onClick={close}
            >
              {label}
              <IconArrowRight size={18} aria-hidden="true" />
            </Link>
          ))}
          <div className="mobile-nav-secondary">
            <span>More</span>
            {secondaryNav.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                aria-current={
                  isOpen && navState(pathname, href).current
                    ? "page"
                    : undefined
                }
                onClick={close}
              >
                {label}
              </Link>
            ))}
          </div>
          <Link
            href="/contact/#brief"
            className="button-primary"
            onClick={close}
          >
            Request a Security &amp; AI Readiness Review
          </Link>
          <div className="mobile-nav-contact">
            <a className="mobile-nav-phone" href={`tel:${siteConfig.phone}`}>
              <IconPhone size={16} aria-hidden="true" />
              {siteConfig.phoneDisplay}
            </a>
            <a className="mobile-nav-phone" href={`mailto:${siteConfig.email}`}>
              <IconMail size={16} aria-hidden="true" />
              {siteConfig.email}
            </a>
          </div>
          <div className="mobile-nav-utility">
            <span>Appearance</span>
            <ThemeToggle />
          </div>
        </div>
      </nav>
      {/* R-435: with JavaScript disabled the drawer trigger has no handler, so it
          must not present as a live control next to the static .noscript-nav.
          Rendered as raw HTML like the nav above to keep hydration byte-stable. */}
      <noscript
        dangerouslySetInnerHTML={{ __html: noScriptMenuTriggerStyle }}
      />
      <noscript dangerouslySetInnerHTML={{ __html: noScriptNavHtml }} />
    </header>
  );
}
