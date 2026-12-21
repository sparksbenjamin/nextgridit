"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";

// One delegated click listener covers every brief, phone, and email anchor
// on the site (Analytics Plan taxonomy: brief_click, phone_click,
// email_click) without per-component wiring — present and future anchors
// alike. Renders nothing; mounts only when the analytics tag is active.
export function AnalyticsClicks() {
  useEffect(() => {
    function handleClick(event: MouseEvent) {
      const anchor = (event.target as Element | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href") ?? "";
      if (href.startsWith("tel:")) {
        trackEvent("phone_click");
      } else if (href.startsWith("mailto:")) {
        trackEvent("email_click");
      } else if (href === "/contact/#brief" || href.endsWith("/contact/#brief")) {
        trackEvent("brief_click");
      }
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);
  return null;
}
