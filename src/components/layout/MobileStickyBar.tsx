"use client";

import { useEffect } from "react";
import { BookingLink } from "@/components/content/BookingLink";

import { usePathname } from "next/navigation";
import { IconPhone } from "@tabler/icons-react";
import { siteConfig } from "@/lib/site-data";

// The sticky bar duplicates the hero's own booking CTA, so it stays out of the
// first screen: an intersection observer marks the root while the hero CTA is
// visible, and the stylesheet hides the bar until the visitor scrolls past it.
// The attribute is an external-system write, so it lives outside the render.
function setHeroCtaVisible(visible: boolean) {
  const root = document.documentElement;
  if (visible) root.dataset.heroCta = "visible";
  else delete root.dataset.heroCta;
}

// R-621/R-622: the bar floats over whatever sits in its band, and on a page that
// already shows its own booking control in view it is both a duplicate and an
// obstruction — at 320x568 it swallowed the centre of the first case-study card,
// and in landscape it sat on the page's own "Book a consultation" button. While
// a first-party booking control is on screen the bar keeps its paint, its box and
// its focusability, and only stops taking pointer input, so the control under it
// is what a finger reaches. Hiding it outright dropped focus mid-scroll.
function setBarHidesControl(hidden: boolean) {
  const root = document.documentElement;
  if (hidden) root.dataset.barHidesControl = "true";
  else delete root.dataset.barHidesControl;
}

export function MobileStickyBar() {
  const path = usePathname();
  const suppressed = path.startsWith("/contact");

  useEffect(() => {
    if (suppressed) {
      setHeroCtaVisible(false);
      setBarHidesControl(false);
      return;
    }
    const observers: IntersectionObserver[] = [];

    const bookingControls = [
      ...document.querySelectorAll<Element>(
        'main a[href^="https://bookings.cloud.microsoft"]',
      ),
    ];
    if (bookingControls.length === 0) {
      setBarHidesControl(false);
    } else {
      const onScreen = new Set<Element>();
      const bookingObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) onScreen.add(entry.target);
            else onScreen.delete(entry.target);
          }
          setBarHidesControl(onScreen.size > 0);
        },
        { threshold: 0 },
      );
      bookingControls.forEach((el) => bookingObserver.observe(el));
      observers.push(bookingObserver);
    }

    const hero = document.querySelector("[data-hero-cta]");
    if (hero) {
      const heroObserver = new IntersectionObserver(
        (entries) => setHeroCtaVisible(entries[0]?.isIntersecting ?? false),
        { threshold: 0 },
      );
      heroObserver.observe(hero);
      observers.push(heroObserver);
    } else {
      setHeroCtaVisible(false);
    }

    return () => {
      observers.forEach((observer) => observer.disconnect());
      setHeroCtaVisible(false);
      setBarHidesControl(false);
    };
  }, [path, suppressed]);

  // R-152: publish the bar's rendered height so the stylesheet can reserve
  // exactly that much room at the end of the document. The bar is fixed and
  // grows with text size (237px at 320px wide with root text at 200%), so a
  // hard-coded padding would leave it covering the footer controls.
  useEffect(() => {
    if (suppressed) return;
    const bar = document.querySelector<HTMLElement>(".mobile-contact-bar");
    const root = document.documentElement;
    if (!bar) return;
    const apply = () => {
      const height = Math.ceil(bar.getBoundingClientRect().height);
      if (height > 0) {
        root.style.setProperty("--mobile-contact-bar-height", `${height}px`);
      } else {
        root.style.removeProperty("--mobile-contact-bar-height");
      }
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--mobile-contact-bar-height");
    };
  }, [path, suppressed]);

  if (suppressed) return null;
  return (
    <div className="mobile-contact-bar">
      <a href={`tel:${siteConfig.phone}`}>
        <IconPhone size={17} aria-hidden="true" />
        Call us
      </a>
      <BookingLink />
    </div>
  );
}
