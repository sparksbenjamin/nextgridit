"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconArrowRight,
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
const catalogueNav = [
  ["Products", "/products/"],
  ["Resources", "/resources/"],
] as const;

const secondaryNav = [
  ["Case studies", "/case-studies/"],
  ["Products", "/products/"],
  ["Guides & field notes", "/guides/"],
  ["Resources", "/resources/"],
  ["Service areas", "/service-areas/"],
] as const;

function active(path: string, href: string) {
  return (
    path.replace(/\/$/, "") === href.replace(/\/$/, "") || path.startsWith(href)
  );
}

// R-179: aria-current="page" marks the link that IS the current page, so it is
// exact-match only. active() above stays prefix-based for is-active styling
// (a section highlights on its child pages); a prefix rule here would mark the
// drawer's "Guides & field notes" current on every guide page and Home
// current on every page.
function current(path: string, href: string) {
  return path.replace(/\/$/, "") === href.replace(/\/$/, "");
}

export function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const [previousPath, setPreviousPath] = useState(pathname);
  if (previousPath !== pathname) {
    setPreviousPath(pathname);
    setIsOpen(false);
  }
  function close() {
    setIsOpen(false);
  }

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
        event.target instanceof Node &&
        !header.current?.contains(event.target)
      )
        close();
    }
    function key(event: KeyboardEvent) {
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
        <nav
          className="desktop-nav"
          aria-label="Primary"
          style={{ gap: "0.05rem" }}
        >
          {[...primaryNav, ...catalogueNav].map(([label, href]) => (
            <Link
              key={href}
              className={`nav-link ${active(pathname, href) ? "is-active" : ""}`}
              aria-current={current(pathname, href) ? "page" : undefined}
              href={href}
              onClick={close}
              // R-69: a ninth top-level item does not fit the 1280px header row
              // at the previous type size — the eight links already overlapped
              // the CTA by 47px at a 1320 window. The desktop nav and CTA are
              // trimmed here (labels unchanged) so every label clears the CTA
              // from 1320 up; the drawer is untouched.
              style={{ fontSize: "0.65rem" }}
            >
              {label}
            </Link>
          ))}
        </nav>
        <a className="header-phone" href={`tel:${siteConfig.phone}`}>
          <IconPhone size={16} aria-hidden="true" />
          {siteConfig.phoneDisplay}
        </a>
        <Link
          href="/contact/#brief"
          className="button-primary header-cta"
          onClick={close}
          style={{ fontSize: "0.66rem", paddingInline: "0.5rem" }}
        >
          Request a Security &amp; AI Readiness Review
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
          {isOpen ? <IconX size={22} /> : <IconMenu2 size={22} />}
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
            aria-current={current(pathname, "/") ? "page" : undefined}
            onClick={close}
          >
            Home
            <IconArrowRight size={18} />
          </Link>
          {primaryNav.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="mobile-main-link"
              aria-current={current(pathname, href) ? "page" : undefined}
              onClick={close}
            >
              {label}
              <IconArrowRight size={18} />
            </Link>
          ))}
          <div className="mobile-nav-secondary">
            <span>More</span>
            {secondaryNav.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                aria-current={current(pathname, href) ? "page" : undefined}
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
    </header>
  );
}
