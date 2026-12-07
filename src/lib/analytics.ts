// Minimal wrapper around the Umami tracker. The script tag renders only when
// NEXT_PUBLIC_UMAMI_WEBSITE_ID is set at build time, and the proxied origin is
// only reachable once activated, so every call here must be a silent no-op
// when the tracker is absent. Events carry no personal data (Analytics Plan
// taxonomy: the form_submit payload carries the referenceId only).
type UmamiGlobal = {
  track?: (name: string, data?: Record<string, string>) => void;
};

export function trackEvent(name: string, data?: Record<string, string>): void {
  const umami = (window as unknown as { umami?: UmamiGlobal }).umami;
  if (typeof umami?.track === "function") {
    umami.track(name, data);
  }
}
