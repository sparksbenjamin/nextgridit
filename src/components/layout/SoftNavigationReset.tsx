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

// R-751: land on an anchor the way the browser would — the element's own
// scroll-margin-top is the header clearance, so it is subtracted from the target.
function jumpToAnchor(id: string) {
  const element = document.getElementById(id);
  if (!element) return false;
  const margin = Number.parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
  const top = element.getBoundingClientRect().top + window.scrollY - margin;
  jumpTo(Math.max(0, top));
  return true;
}

// R-724: the departure offset cannot be read when history is written. Something
// other than the visitor moves the page during a click: at 1440x900 the chain
// "scroll to 800 -> open the header More panel -> click Services" has already
// taken the window to 334 before the first pointerdown lands, and 800 -> 299 by
// the time the App Router calls pushState, so `window.scrollY` at the write
// stored an offset the visitor never chose and Back restored that instead. The
// offset the visitor actually reached has to be sampled from their own scrolling
// (wheel, touch, scroll keys) and from our own deliberate jumps, and remembered
// until the next navigation.
// R-751: "manual" restoration is what stops the browser's own snapshot from
// racing our restore loop, but it is a per-document setting and it also suppresses
// the browser's native restore when a Back crosses a *document* boundary. Setting
// it at mount therefore broke the plain-anchor journey (scroll 2,000 -> full load
// -> Back -> 0). It is now switched on only when we record a soft departure and
// switched back when the restore finishes, so a document we land in by a real
// navigation keeps its native restoration.
let manualRestoration = false;
let previousRestoration: ScrollRestoration = "auto";
function takeManualRestoration() {
  if (manualRestoration) return;
  previousRestoration = window.history.scrollRestoration;
  window.history.scrollRestoration = "manual";
  manualRestoration = true;
}
function restoreAutomaticRestoration() {
  if (!manualRestoration) return;
  window.history.scrollRestoration = previousRestoration;
  manualRestoration = false;
}

