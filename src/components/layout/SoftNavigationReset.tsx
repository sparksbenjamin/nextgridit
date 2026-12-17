"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

// The stylesheet sets scroll-behavior: smooth, and an "auto" scrollTo still
// animates under it (~1 s on a tall page). Force an instant jump and restore
// the stylesheet's behaviour immediately.
function jumpTo(top: number) {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  window.scrollTo({ top, left: 0, behavior: "instant" as ScrollBehavior });
  root.style.scrollBehavior = previous;
  lastUserScrollY = top;
}

const jumpToTop = () => jumpTo(0);

// R-724: the departure offset cannot be read when history is written. Something
// other than the visitor moves the page during a click: at 1440x900 the chain
// "scroll to 800 -> open the header More panel -> click Services" has already
// taken the window to 334 before the first pointerdown lands, and 800 -> 299 by
// the time the App Router calls pushState, so `window.scrollY` at the write
// stored an offset the visitor never chose and Back restored that instead. The
// offset the visitor actually reached has to be sampled from their own scrolling
// (wheel, touch, scroll keys) and from our own deliberate jumps, and remembered
// until the next navigation.
let lastUserScrollY = 0;
let userScrollFrame = 0;
// A click or a focus change can scroll the page by itself (opening the header
// "More" panel moved 1440x900 from 800 to 334). Scrolls inside this window are
// not the visitor's position and must not overwrite the remembered one.
let ignoreScrollUntil = 0;
function noteInteraction() {
  ignoreScrollUntil = performance.now() + 500;
}
function noteUserScroll() {
  if (userScrollFrame) return;
  // Sample after the input has been applied, so the value is where the visitor
  // landed rather than where they were when the event fired.
  userScrollFrame = window.requestAnimationFrame(() => {
    userScrollFrame = 0;
    if (performance.now() < ignoreScrollUntil) return;
    lastUserScrollY = window.scrollY;
  });
}

type HistoryListener = (to: string, from: string) => void;
const historyListeners = new Set<HistoryListener>();
let historyPatched = false;

// One patch for the document: report the URL of every history write, so the
// component can record the offset being left at the change itself rather than
// at the later pathname commit, by which time the App Router has scrolled.
function installHistoryListener(listener: HistoryListener) {
  if (!historyPatched) {
    historyPatched = true;
    for (const method of ["pushState", "replaceState"] as const) {
      const original = window.history[method].bind(window.history);
      window.history[method] = ((
        ...args: Parameters<History["pushState"]>
      ) => {
        const from = window.location.href;
        const result = original(...args);
        const to = window.location.href;
        if (from !== to) {
          historyListeners.forEach((entry) => entry(to, from));
        }
        return result;
      }) as History[typeof method];
    }
  }
  historyListeners.add(listener);
}

function removeHistoryListener(listener: HistoryListener) {
  historyListeners.delete(listener);
}

function keyOf(url: string) {
  const parsed = new URL(url, window.location.href);
  return parsed.pathname + parsed.search;
}

/**
 * R-342: a client-side route change used to leave the visitor at the old
 * scroll offset (up to ~1.2 s) with focus on <body> and no announcement, so a
 * screen-reader or keyboard visitor was never told the page changed.
 *
 * Forward click: the offset being left is recorded at the history write and
 * the page jumps to the top instantly; on the pathname commit focus moves
 * into #main-content and the new h1 is written into a polite live region.
 * Back/Forward: restore the offset recorded for the entry landed on.
 * Fragment navigations (#brief, #scope) keep their own offsets.
 */
