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

const secondaryNav = [
  ["Case studies", "/case-studies/"],
  ["Products", "/products/"],
  ["Guides & field notes", "/guides/"],
  ["Service areas", "/service-areas/"],
] as const;

function active(path: string, href: string) {
  return (
    path.replace(/\/$/, "") === href.replace(/\/$/, "") || path.startsWith(href)
  );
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
        <nav className="desktop-nav" aria-label="Primary">
          {primaryNav.map(([label, href]) => (
            <Link
              key={href}
              className={`nav-link ${active(pathname, href) ? "is-active" : ""}`}
              href={href}
              onClick={close}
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
          <Link href="/" className="mobile-main-link" onClick={close}>
            Home
            <IconArrowRight size={18} />
          </Link>
          {primaryNav.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="mobile-main-link"
              onClick={close}
            >
              {label}
              <IconArrowRight size={18} />
            </Link>
          ))}
          <div className="mobile-nav-secondary">
            <span>More</span>
            {secondaryNav.map(([label, href]) => (
              <Link key={href} href={href} onClick={close}>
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
