"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * R-342: a client-side route change used to leave the visitor at the old
 * scroll offset (up to ~1.2 s) with focus on <body> and no announcement, so a
 * screen-reader or keyboard visitor was never told the page changed. On a
 * path-only change this scrolls to the top immediately, moves focus into
 * #main-content and writes the new h1 into a rendered polite live region.
 *
 * It deliberately does nothing on the first render, on fragment navigations
 * (the #brief and #scope contracts own their scroll offsets) and on a
 * Back/Forward popstate restore (the browser restores the previous scroll).
 */
// Layout effect so the destination paints at the top rather than jumping a
// frame later; the isomorphic alias keeps the server render warning-free.
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

// The stylesheet sets scroll-behavior: smooth, and an "auto" scrollTo still
// animates under it (~1 s on a tall page). Force an instant jump for the reset
// and restore the stylesheet's behaviour immediately.
function jumpToTop() {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  root.style.scrollBehavior = previous;
}

export function SoftNavigationReset() {
  const pathname = usePathname();
  const previousPath = useRef<string | null>(null);
  // The pathname the visitor clicked towards. A pathname change that did not
  // come from a click is a Back/Forward restore, where the browser owns the
  // scroll position and focus must not be moved.
  const pendingPath = useRef<string | null>(null);
  // Scroll offsets of pages the visitor left by a soft navigation. The click
  // resets to the top before the router commits, which means the browser's own
  // Back restore records 0; this map lets Back put the offset back.
  const savedScroll = useRef<Record<string, number>>({});
  // Incremented on every navigation so a restore loop or its late re-assert
  // from a previous entry cannot fire after the visitor has moved on.
  const restoreGeneration = useRef(0);
  // The live region is written imperatively: the Compiler lint rules reject
  // setState inside an effect, and this is a DOM announcement, not UI state.
  const announcer = useRef<HTMLDivElement>(null);

  // The App Router's pathname only commits once the destination payload has
  // loaded, so waiting for usePathname() leaves the visitor at the old offset
  // for up to ~1.2 s. A capture-phase click on a same-origin link that changes
  // the path (no fragment, no new tab) scrolls to the top immediately.
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      const href = anchor.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.pathname === window.location.pathname) return;
      if (url.hash) return;
      pendingPath.current = url.pathname;
      savedScroll.current[window.location.pathname] = window.scrollY;
      jumpToTop();
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useIsomorphicLayoutEffect(() => {
    const firstRender = previousPath.current === null;
    const pathChanged =
      previousPath.current !== null && previousPath.current !== pathname;
    previousPath.current = pathname;
    if (firstRender || !pathChanged) return;
    const generation = restoreGeneration.current + 1;
    restoreGeneration.current = generation;
    const clickedTowards = pendingPath.current === pathname;
    pendingPath.current = null;
    if (!clickedTowards) {
      const restore = savedScroll.current[pathname];
      if (restore === undefined) return;
      // The destination re-renders progressively: on the preview it is
      // shorter than the saved offset for a moment, so the reachable scroll
      // is clamped. Chase min(saved, maxScroll) and settle when the full
      // offset is reached; bounded to 8 s and abandoned on user input or a
      // newer navigation (generation guard above).
      const deadline = performance.now() + 8000;
      let settled = 0;
      let cancelled = false;
      const cancel = () => {
        cancelled = true;
      };
      const jumpTo = (top: number) => {
        const root = document.documentElement;
        const previous = root.style.scrollBehavior;
        root.style.scrollBehavior = "auto";
        window.scrollTo({ top, left: 0, behavior: "instant" as ScrollBehavior });
        root.style.scrollBehavior = previous;
      };
      const stop = () => {
        window.removeEventListener("wheel", cancel);
        window.removeEventListener("touchstart", cancel);
        window.removeEventListener("keydown", cancel);
      };
      const tryRestore = () => {
        if (cancelled || restoreGeneration.current !== generation) return;
        const maxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        if (maxScroll >= restore && Math.abs(window.scrollY - restore) <= 2) {
          settled += 1;
          if (settled >= 2) {
            stop();
            return;
          }
        } else {
          settled = 0;
          jumpTo(Math.min(restore, maxScroll));
        }
        if (performance.now() < deadline) {
          window.requestAnimationFrame(tryRestore);
        } else {
          stop();
        }
      };
      window.addEventListener("wheel", cancel, { passive: true, once: true });
      window.addEventListener("touchstart", cancel, { passive: true, once: true });
      window.addEventListener("keydown", cancel, { once: true });
      window.requestAnimationFrame(tryRestore);
      return;
    }
    if (window.location.hash) return;

    jumpToTop();

    const main = document.getElementById("main-content");
    if (main) {
      if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
      main.focus({ preventScroll: true });
    }
    // The new tree can still be settling when the pathname commits; wait for
    // its h1 (a few frames at most) before writing the announcement.
    let frames = 0;
    const announce = () => {
      const heading = main?.querySelector("h1")?.textContent?.trim() ?? "";
      if (announcer.current && (heading || frames > 60)) {
        announcer.current.textContent = heading || document.title;
        return;
      }
      frames += 1;
      window.requestAnimationFrame(announce);
    };
    window.requestAnimationFrame(announce);
  }, [pathname]);

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
      data-soft-navigation-announcer
      ref={announcer}
    />
  );
}
