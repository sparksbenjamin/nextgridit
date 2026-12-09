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

export function MobileStickyBar() {
  const path = usePathname();
  const suppressed =
    path.startsWith("/contact") ||
    path === "/products/aegis-waf" ||
    path.startsWith("/products/aegis-waf/");

  useEffect(() => {
    if (suppressed) {
      setHeroCtaVisible(false);
      return;
    }
    const target = document.querySelector("[data-hero-cta]");
    if (!target) {
      setHeroCtaVisible(false);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => setHeroCtaVisible(entries[0]?.isIntersecting ?? false),
      { threshold: 0 },
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      setHeroCtaVisible(false);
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