let lastUserScrollY = 0;
let userScrollFrame = 0;
// A click or a focus change can scroll the page by itself (opening the header
// "More" panel moved 1440x900 from 800 to 334, and clicking the header CTA moves
// it again). Those scrolls are not the visitor's position and must not overwrite
// the remembered one — but a fixed grace window is not enough: on a loaded machine
// the click's smooth scroll is still running when the window expires and the
// offset lands back at 334. The remembered position therefore stays frozen from a
// pointer press or a focus change until the visitor scrolls again themselves.
let suppressUntilNextInput = false;
function noteInteraction() {
  suppressUntilNextInput = true;
}
function sampleScroll() {
  if (userScrollFrame) return;
  // Sample after the input has been applied, so the value is where the visitor
  // landed rather than where they were when the event fired.
  userScrollFrame = window.requestAnimationFrame(() => {
    userScrollFrame = 0;
    if (suppressUntilNextInput) return;
    lastUserScrollY = window.scrollY;
  });
}
// Input that means the visitor is scrolling: it lifts the freeze and samples.
function noteUserScroll() {
  suppressUntilNextInput = false;
  sampleScroll();
}
// A bare scroll event can be ours (a click's focus scroll); it samples only when
// no press or focus change is holding the frozen position.
function noteScrollEvent() {
  sampleScroll();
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
  // R-751: same-document fragment entries. An in-page anchor click does not call
  // pushState, so it never reaches the history listener; it fires hashchange
  // instead, and a Back out of it never changes the pathname, so the layout effect
  // stays dormant. These entries are keyed by path + hash and restored separately.
  const savedHashScroll = useRef<Record<string, number>>({});
  const lastHash = useRef<string>("");
  const restoreGeneration = useRef(0);
  // The live region is written imperatively: the Compiler lint rules reject
  // setState inside an effect, and this is a DOM announcement, not UI state.
  const announcer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onHistoryChange(to: string, from: string) {
      const next = new URL(to, window.location.href);
      const previous = new URL(from, window.location.href);
      if (next.pathname === previous.pathname) {
        // R-751: Next intercepts an in-page anchor and writes it through history
        // rather than letting the browser do a native fragment navigation, so a
        // same-document hash change arrives here and not only as hashchange.
        if (next.hash !== previous.hash) {
          savedHashScroll.current[hashKeyOf(previous.hash)] = lastUserScrollY;
          lastHash.current = next.hash;
        }
        return;
      }
      savedScroll.current[keyOf(from)] = lastUserScrollY;
      takeManualRestoration();
      if (next.hash) {
        pending.current = null;
        return;
      }
      pending.current = "forward";
      jumpToTop();
    }
    function hashKeyOf(hash: string) {
      return keyOf(window.location.href) + hash;
    }
    function onHashChange() {
      const hashNow = window.location.hash;
      if (hashNow === lastHash.current) return;
      // Always record the entry being left: a traversal writes to the key it is
      // leaving and the restore below reads the key it is arriving at, so the two
      // never collide. Guarding on "is this a traversal" was wrong — Next writes
      // an in-page anchor through history and a popstate arrives first, which made
      // the anchor click look like a traversal and its departure was never stored.
      savedHashScroll.current[hashKeyOf(lastHash.current)] = lastUserScrollY;
      lastHash.current = hashNow;
    }
    function onPopState() {
      const normalisePath = (path: string) => path.replace(/\/+$/, "");
      const sameDocument =
        normalisePath(window.location.pathname) ===
        normalisePath(previousPath.current ?? "");
      // Only a traversal that changes the route is a route restore. An in-page
      // anchor also dispatches popstate, and treating that as "history" would
      // mislabel the next commit.
      if (!sameDocument) pending.current = "history";
      // R-751: a Back between the anchor and the page it was opened from never
      // changes the pathname, so the layout effect never runs for it — the hash
      // came off the URL and the viewport stayed at the anchor. Restore that
      // entry's recorded offset here. Entries that *do* carry a hash are left to
      // the browser's own fragment scroll, and a traversal that changes the route
      // is the layout effect's job.
      window.requestAnimationFrame(() => {
        // usePathname() drops the trailing slash while location.pathname keeps
        // it, so the comparison has to ignore it.
        if (!sameDocument) return;
        // hashchange owns lastHash: writing it here made the hashchange that
        // follows this popstate look like "nothing changed" and the departure for
        // the fragment entry was never recorded — which is why the guide template
        // (popstate arrives before hashchange there) stayed broken while the
        // product template worked.
        if (window.location.hash) return;
        const target = savedHashScroll.current[hashKeyOf("")];
        if (target !== undefined && Math.abs(window.scrollY - target) > 2) {
          jumpTo(target);
        }
      });
    }
    installHistoryListener(onHistoryChange);
    window.addEventListener("popstate", onPopState);
    lastHash.current = window.location.hash;
    window.addEventListener("hashchange", onHashChange);
    lastUserScrollY = window.scrollY;
    for (const type of ["wheel", "touchmove"] as const) {
      window.addEventListener(type, noteUserScroll, { passive: true, capture: true });
    }
    window.addEventListener("scroll", noteScrollEvent, { passive: true });
    window.addEventListener("keydown", noteUserScroll, { capture: true });
    for (const type of ["pointerdown", "focusin"] as const) {
      window.addEventListener(type, noteInteraction, { capture: true, passive: true });
    }
    return () => {
      removeHistoryListener(onHistoryChange);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("hashchange", onHashChange);
      for (const type of ["wheel", "touchmove"] as const) {
        window.removeEventListener(type, noteUserScroll, true);
      }
      window.removeEventListener("scroll", noteScrollEvent);
      window.removeEventListener("keydown", noteUserScroll, true);
      for (const type of ["pointerdown", "focusin"] as const) {
        window.removeEventListener(type, noteInteraction, true);
      }
      restoreAutomaticRestoration();
    };
  }, []);

  useIsomorphicLayoutEffect(() => {
    const firstRender = previousPath.current === null;
    const pathChanged =
      previousPath.current !== null && previousPath.current !== pathname;
    previousPath.current = pathname;
    if (firstRender || !pathChanged) return;
    const intent = pending.current;
    pending.current = null;
    // R-751: a fragment in the URL used to short-circuit here, which was right
    // for a click that lands on an anchor but wrong for a Back onto an entry
    // carrying one — the hash came back and the offset did not, so the visitor
    // landed at the top of a long page with the address bar pointing elsewhere.
    // Forward fragment navigations still hand off to the browser; a history
    // entry with a fragment goes through the restore below like any other.
    if (window.location.hash && intent !== "history") {
      return;
    }
    const generation = restoreGeneration.current + 1;
    restoreGeneration.current = generation;

    if (intent === "history") {
      const target = savedScroll.current[keyOf(window.location.href)] ?? 0;
      // R-724: with scrollRestoration "manual" nobody else positions the entry,
      // so an entry we never scrolled (a destination we left straight away) must
      // be put at the top here — otherwise a Forward traversal inherits the
      // offset of the page it came from. On a fragment entry with no record the
      // anchor is the honest destination, not the top.
      if (target <= 0) {
        const anchor = window.location.hash
          ? window.location.hash.slice(1)
          : "";
        if (!anchor || !jumpToAnchor(anchor)) jumpTo(0);
        return;
      }
      let settled = 0;
      let settledSince = 0;
      let cancelled = false;
      let timer = 0;
      const stop = () => {
        window.clearInterval(timer);
        window.removeEventListener("wheel", cancel);
        window.removeEventListener("touchstart", cancel);
        window.removeEventListener("keydown", cancel);
        restoreAutomaticRestoration();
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
          // R-751: arriving on an entry is not the same as having arrived. Long
          // pages reflow a few hundred ms in — a sticky rail or a lazily-sized
          // block above the anchor changes the document height and the offset
          // slips 50-60 px. Stopping at the first three clean frames left that
          // slip uncorrected, so the entry has to *stay* put for 700 ms before
          // the loop stands down.
          if (!settledSince) settledSince = performance.now();
          settled += 1;
          if (settled >= 3 && performance.now() - settledSince >= 700) stop();
          return;
        }
        settled = 0;
        settledSince = 0;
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