export function SoftNavigationReset() {
  const pathname = usePathname();
  const previousPath = useRef<string | null>(null);
  const pending = useRef<"forward" | "history" | null>(null);
  const savedScroll = useRef<Record<string, number>>({});
  const restoreGeneration = useRef(0);
  // The live region is written imperatively: the Compiler lint rules reject
  // setState inside an effect, and this is a DOM announcement, not UI state.
  const announcer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onHistoryChange(to: string, from: string) {
      const next = new URL(to, window.location.href);
      const previous = new URL(from, window.location.href);
      if (next.pathname === previous.pathname) return;
      savedScroll.current[keyOf(from)] = lastUserScrollY;
      if (next.hash) {
        pending.current = null;
        return;
      }
      pending.current = "forward";
      jumpToTop();
    }
    function onPopState() {
      pending.current = "history";
    }
    installHistoryListener(onHistoryChange);
    window.addEventListener("popstate", onPopState);
    lastUserScrollY = window.scrollY;
    for (const type of ["wheel", "touchmove"] as const) {
      window.addEventListener(type, noteUserScroll, { passive: true, capture: true });
    }
    window.addEventListener("scroll", noteUserScroll, { passive: true });
    window.addEventListener("keydown", noteUserScroll, { capture: true });
    for (const type of ["pointerdown", "keydown", "focusin"] as const) {
      window.addEventListener(type, noteInteraction, { capture: true, passive: true });
    }
    // R-724: restoration is ours. Left on "auto", the browser restored its own
    // snapshot of the entry (taken mid-animation, the same wrong offset) after
    // the restore loop had already jumped, so which one won depended on timing.
    const previousScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => {
      removeHistoryListener(onHistoryChange);
      window.removeEventListener("popstate", onPopState);
      for (const type of ["wheel", "touchmove"] as const) {
        window.removeEventListener(type, noteUserScroll, true);
      }
      window.removeEventListener("scroll", noteUserScroll);
      window.removeEventListener("keydown", noteUserScroll, true);
      for (const type of ["pointerdown", "keydown", "focusin"] as const) {
        window.removeEventListener(type, noteInteraction, true);
      }
      window.history.scrollRestoration = previousScrollRestoration;
    };
  }, []);

  useIsomorphicLayoutEffect(() => {
    const firstRender = previousPath.current === null;
    const pathChanged =
      previousPath.current !== null && previousPath.current !== pathname;
    previousPath.current = pathname;
    if (firstRender || !pathChanged) return;
    if (window.location.hash) {
      pending.current = null;
      return;
    }
    const intent = pending.current;
    pending.current = null;
    const generation = restoreGeneration.current + 1;
    restoreGeneration.current = generation;

    if (intent === "history") {
      const target = savedScroll.current[keyOf(window.location.href)] ?? 0;
      // R-724: with scrollRestoration "manual" nobody else positions the entry,
      // so an entry we never scrolled (a destination we left straight away) must
      // be put at the top here — otherwise a Forward traversal inherits the
      // offset of the page it came from.
      if (target <= 0) {
        jumpTo(0);
        return;
      }
      let settled = 0;
      let cancelled = false;
      let timer = 0;
      const stop = () => {
        window.clearInterval(timer);
        window.removeEventListener("wheel", cancel);
        window.removeEventListener("touchstart", cancel);
        window.removeEventListener("keydown", cancel);
      };
      const cancel = () => {
        cancelled = true;
        stop();
      };
      window.addEventListener("wheel", cancel, { passive: true, once: true });
      window.addEventListener("touchstart", cancel, { passive: true, once: true });
      window.addEventListener("keydown", cancel, { once: true });
      // The destination renders progressively, so it is shorter than the
      // recorded offset for a moment and the reachable position is clamped.
      // Keep chasing until it fits, then settle; bounded to 12 s and abandoned
      // as soon as the visitor scrolls or another navigation starts.
      const deadline = performance.now() + 12_000;
      timer = window.setInterval(() => {
        if (cancelled || restoreGeneration.current !== generation) {
          stop();
          return;
        }
        if (Math.abs(window.scrollY - target) <= 2) {
          settled += 1;
          if (settled >= 3) stop();
          return;
        }
        settled = 0;
        const maxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        jumpTo(Math.min(target, maxScroll));
        if (performance.now() > deadline) stop();
      }, 100);
      return;
    }

    const main = document.getElementById("main-content");
    if (main) {
      if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
      main.focus({ preventScroll: true });
    }
    // R-708: after the route commits something in the tree still scrolls the
    // window to ~22 px on /services/ and /labs/ (10 px at 390) — the main box
    // starts at 59 px and #main-content's focus scroll-margin computes to 112 px,
    // so the leftover overlap lands exactly there and the breadcrumb ends up
    // fully behind the 81 px sticky header. A cold load of the same URL sits at
    // 0. Hold the top for a short window past the commit: the nudge arrives
    // ~120-190 ms in, so the guard re-asserts 0 on every frame for ~700 ms and
    // stands down at once on a wheel/touch/key or another navigation.
    if (main) {
      const started = performance.now();
      let cancelledNav = false;
      const stop = () => {
        cancelledNav = true;
        window.removeEventListener("wheel", stop);
        window.removeEventListener("touchstart", stop);
        window.removeEventListener("keydown", stop);
      };
      window.addEventListener("wheel", stop, { passive: true, once: true });
      window.addEventListener("touchstart", stop, { passive: true, once: true });
      window.addEventListener("keydown", stop, { once: true });
      const settleTop = () => {
        if (
          cancelledNav ||
          restoreGeneration.current !== generation ||
          performance.now() - started > 700
        ) {
          if (!cancelledNav) stop();
          return;
        }
        if (Math.round(window.scrollY) !== 0) jumpTo(0);
        window.requestAnimationFrame(settleTop);
      };
      window.requestAnimationFrame(settleTop);
    }
    // The destination tree can still be settling when the pathname commits;
    // wait a few frames for its h1 before writing the announcement.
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
