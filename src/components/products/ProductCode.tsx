// R-741/R-744: a `pre.product-code` is an `overflow-x: auto` scroll container.
// axe's `scrollable-region-focusable` (serious, WCAG 2.1.1 / 2.1.3) requires such a
// region to be reachable by keyboard, or to contain focusable content; a bare
// code block is neither, so a keyboard-only visitor could never scroll it.
//
// One component for every product page keeps the rule in a single place: the
// element, its class and its children are unchanged, so layout, copy and the
// horizontal scroll are exactly as before — only `tabindex` is added. The focus
// ring comes from the site-wide `:focus-visible` rule (3px accent, 4px offset).
export function ProductCode({ children }: { children: React.ReactNode }) {
  return (
    <pre className="product-code" tabIndex={0}>
      {children}
    </pre>
  );
}
