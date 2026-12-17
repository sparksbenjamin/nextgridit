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
// and in landscape it sat on the page's own "Book a consultation" button. While a
// first-party booking control is on screen the bar keeps its paint, its box and
// its focusability, and only stops taking pointer input, so the control under it
// is what a finger reaches. Hiding it outright dropped focus mid-scroll.
//
// R-790: "on screen" used to mean "the link's rect still intersects the viewport",
// which is not the same as usable. A link slides under the 69 px sticky header
// before it leaves, and on seven templates that left a 50-100 px band where the bar
// was painted, pointer-events none and nothing else was clickable — a dead tap on
// the only visible contact control (on /case-studies/ the tap fell through to a
// case-study card and navigated away). The decision is now made from whether a
// control is actually usable — wholly on screen, with the point at its centre
// reaching it — and the bar is released the moment that stops being true.
function setBarHidesControl(hidden: boolean) {
  const root = document.documentElement;
  if (hidden) root.dataset.barHidesControl = "true";
  else delete root.dataset.barHidesControl;
}

// A control is usable when it is wholly inside the viewport and the point at its
// centre reaches it: that is the definition the R-790 receipt graded, and it is the
// one the bar has to respect. A control that is only half on screen, or whose centre
// a sticky header covers, is not something a visitor can rely on, so the bar takes the
// job instead of going inert beside it.
const MIN_USABLE_HEIGHT = 24;

function isUsableControl(element: Element) {
  const rect = element.getBoundingClientRect();
  if (rect.width < 2 || rect.height < MIN_USABLE_HEIGHT) return false;
  if (rect.top < 0 || rect.bottom > window.innerHeight) return false;
  const x = Math.min(
    Math.max(Math.round(rect.left + rect.width / 2), 0),
    window.innerWidth - 1,
  );
  const y = Math.round(rect.top + rect.height / 2);
  const hit = document.elementFromPoint(x, y);
  if (!hit) return false;
  if (hit === element || element.contains(hit)) return true;
  // The bar itself sitting over the control's centre is not a reason to call the
  // control unusable: the bar is the thing that has to yield (R-620/R-621/R-622), and
  // once it stops taking pointer input the control is what the finger reaches. Without
  // this the decision deadlocks on short screens, where the control's centre falls in
  // the bar's band and the bar would stay active forever.
  return Boolean(hit.closest(".mobile-contact-bar"));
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
    // R-790: measured on the frame the scroll lands, not from an intersection
    // ratio — the control is only a duplicate affordance while it is actually
    // reachable, and it stops being reachable as soon as it slides under the
    // header or behind the bar.
    let frame = 0;
    const evaluateControls = () => {
      frame = 0;
      if (bookingControls.length === 0) {
        setBarHidesControl(false);
        return;
      }
      setBarHidesControl(bookingControls.some(isUsableControl));
    };
    const scheduleEvaluation = () => {
      if (!frame) frame = window.requestAnimationFrame(evaluateControls);
    };
    evaluateControls();
    window.addEventListener("scroll", scheduleEvaluation, { passive: true });
    window.addEventListener("resize", scheduleEvaluation);
    // Late layout (fonts, lazy sections) can move a control without a scroll.
    const rechecks = [250, 900, 1800].map((delay) =>
      window.setTimeout(evaluateControls, delay),
    );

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
      window.removeEventListener("scroll", scheduleEvaluation);
      window.removeEventListener("resize", scheduleEvaluation);
      rechecks.forEach((timer) => window.clearTimeout(timer));
      if (frame) window.cancelAnimationFrame(frame);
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
