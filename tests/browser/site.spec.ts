import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { services, siteConfig } from "../../src/lib/site-data";

const PRINT_PDF_TEXT = [
  "import sys",
  "from pypdf import PdfReader",
  "print(chr(10).join((p.extract_text() or '') for p in PdfReader(sys.argv[1]).pages))",
].join("\n");

function printPdfText(buffer: Buffer): string {
  const file = join(tmpdir(), `ng-print-${Date.now()}-${Math.random().toString(36).slice(2)}.pdf`);
  writeFileSync(file, buffer);
  try {
    return execFileSync("python3", ["-c", PRINT_PDF_TEXT, file], {
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
    });
  } finally {
    unlinkSync(file);
  }
}

const squash = (value: string) =>
  value.replace(/[\u00ad\u2010-\u2015]/g, "-").replace(/\s+/g, "");

const representativePages = [
  "/",
  "/services/",
  "/services/msp-transition/",
  "/about/",
  "/contact/",
  "/guides/",
  "/guides/why-local-dns-matters/",
  "/resources/policy-starter-kit/",
  "/resources/policy-starter-kit/password-and-mfa-policy/",
  "/industries/medical-offices/",
  "/service-areas/seneca-sc/",
  "/technologies/",
  "/technologies/microsoft-365/",
  "/labs/",
  "/products/aegis-waf/",
  "/faq/",
  "/services/network-wifi/",
  "/case-studies/",
  "/products/",
  "/products/aegis-ssh-mcp/",
  "/products/exposure-intelligence/",
  "/process/",
  "/compliance/",
  "/local-first/",
  "/company-facts/",
  "/project-fit/",
  "/privacy/",
];

for (const width of [320, 390, 768, 1024, 1100, 1440]) {
  test(`templates reflow and retain SEO signals at ${width}px`, async ({
    page,
  }) => {
    // This case walks every representative page; on a loaded machine the
    // walk outgrew the default 45s budget and reported a timeout instead of
    // a layout failure. Give it room without weakening any assertion.
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    const exceptions: string[] = [];
    page.on("pageerror", (error) => exceptions.push(error.message));
    for (const path of representativePages) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("h1"), path).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]'), path).toHaveAttribute(
        "href",
        `https://www.nextgridit.com${path}`,
      );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${path}: page overflow at ${width}`,
      ).toBe(true);
      expect(
        await page.locator('script[type="application/ld+json"]').count(),
        path,
      ).toBeGreaterThan(2);
      const overlaps = await page.locator(".header-row").evaluate((header) => {
        const boxes = [...header.children]
          .map((element) => element.getBoundingClientRect())
          .filter((rect) => rect.width && rect.height);
        return boxes.some((rect, index) =>
          boxes
            .slice(index + 1)
            .some(
              (other) =>
                rect.right > other.left + 1 && rect.left < other.right - 1,
            ),
        );
      });
      expect(overlaps, `${path}: header collision at ${width}`).toBe(false);
    }
    expect(exceptions).toEqual([]);
  });
}

test("every route serves HSTS and its own content security policy", async ({
  page,
  request,
}) => {
  // R-102 shipped HSTS in public/_headers. R-116 attaches the CSP in the Worker,
  // because Cloudflare Pages caps a _headers file at 100 rules and 2,000
  // characters per line and rejects an over-limit file silently — which is how
  // an earlier per-route attempt shipped and served nothing.
  //
  // Next ships its RSC payload inline and per route, so the policy is generated
  // per route from that route's own inline script hashes. This assertion checks
  // the served header against the served HTML, so a stale or missing route
  // policy fails here rather than in a visitor's console.
  const matrix = [
    "/",
    "/products/",
    "/products/aegis-waf/",
    "/services/",
    "/contact/",
    "/resources/",
    "/guides/why-local-dns-matters/",
    "/technologies/",
  ];

  const inlineHashes = (html: string) => {
    const hashes = new Set<string>();
    const pattern = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(html)) !== null) {
      const [, attrs, body] = match;
      if (/application\/ld\+json/.test(attrs)) continue;
      hashes.add(createHash("sha256").update(body, "utf8").digest("base64"));
    }
    return hashes;
  };

  for (const path of matrix) {
    const response = await request.get(path);
    expect(response.status(), `${path} status`).toBeLessThan(400);
    const headers = response.headers();
    expect(headers["strict-transport-security"], `${path} HSTS`).toBe(
      "max-age=2592000",
    );
    // R-830: production hosts must never carry a noindex header — that rule
    // is scoped to workers.dev preview URLs in out/_headers.
    expect(headers["x-robots-tag"], `${path} no X-Robots-Tag`).toBeUndefined();

    // R-830: each page's policy is baked into the document as a CSP <meta>
    // (the page is served by the asset layer, not the Worker), and the
    // site-wide _headers rule carries what a meta cannot: frame-ancestors.
    const siteWide = headers["content-security-policy"] ?? "";
    expect(siteWide, `${path} site-wide frame-ancestors`).toBe(
      "frame-ancestors 'none'",
    );

    const html = await response.text();
    const metaMatch = html.match(
      /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/,
    );
    expect(metaMatch, `${path} carries a CSP meta`).toBeTruthy();
    const csp = metaMatch![1]
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, "&");
    // The meta must precede any script in the document, or a script could
    // run before the policy applies.
    expect(
      html.indexOf(metaMatch![0]),
      `${path} CSP meta precedes the first script`,
    ).toBeLessThan(html.indexOf("<script"));
    expect(csp, `${path} object-src`).toContain("object-src 'none'");
    expect(csp, `${path} base-uri`).toContain("base-uri 'self'");
    expect(csp, `${path} form-action`).toContain("form-action 'self'");
    // R-720: the Freshsales tracker (fw-cdn.com) answered 403 Access Denied
    // on every page and was removed, so its host must not stay allow-listed.
    expect(csp, `${path} script hosts named exactly`).toContain(
      "script-src 'self' https://static.cloudflareinsights.com",
    );
    expect(csp, `${path} no Freshsales host`).not.toContain("fw-cdn.com");
    // Cloudflare injects its analytics beacon at the edge, which the local
    // preview cannot show; it is named from the live inventory (R-121).
    expect(csp, `${path} edge beacon host named exactly`).toContain(
      "https://static.cloudflareinsights.com",
    );
    expect(csp, `${path} edge beacon endpoint`).toContain(
      "connect-src 'self' https://cloudflareinsights.com",
    );
    expect(csp, `${path} no wildcard host`).not.toMatch(/https:\/\/\*|\s\*;/);
    expect(csp, `${path} no unsafe-eval`).not.toContain("unsafe-eval");
    // A meta element cannot carry frame-ancestors; it lives in the header.
    expect(csp, `${path} meta carries no frame-ancestors`).not.toContain(
      "frame-ancestors",
    );

    // Every inline script the page actually serves must be hashed in the
    // meta, and the meta must not carry hashes for scripts that are gone.
    const served = inlineHashes(html);
    const declared = new Set(
      [...csp.matchAll(/'sha256-([^']+)'/g)].map((match) => match[1]),
    );
    expect(declared.size, `${path} declares hashes`).toBeGreaterThan(5);
    expect(
      [...served].filter((hash) => !declared.has(hash)),
      `${path} inline scripts missing from the policy`,
    ).toEqual([]);
    expect(
      [...declared].filter((hash) => !served.has(hash)),
      `${path} policy hashes that no longer match a script`,
    ).toEqual([]);
  }

  // An unknown path is served the 404 document. It carries its own CSP meta
  // (the 404 is an exported page with its own inline scripts) plus the
  // site-wide frame-ancestors header rule.
  const notFound = await request.get("/definitely-not-a-page-r116/");
  expect(notFound.status()).toBe(404);
  expect(notFound.headers()["content-security-policy"] ?? "").toContain(
    "frame-ancestors 'none'",
  );
  const notFoundHtml = await notFound.text();
  expect(
    notFoundHtml.match(/<meta http-equiv="Content-Security-Policy"/),
    "404 carries a CSP meta",
  ).toBeTruthy();

  // No policy violation and no policy console error while the page matrix,
  // including the contact page in all four states, actually renders.
  const violations: string[] = [];
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /content security policy/i.test(message.text())
    ) {
      violations.push(message.text().slice(0, 160));
    }
  });
  await page.addInitScript(() => {
    (window as unknown as { __cspViolations: string[] }).__cspViolations = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { __cspViolations: string[] }).__cspViolations.push(
        `${event.violatedDirective} ${event.blockedURI}`,
      );
    });
  });
  const states = [
    "/",
    "/services/",
    "/products/aegis-waf/",
    "/contact/",
    "/contact/#brief",
    "/contact/#book",
    "/contact/#agent",
  ];
  for (const path of states) {
    const pathname = path.split("#")[0];
    const fragment = path.includes("#") ? `#${path.split("#")[1]}` : "";
    await page.goto(`${pathname}${fragment}`);
    await page.waitForTimeout(700);
    const fired = await page.evaluate(
      () =>
        (window as unknown as { __cspViolations: string[] }).__cspViolations,
    );
    expect(fired, `${path} securitypolicyviolation events`).toEqual([]);
  }
  expect(violations, "no CSP console errors").toEqual([]);
});

test("all sitemap destinations are served; missing routes and legacy redirects work", async ({
  request,
}) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => new URL(match[1]).pathname,
  );
  expect(paths.length).toBeGreaterThan(70);
  for (let index = 0; index < paths.length; index += 4) {
    await Promise.all(
      paths.slice(index, index + 4).map(async (path) => {
        const response = await request.get(path);
        expect(response.status(), path).toBe(200);
        expect(await response.text(), path).toContain(
          'type="application/ld+json"',
        );
      }),
    );
  }
  for (const path of [
    "/does-not-exist/",
    "/services/does-not-exist/",
    "/guides/does-not-exist/",
  ])
    expect((await request.get(path)).status()).toBe(404);
  // R-830: pages are served by the asset layer, whose trailing-slash
  // normalization is a native 307 (the Worker used to rewrite it to 308).
  // One hop to the same destination; 307-not-308 is the documented trade-off.
  for (const path of ["/about", "/about.html", "/about/index.html"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe("/about/");
  }
  const legacy = await request.get("/services/security-hardening/", {
    maxRedirects: 0,
  });
  expect(legacy.status()).toBe(301);
  expect(legacy.headers().location).toBe("/services/infrastructure-hardening/");
});

test("the about page portrait loads under the content security policy", async ({
  page,
}) => {
  // R-128: the portrait was hot-linked to github.com, so the route CSP
  // (img-src 'self' data:) blocked it and the founder image was broken live.
  // It is now a first-party asset; this guard catches both a blocked image and
  // a reintroduced third-party source.
  await page.addInitScript(() => {
    (window as unknown as { __imgViolations: string[] }).__imgViolations = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { __imgViolations: string[] }).__imgViolations.push(
        `${event.violatedDirective} ${event.blockedURI}`,
      );
    });
  });
  const thirdParty: string[] = [];
  page.on("request", (request) => {
    const host = new URL(request.url()).hostname;
    if (/github\.com$|githubusercontent\.com$/.test(host)) {
      thirdParty.push(request.url());
    }
  });

  await page.goto("/about/");
  const portrait = page.locator(
    'img[alt="Benjamin Sparks, IT consultant and senior security analyst"]',
  );
  await expect(portrait).toHaveCount(1);
  await expect(portrait).toHaveJSProperty("complete", true);
  const measured = await portrait.evaluate((element: HTMLImageElement) => {
    const box = element.getBoundingClientRect();
    return {
      naturalWidth: element.naturalWidth,
      naturalHeight: element.naturalHeight,
      src: element.getAttribute("src"),
      width: Math.round(box.width),
      height: Math.round(box.height),
    };
  });
  expect(measured.naturalWidth, "the portrait decoded").toBeGreaterThan(0);
  expect(measured.src).toMatch(/^\/images\//);
  expect(measured.width).toBe(170);
  expect(measured.height).toBe(170);

  const violations = await page.evaluate(
    () => (window as unknown as { __imgViolations: string[] }).__imgViolations,
  );
  expect(violations, "no img-src violation").toEqual([]);
  expect(thirdParty, "no request to github.com").toEqual([]);
});

test("the about page body links into the service pages", async ({
  page,
  request,
}) => {
  // R-215: the documented /about/ -> service -> /contact/#brief journey had no
  // in-body service link, so the body copy named four service areas with no way
  // to act on any of them. This guards the visible, keyboard-reachable link.
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/about/");

    const links = page.locator('main a[href^="/services/"]');
    expect(
      await links.count(),
      `about service links at ${viewport.width}px`,
    ).toBeGreaterThanOrEqual(1);

    const first = links.first();
    await expect(first, `about service link visible at ${viewport.width}px`).toBeVisible();
    const href = await first.getAttribute("href");
    expect(href, "about service link target").toMatch(/^\/services\/[a-z0-9-]+\/$/);

    // Tab from the top of the document instead of focusing programmatically, so
    // the assertion covers the keyboard path a visitor actually uses.
    let reached = false;
    for (let press = 0; press < 120; press += 1) {
      await page.keyboard.press("Tab");
      reached = await page.evaluate(() => {
        const active = document.activeElement as HTMLAnchorElement | null;
        return Boolean(
          active &&
            active.tagName === "A" &&
            active.closest("main") &&
            (active.getAttribute("href") ?? "").startsWith("/services/"),
        );
      });
      if (reached) break;
    }
    expect(
      reached,
      `about service link is Tab-reachable at ${viewport.width}px`,
    ).toBe(true);

    const ring = await page.evaluate(() => {
      const node = document.activeElement as HTMLElement;
      const style = getComputedStyle(node);
      return {
        focusVisible: node.matches(":focus-visible"),
        width: parseFloat(style.outlineWidth || "0"),
        style: style.outlineStyle,
      };
    });
    expect(ring.focusVisible, `about service link focus-visible at ${viewport.width}px`).toBe(true);
    expect(ring.style, "about service link ring style").toBe("solid");
    expect(ring.width, "about service link ring width").toBeGreaterThanOrEqual(3);

    const focusedHref = await page.evaluate(
      () =>
        (document.activeElement as HTMLAnchorElement | null)?.getAttribute(
          "href",
        ) ?? null,
    );
    expect(focusedHref, "the focused link is the body service link").toBe(href);

    // One hop: the target answers 200 with no redirect in front of it.
    const direct = await request.get(href!, { maxRedirects: 0 });
    expect(direct.status(), `${href} serves 200 in one hop`).toBe(200);

    await page.keyboard.press("Enter");
    await page.waitForURL(`**${href}`, { timeout: 10000 });
    expect(
      new URL(page.url()).pathname,
      `about service link lands ${href} in one hop`,
    ).toBe(href);
  }
});

test("mobile navigation supports Escape, resize, and route changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Open navigation menu" });
  await trigger.click();
  await expect(page.locator("#main-content")).toHaveAttribute("inert", "");
  await expect(page.locator("#mobile-navigation")).toBeVisible();
  await expect(
    page
      .locator("#mobile-navigation")
      .getByRole("link", { name: "Compliance (HIPAA / NIST)" }),
  ).toBeVisible();
  await page
    .locator("#mobile-navigation")
    .getByRole("link", { name: "AI Implementation", exact: true })
    .focus();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.locator("#main-content")).not.toHaveAttribute("inert", "");
  await trigger.click();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.locator("#mobile-navigation")).toBeHidden();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );
  const desktop = page
    .locator(".desktop-nav")
    .getByRole("link", { name: "MSP Transitions", exact: true });
  await desktop.click();
  await expect(page).toHaveURL(/\/services\/msp-transition\/$/);
});

test("navigation marks exactly the current page with aria-current", async ({
  page,
}) => {
  const routes = [
    "/services/cybersecurity-services/",
    "/products/",
    "/resources/",
  ];
  for (const route of routes) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(route);
    expect(
      await page
        .locator('.desktop-nav a.nav-link[aria-current="page"]')
        .count(),
      `exactly one desktop current link on ${route}`,
    ).toBe(1);
    expect(
      await page.locator('a[aria-current="page"]').count(),
      `exactly one current link document-wide on ${route}`,
    ).toBe(1);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator(".menu-trigger").click();
    await expect(page.locator("#mobile-navigation")).toBeVisible();
    expect(
      await page.locator('#mobile-navigation a[aria-current="page"]').count(),
      `exactly one drawer current link on ${route}`,
    ).toBe(1);
    await page.keyboard.press("Escape");
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/guides/m365-security-basics-every-business-should-know/");
  expect(
    await page.locator('a[aria-current="page"]').count(),
    "no aria-current on a non-nav guide page",
  ).toBe(0);
});

test("services hub lists every service and the schema count matches the cards", async ({
  page,
}) => {
  await page.goto("/services/");
  for (const service of services) {
    const card = page.locator(
      `main .service-card[href^="/services/${service.slug}/"]`,
    );
    await expect(card, `card for ${service.slug}`).toHaveCount(1);
    // R-592: every card deep-links to its scope section, including ai-security,
    // whose page has carried id="scope" since 41290f5 introduced the lone
    // fragment-less card.
    const expectedHref = `/services/${service.slug}/#scope`;
    await expect(card, `href for ${service.slug}`).toHaveAttribute(
      "href",
      expectedHref,
    );
  }
  const cards = await page.locator("main .service-card").count();
  expect(cards).toBe(services.length);

  // R-592: no card may be the lone fragment-less link, and every target must
  // actually carry the scope section the fragment points at.
  const hrefs = await page.evaluate(() =>
    [...document.querySelectorAll("a.service-card")].map((a) => a.getAttribute("href") ?? ""),
  );
  expect(hrefs.length, "service-card count").toBe(18);
  expect(
    hrefs.filter((href) => !href.includes("#scope")),
    "every service-card href carries #scope",
  ).toEqual([]);
  for (const href of hrefs) {
    const target = await page.request.get(href);
    expect(target.status(), `${href} answers 200`).toBe(200);
    expect(await target.text(), `${href} contains id="scope"`).toContain('id="scope"');
  }
  const schema = await page
    .locator("script#services-collection-schema")
    .textContent();
  const data = JSON.parse(schema ?? "{}");
  expect(data.mainEntity.numberOfItems).toBe(cards);
  expect(data.mainEntity.itemListElement).toHaveLength(cards);
  // Keyboard journey: the umbrella card is reachable and focusable.
  const umbrella = page.locator(
    'main .service-card[href^="/services/cybersecurity-services/"]',
  );
  await umbrella.focus();
  await expect(umbrella).toBeFocused();
  await expect(umbrella).toBeInViewport();
});

test("themes apply to all main surfaces, persist, and work without storage", async ({
  page,
}) => {
  await page.goto("/");
  const lightBackground = await page
    .locator("body")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  await page
    .locator("footer")
    .getByRole("button", { name: "Dark", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(
    await page
      .locator("body")
      .evaluate((element) => getComputedStyle(element).backgroundColor),
  ).not.toBe(lightBackground);
  await page.goto("/services/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("Storage unavailable");
      },
    }),
  );
  await page.goto("/");
  await page
    .locator("footer")
    .getByRole("button", { name: "Dark", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("header CTA opens the written brief and the booking fallback still works", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const path of ["/", "/services/msp-transition/", "/contact/"]) {
    await page.goto(path);
    await expect(page.locator(".header-cta")).toHaveAttribute(
      "href",
      "/contact/#brief",
    );
  }
  // Queue 03: the validated booking path stays until form delivery is proven.
  await page.goto("/services/msp-transition/");
  const bookingLinks = page.locator(`main a[href="${siteConfig.bookingUrl}"]`);
  expect(await bookingLinks.count()).toBeGreaterThan(0);
  // Contact opens on the brief; the booking tab still deep links.
  await page.goto("/contact/");
  await expect(
    page.getByRole("tab", { name: "Send a project brief" }),
  ).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Book a working session" }).click();
  await expect(page.locator("#book-panel")).toBeVisible();
  await page.route(siteConfig.bookingUrl, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<h1>Booking destination test</h1>",
    }),
  );
  await page.getByRole("link", { name: "Choose a time", exact: true }).click();
  await expect(page).toHaveURL(siteConfig.bookingUrl);
});

test("contact deep links land below the sticky header at every viewport", async ({
  page,
}) => {
  const cases = [
    { hash: "#brief", target: "#brief", width: 1440, height: 900 },
    { hash: "#brief", target: "#brief", width: 390, height: 844 },
    { hash: "#book", target: "#book-panel", width: 1440, height: 900 },
    { hash: "#book", target: "#book-panel", width: 390, height: 844 },
    { hash: "#agent", target: "#agent", width: 1440, height: 900 },
    { hash: "#agent", target: "#agent", width: 390, height: 844 },
  ];

  for (const testCase of cases) {
    await page.setViewportSize({
      width: testCase.width,
      height: testCase.height,
    });
    // Fresh document per case: a same-URL goto for a repeated hash would keep
    // the previous scroll position and not exercise the load path.
    // R-720: page.reload() did not give a fresh load either — the browser
    // restored the previous case's scroll offset after the alignment pass ran
    // (#book at 390 sat at the 1440 case's y=583), so the gap was whatever that
    // leftover offset produced. A blank hop is a true direct load.
    await page.goto("about:blank");
    await page.goto(`/contact/${testCase.hash}`);
    const measure = () =>
      page.evaluate((selector) => {
        const target = document.querySelector(selector);
        const header = document.querySelector(".site-header");
        if (!target) return null;
        return {
          targetTop: target.getBoundingClientRect().top,
          headerBottom: header ? header.getBoundingClientRect().bottom : 0,
        };
      }, testCase.target);

    // The alignment pass runs after hydration and once more on window load, so
    // poll until the position settles instead of reading mid-scroll.
    await expect
      .poll(
        async () => {
          const geometry = await measure();
          if (!geometry) return Number.POSITIVE_INFINITY;
          return geometry.targetTop - geometry.headerBottom;
        },
        { timeout: 10000 },
      )
      .toBeGreaterThanOrEqual(15.5);
    const geometry = await measure();
    expect(geometry, `${testCase.target} exists`).not.toBeNull();
    expect(
      geometry!.targetTop,
      `${testCase.hash} at ${testCase.width}x${testCase.height} clears the header`,
    ).toBeGreaterThanOrEqual(geometry!.headerBottom + 15.5);
  }

  // The brief's first required field must also be fully visible, not just the
  // form's top edge.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/contact/#brief");
  const labelBox = await page.locator('label[for="problem"]').boundingBox();
  expect(labelBox).not.toBeNull();
  expect(labelBox!.y).toBeGreaterThanOrEqual(0);
  expect(labelBox!.y + labelBox!.height).toBeLessThanOrEqual(900);
});

test("contact validates input, preserves failures, prevents duplicate sends, and confirms accepted delivery", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contact/");
  await expect(page.locator(".mobile-contact-bar")).toHaveCount(0);
  await expect(
    page.getByRole("tab", { name: "Send a project brief" }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#brief-panel")).toBeVisible();
  // Exercise the actual Worker origin/validation path without sending email.
  const invalidResponse = await page.evaluate(
    async () =>
      (
        await fetch("/api/contact", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: "{}",
        })
      ).status,
  );
  expect(invalidResponse).toBe(400);
  await page.getByRole("button", { name: "Send the brief" }).click();
  expect(
    await page
      .locator("#email")
      .evaluate((element: HTMLInputElement) => element.validity.valueMissing),
  ).toBe(true);
  await page.locator("#name").fill("Browser Verification");
  await page.locator("#email").fill("visitor@example.com");
  await page
    .locator("#problem")
    .fill("Please help plan a network upgrade in Seneca.");
  await page.locator(".form-details summary").click();
  await page.locator("#company").fill("Browser verification");
  await page.locator("#phone").fill("(864) 555-0100");
  await page.locator("#consent").check();
  await page.route("**/api/contact", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: '{"error":"Unavailable"}',
    }),
  );
  await page.getByRole("button", { name: "Send the brief" }).click();
  await expect(page.locator(".contact-form").getByRole("alert")).toContainText(
    "couldn’t confirm delivery",
  );
  await expect(page.locator("#problem")).toHaveValue(
    "Please help plan a network upgrade in Seneca.",
  );
  await expect(
    page.getByRole("link", { name: "open a pre-filled email" }),
  ).toHaveAttribute("href", /^mailto:/);
  await page.unroute("**/api/contact");
  let sends = 0;
  await page.route("**/api/contact", async (route) => {
    sends += 1;
    await new Promise((resolve) => setTimeout(resolve, 350));
    await route.fulfill({
      status: 202,
      contentType: "application/json",
      body: '{"ok":true,"reference":"NGI-20261205-ABC123"}',
    });
  });
  await page.getByRole("button", { name: "Send the brief" }).click();
  await expect(
    page.getByRole("button", { name: "Sending your brief…" }),
  ).toBeDisabled();
  await expect(page.locator(".contact-form").getByRole("status")).toContainText(
    "We received your brief",
  );
  await expect(page.locator(".contact-form").getByRole("status")).toContainText(
    "NGI-20261205-ABC123",
  );
  await expect(page.locator("#problem")).toHaveValue("");
  expect(sends).toBe(1);
});

test("sticky booking bar waits until the hero CTA scrolls out of view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const bar = page.locator(".mobile-contact-bar");
  await expect(bar).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, 1600));
  await expect(bar).toBeVisible();
});

test("technology filters combine, expose an empty state, and reset", async ({
  page,
}) => {
  await page.goto("/technologies/");
  const initialStatus = await page.getByRole("status").textContent();
  await page.locator("#technology-filter").fill("Microsoft 365");
  await expect(page.getByRole("status")).toContainText("Showing 1 of");
  await page.locator("#technology-filter").fill("unmatched-platform-12345");
  await expect(
    page.getByRole("heading", { name: "No direct matches." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect(page.getByRole("status")).toHaveText(initialStatus!);
  await page
    .getByRole("button", { name: "Networking and Wi-Fi", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Networking and Wi-Fi", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.locator("#technology-filter").fill("Wi-Fi");
  await expect(page.getByRole("status")).not.toContainText("Showing 0");
});

// R-185: normalised main-body sameness. The defect was filed against Python's
// difflib.SequenceMatcher, so this is that algorithm exactly - Ratcliff/Obershelp
// with the same autojunk popularity cutoff and the same two extension passes
// (matching non-junk then matching junk around the best block). Verified against
// difflib on the same strings: the ratios agree to four decimals.
function sequenceRatio(a: string, b: string): number {
  const total = a.length + b.length;
  if (total === 0) return 1;

  const positions = new Map<string, number[]>();
  for (let i = 0; i < b.length; i += 1) {
    const list = positions.get(b[i]);
    if (list) list.push(i);
    else positions.set(b[i], [i]);
  }
  // difflib's autojunk: elements appearing in more than 1% of b are treated as
  // junk and dropped from the index, then re-admitted by the extension passes.
  const junk = new Set<string>();
  if (b.length >= 200) {
    const popularityTest = Math.floor(b.length / 100) + 1;
    for (const [char, list] of [...positions]) {
      if (list.length > popularityTest) {
        positions.delete(char);
        junk.add(char);
      }
    }
  }
  const isJunk = (char: string) => junk.has(char);

  let matches = 0;
  const queue: Array<[number, number, number, number]> = [
    [0, a.length, 0, b.length],
  ];
  while (queue.length) {
    const [alo, ahi, blo, bhi] = queue.pop()!;
    let besti = alo;
    let bestj = blo;
    let bestsize = 0;
    let previous = new Map<number, number>();
    for (let i = alo; i < ahi; i += 1) {
      const current = new Map<number, number>();
      for (const j of positions.get(a[i]) ?? []) {
        if (j < blo) continue;
        if (j >= bhi) break;
        const size = (previous.get(j - 1) ?? 0) + 1;
        current.set(j, size);
        if (size > bestsize) {
          besti = i - size + 1;
          bestj = j - size + 1;
          bestsize = size;
        }
      }
      previous = current;
    }
    // Extend over matching non-junk on both sides...
    while (
      besti > alo &&
      bestj > blo &&
      !isJunk(b[bestj - 1]) &&
      a[besti - 1] === b[bestj - 1]
    ) {
      besti -= 1;
      bestj -= 1;
      bestsize += 1;
    }
    while (
      besti + bestsize < ahi &&
      bestj + bestsize < bhi &&
      !isJunk(b[bestj + bestsize]) &&
      a[besti + bestsize] === b[bestj + bestsize]
    ) {
      bestsize += 1;
    }
    // ...then swallow matching junk around it, which is what lets an all-junk
    // region still count as a match.
    while (
      besti > alo &&
      bestj > blo &&
      isJunk(b[bestj - 1]) &&
      a[besti - 1] === b[bestj - 1]
    ) {
      besti -= 1;
      bestj -= 1;
      bestsize += 1;
    }
    while (
      besti + bestsize < ahi &&
      bestj + bestsize < bhi &&
      isJunk(b[bestj + bestsize]) &&
      a[besti + bestsize] === b[bestj + bestsize]
    ) {
      bestsize += 1;
    }
    if (bestsize) {
      matches += bestsize;
      if (alo < besti && blo < bestj) queue.push([alo, besti, blo, bestj]);
      if (besti + bestsize < ahi && bestj + bestsize < bhi) {
        queue.push([besti + bestsize, ahi, bestj + bestsize, bhi]);
      }
    }
  }
  return (2 * matches) / total;
}

function normaliseMainText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

test("technology and guide pages return to their hub from the body", async ({
  page,
}) => {
  // R-188 / R-189: on the technology reference pages the only /services/ path
  // was the header or the footer, and on guide articles there was no path back
  // to /guides/ in main at all. Both families now carry an in-body hub link
  // above the footer; this walks it for real - it must be visible, sit above the
  // footer, focus with the site's 3 px ring, and resolve 200 in one hop.
  const cases = [
    {
      path: "/technologies/entra-id/",
      href: "/services/",
      text: "All services",
    },
    {
      path: "/technologies/active-directory/",
      href: "/services/",
      text: "All services",
    },
    ...[
      "hipaa-security-assessment-checklist",
      "how-to-transition-away-from-your-msp",
      "m365-security-basics-every-business-should-know",
      "network-segmentation-for-small-businesses",
      "what-to-do-when-your-it-vendor-walks-away",
      "why-local-dhcp-matters",
      "why-local-dns-matters",
      "why-local-network-monitoring-matters",
      "why-local-ntp-matters",
      "why-local-syslog-matters",
      "why-your-small-business-needs-a-vulnerability-assessment",
    ].map((slug) => ({
      path: `/guides/${slug}/`,
      href: "/guides/",
      text: "All guides",
    })),
  ] as const;

  for (const { path, href, text } of cases) {
    await page.goto(`${path}?cb=r188`);
    await page.evaluate(() => document.fonts.ready);

    const links = page.locator(`main a[href="${href}"]`);
    const count = await links.count();
    expect(count, `${path} has an in-body ${href} link`).toBeGreaterThanOrEqual(
      1,
    );

    const link = links.filter({ hasText: text }).first();
    await expect(link, `${path} hub link labelled ${text}`).toBeVisible();
    await expect(link).toHaveText(new RegExp(text));

    const aboveFooter = await link.evaluate((node) => {
      const footer = document.querySelector(
        "footer, .site-footer, #site-footer",
      );
      if (!footer) return null;
      const linkRect = node.getBoundingClientRect();
      const footerRect = footer.getBoundingClientRect();
      return {
        linkTop: linkRect.top + window.scrollY,
        footerTop: footerRect.top + window.scrollY,
      };
    });
    expect(aboveFooter, `${path} has a footer`).not.toBeNull();
    expect(
      aboveFooter!.linkTop,
      `${path} hub link is above the footer`,
    ).toBeLessThan(aboveFooter!.footerTop);

    await link.focus();
    const ring = await link.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        focusVisible: node.matches(":focus-visible"),
        width: parseFloat(style.outlineWidth || "0"),
        style: style.outlineStyle,
      };
    });
    expect(ring.focusVisible, `${path} focus-visible on the hub link`).toBe(
      true,
    );
    expect(ring.style, `${path} ring style`).toBe("solid");
    expect(ring.width, `${path} ring width`).toBeGreaterThanOrEqual(3);

    await page.keyboard.press("Enter");
    await page.waitForURL(`**${href}`, { timeout: 10000 });
    expect(new URL(page.url()).pathname, `${path} hub return is one hop`).toBe(
      href,
    );
  }
});

test("the product BreadcrumbList matches the visible trail on every route", async ({
  page,
}) => {
  // R-191 / the R-187 follow-up: /products/aegis-waf/ published Home -> Aegis WAF
  // while every product route renders Products -> own name, so the one route's
  // structured data disagreed with what the page shows. All eight now publish the
  // same three-item trail, and this reads the JSON-LD back rather than trusting it.
  const products = [
    ["aegis-ai-dlp", "Aegis AI DLP"],
    ["aegis-api-mcp", "Aegis API-MCP"],
    ["aegis-dns", "Aegis DNS"],
    ["aegis-ssh-mcp", "Aegis SSH-MCP"],
    ["aegis-waf", "Aegis WAF"],
    ["dns-blocking", "DNS Blocking"],
    ["exploit-detections", "Exploit Detections"],
    ["exposure-intelligence", "Exposure Intelligence"],
  ] as const;

  for (const [slug, name] of products) {
    const label = `/products/${slug}/`;
    await page.goto(`${label}?cb=r191`);
    await page.evaluate(() => document.fonts.ready);

    const schema = await page.evaluate(() => {
      const blocks = [
        ...document.querySelectorAll('script[type="application/ld+json"]'),
      ];
      for (const block of blocks) {
        let data: unknown;
        try {
          data = JSON.parse(block.textContent ?? "");
        } catch {
          continue;
        }
        const nodes = Array.isArray(data) ? data : [data];
        const match = nodes.find(
          (node) =>
            node &&
            typeof node === "object" &&
            (node as { "@type"?: string })["@type"] === "BreadcrumbList",
        ) as
          | {
              itemListElement?: Array<{
                position?: number;
                name?: string;
                item?: string;
              }>;
            }
          | undefined;
        if (match) {
          return (match.itemListElement ?? []).map((item) => ({
            position: item.position,
            name: item.name ?? "",
            item: item.item ?? "",
          }));
        }
      }
      return null;
    });

    expect(schema, `${label} publishes a BreadcrumbList`).not.toBeNull();
    expect(
      schema!.map((entry) => entry.name),
      `${label} schema trail names`,
    ).toEqual(["Home", "Products", name]);
    expect(
      schema!.map((entry) => entry.position),
      `${label} schema positions`,
    ).toEqual([1, 2, 3]);
    expect(schema![0].item, `${label} home item`).toBe(
      "https://www.nextgridit.com/",
    );
    expect(schema![1].item, `${label} products item`).toBe(
      "https://www.nextgridit.com/products/",
    );
    expect(schema![2].item, `${label} own item`).toBe(
      `https://www.nextgridit.com/products/${slug}/`,
    );

    // R-539: the visible trail is the schema list verbatim — Home, Products,
    // then the page. It used to drop the Home hop, which left the two-item
    // trail disagreeing with this three-item BreadcrumbList.
    const visible = await page.evaluate(() => {
      const nav = document.querySelector('main nav[aria-label="Breadcrumb"]');
      if (!nav) return null;
      const links = [...nav.querySelectorAll("a")];
      const current = nav.querySelector('[aria-current="page"]');
      return {
        href: links[1]?.getAttribute("href") ?? null,
        linkText: (links[1]?.textContent ?? "").trim(),
        homeHref: links[0]?.getAttribute("href") ?? null,
        homeText: (links[0]?.textContent ?? "").trim(),
        currentText: (current?.textContent ?? "").trim(),
        currentIsLink: current?.tagName === "A",
      };
    });
    expect(visible, `${label} visible breadcrumb`).not.toBeNull();
    expect(visible!.homeHref, `${label} visible Home href`).toBe("/");
    expect(visible!.homeText, `${label} visible Home label`).toBe("Home");
    expect(visible!.href, `${label} visible hub href`).toBe("/products/");
    expect(visible!.linkText, `${label} visible hub label`).toBe("Products");
    expect(visible!.currentText, `${label} visible current name`).toBe(name);
    expect(visible!.currentIsLink, `${label} visible current is text`).toBe(
      false,
    );
  }

  // The ring and the one-hop return are asserted for the route the defect named,
  // so this test stands on its own even if the eight-route trail test changes.
  await page.goto("/products/aegis-waf/?cb=r191-ring");
  const hub = page
    .locator('main nav[aria-label="Breadcrumb"] a[href="/products/"]')
    .first();
  await hub.focus();
  const ring = await hub.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      focusVisible: node.matches(":focus-visible"),
      width: parseFloat(style.outlineWidth || "0"),
      style: style.outlineStyle,
    };
  });
  expect(ring.focusVisible, "aegis-waf hub link focus-visible").toBe(true);
  expect(ring.style, "aegis-waf hub link ring style").toBe("solid");
  expect(ring.width, "aegis-waf hub link ring width").toBeGreaterThanOrEqual(3);
  await page.keyboard.press("Enter");
  await page.waitForURL("**/products/", { timeout: 10000 });
  expect(new URL(page.url()).pathname, "aegis-waf hub return").toBe(
    "/products/",
  );
});

test("every product page carries one visible breadcrumb back to the hub", async ({
  page,
}) => {
  // R-187: the eight product routes shipped a BreadcrumbList in JSON-LD and no
  // visible breadcrumb, so a keyboard visitor on a phone had no one-hop way back
  // to /products/ — only the footer. Each route now renders one nav marked as a
  // breadcrumb, Products -> its own name, with the current item as text.
  const products = [
    ["aegis-ai-dlp", "Aegis AI DLP"],
    ["aegis-api-mcp", "Aegis API-MCP"],
    ["aegis-dns", "Aegis DNS"],
    ["aegis-ssh-mcp", "Aegis SSH-MCP"],
    ["aegis-waf", "Aegis WAF"],
    ["dns-blocking", "DNS Blocking"],
    ["exploit-detections", "Exploit Detections"],
    ["exposure-intelligence", "Exposure Intelligence"],
  ] as const;

  for (const width of [1440, 390] as const) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    for (const [slug, name] of products) {
      const label = `/products/${slug}/ at ${width}px`;
      await page.goto(`/products/${slug}/?cb=r187-${width}`);
      await page.evaluate(() => document.fonts.ready);

      const crumbs = page.locator('main nav[aria-label="Breadcrumb"]');
      await expect(crumbs, `${label} has exactly one breadcrumb`).toHaveCount(
        1,
      );

      const state = await page.evaluate(() => {
        const nav = document.querySelector('main nav[aria-label="Breadcrumb"]');
        if (!nav) return null;
        const links = [...nav.querySelectorAll("a")] as HTMLAnchorElement[];
        const current = nav.querySelector('[aria-current="page"]');
        return {
          linkCount: links.length,
          homeHref: links[0]?.getAttribute("href") ?? null,
          homeText: (links[0]?.textContent ?? "").trim(),
          linkHref: links[1]?.getAttribute("href") ?? null,
          linkText: (links[1]?.textContent ?? "").trim(),
          currentTag: current ? current.tagName : null,
          currentText: (current?.textContent ?? "").trim(),
          currentIsLink: current ? current.tagName === "A" : false,
          text: (nav.textContent ?? "").replace(/\s+/g, " ").trim(),
          legacy: [...nav.querySelectorAll("a")].filter((a) =>
            (a.getAttribute("href") ?? "").startsWith("/aegis/"),
          ).length,
        };
      });
      expect(state, `${label} breadcrumb present`).not.toBeNull();
      // R-539: two links now — Home and the hub — because the visible trail
      // renders the same three items the BreadcrumbList declares.
      expect(state!.linkCount, `${label} two links (Home, hub)`).toBe(2);
      expect(state!.homeHref, `${label} Home link target`).toBe("/");
      expect(state!.homeText, `${label} Home link label`).toBe("Home");
      expect(state!.linkHref, `${label} hub link target`).toBe("/products/");
      expect(state!.linkText, `${label} link label`).toBe("Products");
      expect(state!.currentText, `${label} current item name`).toBe(name);
      expect(state!.currentIsLink, `${label} current item is not a link`).toBe(
        false,
      );
      expect(state!.currentTag, `${label} current item element`).toBe("SPAN");
      // The separator is a flex-gapped span, so textContent runs the crumbs
      // together: Home, separator, hub, separator, current name.
      expect(state!.text, `${label} trail order`).toBe(`Home/Products/${name}`);
      expect(state!.legacy, `${label} no legacy /aegis/ breadcrumb link`).toBe(
        0,
      );

      // R-187 also asks for the two pages whose body CTA was mailto-only to have a
      // real /contact/ route from main. Counted before we navigate away.
      // R-484: those two CTAs now target the brief panel, so the count accepts
      // any /contact/ route (prefix match), and the in-body CTA itself must be
      // the /contact/#brief deep link the candidate ships.
      if (slug === "aegis-dns" || slug === "exposure-intelligence") {
        const contact = await page.evaluate(
          () =>
            document.querySelectorAll('main a[href^="/contact/"]').length,
        );
        expect(
          contact,
          `${label} has a visible /contact/ route in main`,
        ).toBeGreaterThanOrEqual(1);
        const briefTarget = await page.evaluate(
          () =>
            document.querySelectorAll('main a[href="/contact/#brief"]').length,
        );
        expect(
          briefTarget,
          `${label} in-body contact CTA targets the brief panel`,
        ).toBeGreaterThanOrEqual(1);
      }

      // Walk to the hub link with Tab so the modality is keyboard, check the ring,
      // then take the one hop.
      let reached = false;
      for (let stop = 0; stop < 120 && !reached; stop += 1) {
        await page.keyboard.press("Tab");
        reached = await page.evaluate(() => {
          const active = document.activeElement as HTMLAnchorElement | null;
          return Boolean(
            active &&
            active.tagName === "A" &&
            active.getAttribute("href") === "/products/" &&
            active.closest('main nav[aria-label="Breadcrumb"]'),
          );
        });
      }
      expect(reached, `${label} breadcrumb link reachable by Tab`).toBe(true);

      const ring = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement;
        const style = getComputedStyle(active);
        return {
          focusVisible: active.matches(":focus-visible"),
          width: parseFloat(style.outlineWidth || "0"),
          style: style.outlineStyle,
        };
      });
      expect(ring.focusVisible, `${label} focus-visible`).toBe(true);
      expect(ring.style, `${label} ring style`).toBe("solid");
      expect(ring.width, `${label} ring width`).toBeGreaterThanOrEqual(3);

      await page.keyboard.press("Enter");
      await page.waitForURL("**/products/", { timeout: 10000 });
      expect(
        new URL(page.url()).pathname,
        `${label} hub return is one hop`,
      ).toBe("/products/");
    }
  }
});

test("the ten flagged technology reference pairs keep distinct main copy", async ({
  page,
}) => {
  // R-185: ten /technologies/ reference pairs shipped 60-79 % identical main
  // bodies (worst entra-id / mfa-and-access-controls at 0.7862). The rewrite
  // must keep every one of them below 0.60 under the same normalisation.
  const pairs: Array<[string, string]> = [
    ["entra-id", "mfa-and-access-controls"],
    ["entra-id", "active-directory"],
    ["azure", "aws"],
    ["nist-800-53", "firewalls"],
    ["hipaa-compliance", "firewalls"],
    ["active-directory", "mfa-and-access-controls"],
    ["aws", "apple-environments"],
    ["google-workspace", "apple-environments"],
    ["entra-id", "apple-environments"],
    ["azure", "apple-environments"],
  ];

  const mainText = new Map<string, string>();
  const loadMain = async (slug: string) => {
    const cached = mainText.get(slug);
    if (cached) return cached;
    await page.goto(`/technologies/${slug}/?cb=r185`);
    await page.evaluate(() => document.fonts.ready);
    const text = await page.evaluate(
      () => document.querySelector("main")?.textContent ?? "",
    );
    const normalised = normaliseMainText(text);
    expect(
      normalised.split(" ").length,
      `${slug} main body is non-trivial`,
    ).toBeGreaterThan(120);
    mainText.set(slug, normalised);
    return normalised;
  };

  for (const [left, right] of pairs) {
    const a = await loadMain(left);
    const b = await loadMain(right);
    const ratio = sequenceRatio(a, b);
    // Printed so the gate log carries the measured figure, not just a verdict.
    console.log(`${left} / ${right} sameness ${ratio.toFixed(4)}`);
    expect(
      ratio,
      `${left} / ${right} main-copy sameness ${ratio.toFixed(4)} must be below 0.60`,
    ).toBeLessThan(0.6);
  }
});

test("every product page links the case studies from its own body", async ({
  page,
}) => {
  // R-232: on e81fb995 all eight /products/* pages carried zero in-body links to
  // /case-studies/ — a body link exists nowhere on the page, only footer or the
  // sitewide CTA (which is excluded here, as in the research graph).
  const products = [
    "aegis-ai-dlp",
    "aegis-api-mcp",
    "aegis-dns",
    "aegis-ssh-mcp",
    "aegis-waf",
    "dns-blocking",
    "exploit-detections",
    "exposure-intelligence",
  ];

  for (const slug of products) {
    const label = `/products/${slug}/`;
    await page.goto(`${label}?cb=r232-body`);
    await page.evaluate(() => document.fonts.ready);

    const inBody = await page.evaluate(() => {
      const links = [
        ...document.querySelectorAll<HTMLAnchorElement>(
          'main a[href="/case-studies/"], main a[href^="/case-studies/#"]',
        ),
      ];
      return links
        .filter(
          (link) =>
            !link.closest(".project-cta") &&
            !link.closest("header") &&
            !link.closest("footer"),
        )
        .map((link) => link.getAttribute("href") ?? "");
    });

    expect(
      inBody.length,
      `${label} carries an in-body case-studies link`,
    ).toBeGreaterThanOrEqual(1);
    for (const href of inBody) {
      expect(href, `${label} case-studies href`).toMatch(/^\/case-studies\//);
    }
  }
});

test("the technology search finds Wi-Fi technologies from either spelling", async ({
  page,
}) => {
  // R-142: the three Wi-Fi technologies are named with a hyphen, and the search
  // was a literal substring test, so "wifi" and "WiFi" returned nothing at all
  // while "Wi-Fi" returned three. Both spellings must agree, and the rendered
  // card count must equal the role="status" count — a filter that claims a
  // count it does not render is the failure mode this guards.
  await page.goto("/technologies/");

  const cardCount = () => page.locator("main .resource-card").count();
  const statusCount = async () => {
    const text = (await page.getByRole("status").textContent()) ?? "";
    const match = /Showing (\d+) of (\d+)/.exec(text);
    return match ? Number(match[1]) : -1;
  };

  for (const spelling of ["wifi", "WiFi", "Wi-Fi", "wi-fi"]) {
    await page.locator("#technology-filter").fill(spelling);
    await expect(page.getByRole("status")).toContainText(`Showing 3 of`, {
      timeout: 5000,
    });
    await expect
      .poll(async () => cardCount(), { timeout: 5000 })
      .toBe(await statusCount());
    const hrefs = await page
      .locator('main a[href^="/technologies/"]')
      .evaluateAll((links) =>
        links.map((link) => link.getAttribute("href") ?? ""),
      );
    expect(hrefs, `${spelling} finds wifi-design`).toContain(
      "/technologies/wifi-design/",
    );
    expect(hrefs, `${spelling} finds public-wifi`).toContain(
      "/technologies/public-wifi/",
    );
  }

  // Terms that already worked must keep working.
  for (const [term, expected] of [
    ["365", "Showing 1 of"],
    ["firewall", "Showing 1 of"],
    ["azure", "Showing 1 of"],
  ] as const) {
    await page.locator("#technology-filter").fill(term);
    await expect(page.getByRole("status")).toContainText(expected);
  }

  // An absent term still explains itself and offers the written brief.
  await page.locator("#technology-filter").fill("unmatched-platform-142");
  await expect(
    page.getByRole("heading", { name: "No direct matches." }),
  ).toBeVisible();
  // The header offers the written-brief next step; the drawer copy of the same
  // link is display:none at this width, so assert a visible one.
  await expect(
    page.locator('a[href="/contact/#brief"]:visible').first(),
  ).toBeVisible();

  // Reset returns the full catalogue, with the All chip and both selects back
  // at "all".
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect(page.getByRole("status")).toContainText("Showing 22 of 22");
  await expect.poll(async () => cardCount(), { timeout: 5000 }).toBe(22);
  await expect(
    page.getByRole("button", { name: "All", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const selects = page.locator("main select");
  await expect(selects.nth(0)).toHaveValue("all");
  await expect(selects.nth(1)).toHaveValue("all");
});

test("article anchors, FAQ disclosures, and PDF downloads are available", async ({
  page,
  request,
}) => {
  await page.goto("/guides/why-local-dns-matters/");
  const anchor = page
    .getByRole("navigation", { name: "Guide sections" })
    .getByRole("link")
    .first();
  const href = await anchor.getAttribute("href");
  expect(href).toMatch(/^#/);
  await anchor.click();
  await expect(page.locator(`[id="${href!.slice(1)}"]`)).toBeVisible();
  await page.goto("/faq/");
  await page.locator(".faq-list summary").first().click();
  await expect(page.locator(".faq-list details").first()).toHaveAttribute(
    "open",
    "",
  );
  await page.goto("/resources/policy-starter-kit/");
  const files = await page
    .locator("main a[download]")
    .evaluateAll((links) =>
      links.map((link) => (link as HTMLAnchorElement).pathname),
    );
  expect(files.length).toBeGreaterThan(5);
  for (const file of files) {
    const response = await request.get(file);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
    // R-830: the /* describedby rule sorts before the per-PDF canonical rule,
    // so the canonical pair no longer leads the joined Link header.
    const canonical = /<([^>]+)>; rel="canonical"/.exec(
      response.headers().link ?? "",
    )?.[1];
    expect(canonical).toBeTruthy();
    expect(new URL(canonical!).origin).toBe("https://www.nextgridit.com");
    expect(response.headers().link).toContain('</llms.txt>; rel="describedby"');
    const html = await request.get(new URL(canonical!).pathname);
    expect(html.status()).toBe(200);
    expect(await html.text()).toContain(`href="${file}"`);
  }

  // R-365: all seven PDF links shipped the identical accessible name "Download
  // PDF", so screen-reader and voice-control users could not tell them apart.
  // Each now names its own document; the visible text stays a substring of the
  // accessible name (WCAG 2.5.3 Label in Name).
  const pdfNames = await page
    .locator("main a[download]")
    .evaluateAll((links) =>
      links.map((link) => {
        const element = link as HTMLAnchorElement;
        return (
          element.getAttribute("aria-label") ?? (element.textContent ?? "").trim()
        );
      }),
    );
  expect(pdfNames.length, "seven PDF download links").toBe(7);
  for (const name of pdfNames) {
    expect(name, `accessible name "${name}"`).toContain("Download PDF");
  }
  expect(
    new Set(pdfNames).size,
    "every PDF link has a distinct accessible name",
  ).toBe(pdfNames.length);
});

test("Aegis WAF media renders with captions, a poster and a storyboard fallback", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/products/aegis-waf/");
  const video = page.locator("#walkthrough video");
  await expect(video).toHaveAttribute("preload", "metadata");
  await expect(video).toHaveJSProperty("defaultMuted", false);
  await expect(video).toHaveAttribute(
    "poster",
    "/aegis/waf-request-path-walkthrough.png",
  );
  const captions = page.locator('#walkthrough video track[kind="captions"]');
  await expect(captions).toHaveAttribute(
    "src",
    "/aegis/waf-request-path-walkthrough.vtt",
  );
  await expect(captions).toHaveAttribute("srclang", "en");
  const captionsResponse = await page.request.get(
    "/aegis/waf-request-path-walkthrough.vtt",
  );
  expect(captionsResponse.status()).toBe(200);
  expect(captionsResponse.headers()["content-type"]).toContain("text/vtt");
  await video.evaluate((element) => {
    const track = (element as HTMLVideoElement).textTracks[0];
    if (track) track.mode = "showing";
  });
  await expect
    .poll(
      () =>
        video.evaluate(
          (element) =>
            (element as HTMLVideoElement).textTracks[0]?.cues?.length ?? 0,
        ),
      { timeout: 10000 },
    )
    .toBeGreaterThan(0);
  const flow = page.locator(".aegis-operating-flow img");
  await flow.scrollIntoViewIfNeeded();
  await expect(flow).toBeVisible();
  await expect
    .poll(() =>
      flow.evaluate((element) => (element as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.locator(".aegis-walkthrough-storyboard summary").click();
  const storyboard = page.locator(".aegis-walkthrough-storyboard img");
  await storyboard.scrollIntoViewIfNeeded();
  await expect(storyboard).toBeVisible();
  await expect
    .poll(() =>
      storyboard.evaluate(
        (element) => (element as HTMLImageElement).naturalWidth,
      ),
    )
    .toBeGreaterThan(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("the contact markdown alternate carries the same coverage", async ({
  request,
}) => {
  // /contact.md is the public alternate AI clients read; it is generated from
  // content/llms/pages/contact.md and drifted from the page once already.
  const response = await request.get("/contact.md");
  expect(response.status()).toBe(200);
  const markdown = await response.text();
  expect(markdown).not.toContain("Seneca, Clemson, Anderson, Easley");
  for (const county of [
    "Greenville",
    "Spartanburg",
    "Anderson",
    "Pickens",
    "Oconee",
  ]) {
    expect(markdown, `contact.md names ${county}`).toContain(county);
  }
});

test("service-area copy and schema carry the five operating counties", async ({
  page,
}) => {
  const counties = [
    "Greenville",
    "Spartanburg",
    "Anderson",
    "Pickens",
    "Oconee",
  ];

  for (const path of ["/contact/", "/service-areas/", "/company-facts/"]) {
    await page.goto(path);
    const state = await page.evaluate(() => {
      const body = document.body.innerText;
      const nodes: { type: string; names: string[] }[] = [];
      for (const script of document.querySelectorAll(
        'script[type="application/ld+json"]',
      )) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(script.textContent ?? "{}");
        } catch {
          continue;
        }
        const list = Array.isArray(parsed) ? parsed : [parsed];
        for (const node of list as Record<string, unknown>[]) {
          const type = node["@type"];
          if (type !== "ProfessionalService" && type !== "Service") continue;
          const areas = (node.areaServed ?? []) as Record<string, string>[];
          nodes.push({
            type: String(type),
            names: areas.map((area) => String(area.name ?? "")),
          });
        }
      }
      return {
        body,
        nodes,
        hasOld: body.includes("Seneca, Clemson, Anderson, Easley"),
      };
    });

    expect(state.hasOld, `${path} has no old five-city sentence`).toBe(false);
    for (const county of counties) {
      expect(state.body, `${path} names ${county} County`).toContain(county);
    }
    expect(
      state.nodes.length,
      `${path} emits a location-aware node`,
    ).toBeGreaterThan(0);
    for (const node of state.nodes) {
      for (const county of counties) {
        expect(
          node.names.some((name) => name === `${county} County`),
          `${path} ${node.type} areaServed includes ${county} County`,
        ).toBe(true);
      }
    }
  }
});

test("services hub cards hold at 200% text on small viewports", async ({
  page,
}) => {
  // R-420: these 200 %-text cases navigate repeatedly (some over every service or
  // product page at two widths), so under nexus's normal background load one slow
  // navigation can eat the whole 45 s default budget (R-419: a 45,000 ms timeout on
  // a page that had already rendered). Triple the budget; every width and reflow
  // assertion is untouched.
  test.slow();

  // clientWidth, not innerWidth: this family of pages has twice reported
  // innerWidth agreeing with an overflow it could not see (R-54, R-65).
  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/services/");
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const state = await page.evaluate(() => {
      const root = document.documentElement;
      const inside = [
        ...document.querySelectorAll(
          ".service-card, .service-card h3, .service-card p, .service-number, .service-card .text-link",
        ),
      ].map((element) => {
        const box = element.getBoundingClientRect();
        return { right: box.right, tag: element.tagName };
      });
      const bar = document.querySelector(".mobile-contact-bar");
      const barBox = bar?.getBoundingClientRect();
      return {
        scrollWidth: root.scrollWidth,
        clientWidth: root.clientWidth,
        cards: document.querySelectorAll(".service-card").length,
        inside,
        barRight: barBox ? barBox.right : null,
      };
    });

    expect(state.cards, `services hub renders its cards at ${width}px`).toBe(
      18,
    );
    expect(
      state.scrollWidth,
      `services hub at ${width}px with 200% text`,
    ).toBeLessThanOrEqual(state.clientWidth);
    for (const box of state.inside) {
      expect(
        box.right,
        `${box.tag} right edge inside ${width}px`,
      ).toBeLessThanOrEqual(state.clientWidth + 1);
    }
    if (state.barRight !== null) {
      expect(
        state.barRight,
        `contact bar inside ${width}px`,
      ).toBeLessThanOrEqual(state.clientWidth + 1);
    }
  }
});

test("privacy keeps its prose and contact bar inside the viewport", async ({
  page,
}) => {
  // The mailto in the policy measured 385px wide at root 200% text and pushed
  // the document to scrollWidth 432. clientWidth is the only valid metric here
  // (R-65 recorded innerWidth agreeing with the overflow and hiding it).
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/privacy/");
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const state = await page.evaluate(() => {
      const root = document.documentElement;
      const mailto = document.querySelector('.theme-copy a[href^="mailto:"]');
      const bar = document.querySelector(".mobile-contact-bar");
      const mailtoBox = mailto?.getBoundingClientRect();
      const barBox = bar?.getBoundingClientRect();
      return {
        scrollWidth: root.scrollWidth,
        clientWidth: root.clientWidth,
        mailtoRight: mailtoBox ? mailtoBox.right : null,
        barRight: barBox ? barBox.right : null,
      };
    });

    expect(
      state.scrollWidth,
      `privacy at ${width}px with 200% text`,
    ).toBeLessThanOrEqual(state.clientWidth);
    expect(state.mailtoRight, "privacy mailto rendered").not.toBeNull();
    expect(
      state.mailtoRight,
      `mailto right edge inside ${width}px`,
    ).toBeLessThanOrEqual(state.clientWidth + 1);
    if (state.barRight !== null) {
      expect(
        state.barRight,
        `contact bar inside ${width}px`,
      ).toBeLessThanOrEqual(state.clientWidth + 1);
    }
  }
});

test("the privacy policy carries a visible, machine-readable last-updated date", async ({
  page,
}) => {
  // R-388: /privacy/ shipped no effective or last-updated date, so a reader had
  // no way to tell how current the policy is. The date is derived from the last
  // substantive content change to the page (50d0258, 2026-12-06), never invented.
  await page.goto("/privacy/?cb=r388-date");
  await page.evaluate(() => document.fonts.ready);

  const state = await page.evaluate(() => {
    const main = document.querySelector("main");
    const time = main?.querySelector("time[datetime]");
    return {
      text: (main as HTMLElement | null)?.innerText ?? "",
      datetime: time?.getAttribute("datetime") ?? null,
      timeText: (time?.textContent ?? "").trim(),
    };
  });

  expect(state.text).toMatch(
    /\b(?:effective|last updated|last revised|updated on)\b[^.]{0,60}20\d\d/i,
  );
  expect(state.datetime, "a main time[datetime] element").toBeTruthy();
  expect(state.datetime!, "ISO 8601 date value").toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(Number.isNaN(Date.parse(state.datetime!)), "parseable date").toBe(
    false,
  );
  expect(state.timeText, "the visible date names a year").toMatch(/20\d\d/);
});

test("the desktop header gives the product catalogue a visible path", async ({
  page,
  request,
}) => {
  // R-69: /products/ was reachable from the desktop header only through the
  // hidden drawer. It is now a visible ninth primary link, and the row still
  // has to fit — the eight links already overlapped the CTA by 47px at a
  // 1320 window before this change.
  const geometry = async (width: number, inset: boolean) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    if (inset) {
      // Only emulate the classic scrollbar when this browser renders overlay
      // scrollbars; where the platform already insets the layout viewport,
      // subtracting again would double-count it (the first gate run did).
      await page.evaluate(() => {
        const scrollbar =
          window.innerWidth - document.documentElement.clientWidth;
        if (scrollbar > 0) return;
        const style = document.createElement("style");
        style.textContent =
          ".site-header { width: calc(100% - 15px) !important; }";
        document.head.appendChild(style);
      });
    }
    // Measure the settled layout: the fallback font is markedly wider, and the
    // header is tuned against the shipped webfont.
    await page.evaluate(() => document.fonts.ready);
    return page.evaluate(() => {
      const root = document.documentElement;
      const nav = document.querySelector(".desktop-nav");
      const cta = document.querySelector(".header-cta");
      const ctaBox = cta?.getBoundingClientRect();
      const links = nav
        ? [...nav.querySelectorAll("a.nav-link")].filter(
            (link) => link.getBoundingClientRect().width > 0,
          )
        : [];
      const trigger = document.querySelector(".menu-trigger");
      const ctaVisible = cta ? getComputedStyle(cta).display !== "none" : false;
      return {
        scrollWidth: root.scrollWidth,
        clientWidth: root.clientWidth,
        navVisible: nav ? getComputedStyle(nav).display !== "none" : false,
        triggerVisible: trigger
          ? getComputedStyle(trigger).display !== "none"
          : null,
        hrefs: links.map((link) => link.getAttribute("href")),
        // A display:none CTA has a zero rect, so only compare against it when
        // it is actually rendered.
        overlapsCta:
          ctaBox && ctaVisible
            ? links
                .filter(
                  (link) =>
                    link.getBoundingClientRect().right > ctaBox.left + 0.5,
                )
                .map((link) => (link.textContent ?? "").trim())
            : [],
        ctaRight: ctaVisible && ctaBox ? ctaBox.right : null,
        ctaVisible,
      };
    });
  };

  const wide = await geometry(1440, false);
  expect(wide.navVisible, "desktop nav visible at 1440").toBe(true);
  expect(
    wide.hrefs.filter((href) => href === "/products/").length,
    "1440 header carries /products/",
  ).toBeGreaterThanOrEqual(1);
  expect(wide.overlapsCta, "no header link overlaps the CTA at 1440").toEqual(
    [],
  );
  const products = await request.get("/products/");
  expect(products.status(), "/products/ answers 200").toBe(200);

  const narrow = await geometry(1320, true);
  expect(narrow.navVisible, "desktop nav visible at a 1320 window").toBe(true);
  for (const href of ["/products/", "/project-fit/", "/faq/"]) {
    expect(
      narrow.hrefs.filter((value) => value === href).length,
      `1320 header carries ${href}`,
    ).toBeGreaterThanOrEqual(1);
  }
  expect(
    narrow.overlapsCta,
    `no header link overlaps the CTA at 1320 (clientWidth ${narrow.clientWidth}, ${narrow.hrefs.length} links)`,
  ).toEqual([]);
  // R-720: the row is five links plus "More", so the CTA no longer has to
  // yield — a 1320 window (and a 1366 laptop) keeps a header contact path.
  expect(narrow.ctaVisible, "header CTA visible at a 1320 window").toBe(true);

  for (const [width, inset] of [
    [1280, false],
    [1319, false],
    [1320, true],
    [1335, false],
    [1366, false],
    [1423, false],
    [1424, false],
    [1439, false],
    [1440, false],
    [390, false],
  ] as const) {
    const state = await geometry(width, inset);
    expect(
      state.scrollWidth,
      `no horizontal overflow at ${width}${inset ? " with inset" : ""}`,
    ).toBeLessThanOrEqual(state.clientWidth);
    if (state.ctaVisible && state.ctaRight !== null) {
      expect(
        state.ctaRight,
        `header CTA inside ${width}${inset ? " with inset" : ""}`,
      ).toBeLessThanOrEqual(state.clientWidth + 1);
    }
    if (state.navVisible) {
      expect(
        state.overlapsCta,
        `no nav overlap with the CTA at ${width}${inset ? " with inset" : ""}`,
      ).toEqual([]);
    }
    if (width === 1280) {
      expect(state.navVisible, "1280 collapses to the hamburger").toBe(false);
      expect(state.triggerVisible, "hamburger visible at 1280").toBe(true);
    }
    // R-720: R-465 hid the CTA from 1320 to 1439 because fourteen labels ran
    // under it. The five-link row clears it, so every desktop-row width keeps
    // the header contact path.
    if (state.navVisible) {
      expect(state.ctaVisible, `header CTA visible at ${width}px`).toBe(true);
    }
  }
});

test("a real 1320px window keeps the desktop nav under a classic scrollbar", async ({
  page,
}) => {
  // The header is its own container, so a 15px classic scrollbar insets a
  // 1320px window to a 1305px container — that is what collapsed the desktop
  // nav to the hamburger on the filed build. Headless Chromium renders overlay
  // scrollbars (clientWidth stays 1320), so emulate the inset on the container
  // itself: same window, 1305px header.
  await page.setViewportSize({ width: 1320, height: 900 });
  await page.goto("/services/");
  await page.addStyleTag({
    content: ".site-header { width: calc(100% - 15px) !important; }",
  });

  const state = await page.evaluate(() => {
    const root = document.documentElement;
    const header = document.querySelector(".site-header");
    const nav = document.querySelector(".desktop-nav");
    const links = nav
      ? [...nav.querySelectorAll("a.nav-link")].filter(
          (link) => link.getBoundingClientRect().width > 0,
        )
      : [];
    const trigger = document.querySelector(".menu-trigger");
    const cta = document.querySelector(".header-cta");
    return {
      container: header ? header.getBoundingClientRect().width : null,
      navVisible: nav ? getComputedStyle(nav).display !== "none" : false,
      linkCount: links.length,
      hasProjectFit: links.some(
        (link) => link.getAttribute("href") === "/project-fit/",
      ),
      hasFaq: links.some((link) => link.getAttribute("href") === "/faq/"),
      triggerVisible: trigger
        ? getComputedStyle(trigger).display !== "none"
        : null,
      drawerOpen:
        document.getElementById("mobile-navigation")!.getAttribute("data-open") ===
        "true",
      scrollWidth: root.scrollWidth,
      clientWidth: root.clientWidth,
      ctaRight: cta ? cta.getBoundingClientRect().right : null,
    };
  });

  expect(
    state.container,
    "container is the scrollbar-inset width",
  ).toBeLessThan(1320);
  expect(state.navVisible, "desktop nav visible at a 1320 window").toBe(true);
  expect(state.linkCount, "eight desktop links").toBeGreaterThanOrEqual(6);
  expect(state.hasProjectFit, "desktop nav carries /project-fit/").toBe(true);
  expect(state.hasFaq, "desktop nav carries /faq/").toBe(true);
  // R-458 supersedes R-393 here: with the desktop nav visible at a real 1320
  // window the drawer trigger must be hidden — the two states are exclusive.
  expect(
    state.triggerVisible,
    "drawer trigger hidden while the desktop nav is up at a 1320 window",
  ).toBe(false);
  expect(state.drawerOpen, "#mobile-navigation closed at 1320").toBe(false);
  expect(
    state.scrollWidth,
    "no horizontal overflow at 1320",
  ).toBeLessThanOrEqual(state.clientWidth);
  expect(
    state.ctaRight,
    "header CTA inside the 1320 window",
  ).toBeLessThanOrEqual(state.clientWidth + 1);

  // Below the breakpoint the compact header still runs.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/services/");
  const compact = await page.evaluate(() => {
    const nav = document.querySelector(".desktop-nav");
    const trigger = document.querySelector(".menu-trigger");
    return {
      navHidden: nav ? getComputedStyle(nav).display === "none" : true,
      triggerVisible: trigger
        ? getComputedStyle(trigger).display !== "none"
        : false,
    };
  });
  expect(compact.navHidden, "desktop nav hidden at 1280").toBe(true);
  expect(compact.triggerVisible, "hamburger visible at 1280").toBe(true);

  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/services/");
  const wide = await page.evaluate(() => {
    const nav = document.querySelector(".desktop-nav");
    const links = nav
      ? [...nav.querySelectorAll("a.nav-link")].filter(
          (link) => link.getBoundingClientRect().width > 0,
        )
      : [];
    const root = document.documentElement;
    return {
      navVisible: nav ? getComputedStyle(nav).display !== "none" : false,
      linkCount: links.length,
      scrollWidth: root.scrollWidth,
      clientWidth: root.clientWidth,
    };
  });
  expect(wide.navVisible, "desktop nav visible at 1366").toBe(true);
  expect(wide.linkCount, "eight links at 1366").toBeGreaterThanOrEqual(6);
  expect(wide.scrollWidth, "no overflow at 1366").toBeLessThanOrEqual(
    wide.clientWidth,
  );
});

test("project fit and the FAQ are reachable from the header and drawer", async ({
  page,
}) => {
  // R-51: both pages used to live only in the footer. Adding two links to a
  // header that already sat close to the 1280px row width is what produced the
  // 6ed21bf CTA overflow, so the row is measured, not just the links.
  for (const width of [1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const header = await page.evaluate(() => {
      const root = document.documentElement;
      const nav = document.querySelector(".desktop-nav");
      const visible = nav ? getComputedStyle(nav).display !== "none" : false;
      const hrefs = nav
        ? [...nav.querySelectorAll("a")].map((link) =>
            link.getAttribute("href"),
          )
        : [];
      const cta = document
        .querySelector(".header-cta")
        ?.getBoundingClientRect();
      return {
        scrollWidth: root.scrollWidth,
        innerWidth,
        visible,
        projectFit: hrefs.filter((href) => href === "/project-fit/").length,
        faq: hrefs.filter((href) => href === "/faq/").length,
        ctaRight: cta ? cta.right : null,
      };
    });
    expect(
      header.scrollWidth,
      `header row fits at ${width}px`,
    ).toBeLessThanOrEqual(header.innerWidth);
    expect(header.ctaRight, `header CTA inside ${width}px`).toBeLessThanOrEqual(
      header.innerWidth,
    );

    if (header.visible) {
      expect(
        header.projectFit,
        `header links /project-fit/ at ${width}px`,
      ).toBeGreaterThanOrEqual(1);
      expect(
        header.faq,
        `header links /faq/ at ${width}px`,
      ).toBeGreaterThanOrEqual(1);
      continue;
    }

    // Below the desktop-nav breakpoint the same links live in the drawer.
    await page.locator(".menu-trigger").click();
    const drawerAt = await page.evaluate(() => {
      const panel = document.getElementById("mobile-navigation");
      const hrefs = panel
        ? [...panel.querySelectorAll("a")].map((link) =>
            link.getAttribute("href"),
          )
        : [];
      return {
        projectFit: hrefs.filter((href) => href === "/project-fit/").length,
        faq: hrefs.filter((href) => href === "/faq/").length,
      };
    });
    expect(
      drawerAt.projectFit,
      `drawer links /project-fit/ at ${width}px`,
    ).toBeGreaterThanOrEqual(1);
    expect(
      drawerAt.faq,
      `drawer links /faq/ at ${width}px`,
    ).toBeGreaterThanOrEqual(1);
    await page.keyboard.press("Escape");
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator(".menu-trigger").click();
  const drawer = await page.evaluate(() => {
    const panel = document.getElementById("mobile-navigation");
    const hrefs = panel
      ? [...panel.querySelectorAll("a")].map((link) =>
          link.getAttribute("href"),
        )
      : [];
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth,
      projectFit: hrefs.filter((href) => href === "/project-fit/").length,
      faq: hrefs.filter((href) => href === "/faq/").length,
    };
  });
  expect(drawer.scrollWidth, "mobile drawer fits 390px").toBeLessThanOrEqual(
    drawer.innerWidth,
  );
  expect(
    drawer.projectFit,
    "drawer links /project-fit/",
  ).toBeGreaterThanOrEqual(1);
  expect(drawer.faq, "drawer links /faq/").toBeGreaterThanOrEqual(1);
});

test("process and project fit carry the in-body journey links", async ({
  page,
}) => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });

    for (const [path, href] of [
      ["/process/", "/project-fit/"],
      ["/project-fit/", "/faq/"],
    ]) {
      await page.goto(path);
      const inBody = await page.evaluate((target) => {
        return [...document.querySelectorAll(`a[href="${target}"]`)].filter(
          (link) =>
            !link.closest("header") &&
            !link.closest(".footer-links") &&
            link.getBoundingClientRect().width > 0,
        ).length;
      }, href);
      expect(
        inBody,
        `${path} links ${href} in the body at ${width}px`,
      ).toBeGreaterThanOrEqual(1);
    }
  }
});

test("the agent disclosure opens before hydration", async ({ page }) => {
  // R-117. The disclosure ships open in the markup and its body is hidden by a
  // pre-paint rule keyed on html[data-agent], which only React updated — so in
  // the window before hydration a click toggled the native <details> while the
  // body stayed hidden and the click looked inert. The door-init script now
  // mirrors the native state, so the body follows the disclosure in that window
  // too. Client chunks are blocked here to hold the page in exactly that state.
  test.setTimeout(60_000);
  await page.route("**/_next/static/chunks/**", (route) => route.abort());
  await page.route("**/_next/static/*.js", (route) => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contact/", { waitUntil: "domcontentloaded" });

  const read = () =>
    page.evaluate(() => {
      const details = document.getElementById("agent") as HTMLDetailsElement;
      const body = details.querySelector(".contact-agent-body") as HTMLElement;
      return {
        open: details.open,
        attribute: document.documentElement.dataset.agent,
        bodyVisible: body.getBoundingClientRect().height > 1,
        hash: location.hash,
      };
    });

  expect((await read()).hash, "page is still un-hydrated").toBe("");
  const initial = await read();
  // R-282: the markup still carries open="" for the no-JS fallback, but the
  // door-init script now clears the DOM property after parse so the exposed
  // state matches the hidden body (WCAG 2.1 SC 4.1.2) — the closed disclosure
  // no longer claims to be expanded.
  expect(initial.open, "pre-paint state matches the hidden body").toBe(false);
  expect(initial.attribute, "attribute is the closed door").toBe("closed");
  expect(initial.bodyVisible, "closed state hides the body").toBe(false);

  // First click is the native disclosure opening (React has not hydrated);
  // the body must come with it, and the attribute must follow.
  await page.locator("#agent > summary").click();
  // The browser queues the native toggle event, which is what the door-init
  // script mirrors, so give it a tick before measuring.
  await page.waitForTimeout(150);
  const opened = await read();
  expect(opened.open, "click opened the native disclosure").toBe(true);
  expect(opened.attribute, "attribute followed the native state").toBe("open");
  expect(opened.bodyVisible, "body is visible before hydration").toBe(true);

  // Second click closes it again.
  await page.locator("#agent > summary").click();
  await page.waitForTimeout(150);
  const closed = await read();
  expect(closed.open, "click closed the native disclosure").toBe(false);
  expect(closed.attribute, "attribute followed the native state").toBe(
    "closed",
  );
  expect(closed.bodyVisible, "body stays hidden while closed").toBe(false);

  // The keyboard path takes the same route.
  await page.locator("#agent > summary").focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  const enterOpened = await read();
  expect(enterOpened.open, "Enter opened the native disclosure").toBe(true);
  expect(enterOpened.bodyVisible, "Enter opened it with the body").toBe(true);
  expect(enterOpened.attribute).toBe("open");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  const afterEnter = await read();
  expect(afterEnter.open, "Enter closed the native disclosure").toBe(false);
  expect(afterEnter.bodyVisible, "Enter closed the body too").toBe(false);
  expect(afterEnter.attribute).toBe("closed");
});

test("the contact page keeps layout shift below the good boundary", async ({
  page,
  browser,
}, testInfo) => {
  // R-98: /contact/ moved 0.11 CLS at 390 and 0.399 on a direct #book load.
  // Both came from the tab shell deciding the door after hydration: the
  // inactive panel was painted in flow and then collapsed, and the agent
  // disclosure grew when a #agent link opened it. The door is now resolved by
  // an inline script before first paint and the panels are hidden by CSS, so
  // first paint is the final layout for every entry, hash or not.
  testInfo.setTimeout(240_000);

  const measure = async (url: string, width: number, height: number) => {
    await page.setViewportSize({ width, height });
    const session = await page.context().newCDPSession(page);
    await session.send("Network.enable");
    await session.send("Network.setCacheDisabled", { cacheDisabled: true });
    await session.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(url);
    await page.evaluate(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & {
            hadRecentInput?: boolean;
            value?: number;
          };
          if (shift.hadRecentInput) continue;
          (window as unknown as { __cls: number }).__cls += Number(
            shift.value ?? 0,
          );
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    const loadHeight = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    await page.waitForTimeout(4000);
    const settledHeight = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    const cls = await page.evaluate(
      () => (window as unknown as { __cls: number }).__cls,
    );
    await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    await session.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });
    await session.detach();
    return { cls, loadHeight, settledHeight };
  };

  const cases: Array<[string, number, number]> = [
    ["/contact/", 390, 844],
    ["/contact/#brief", 390, 844],
    ["/contact/#book", 390, 844],
    ["/contact/#agent", 390, 844],
    ["/contact/", 1440, 900],
    ["/contact/#book", 1440, 900],
    ["/contact/#agent", 1440, 900],
  ];
  for (const [url, width, height] of cases) {
    const { cls, loadHeight, settledHeight } = await measure(
      url,
      width,
      height,
    );
    expect(cls, `CLS at ${url} ${width}x${height}`).toBeLessThan(0.1);
    expect(
      settledHeight,
      `${url} ${width}px: document height unchanged after load (${loadHeight})`,
    ).toBe(loadHeight);
  }

  // The default state must offer one visibly reachable booking entry: the
  // booking door is hidden, so the written-brief door carries its own.
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/contact/");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    const booking = await page.evaluate(() => {
      const visible = (element: Element) => {
        const box = element.getBoundingClientRect();
        return box.width > 1 && box.height > 1;
      };
      const links = Array.from(
        document.querySelectorAll('a[href*="bookings.cloud.microsoft"]'),
      );
      return {
        present: links.length,
        visible: links.filter(visible).length,
        inBrief: links.filter((link) => link.closest("#brief-panel")).length,
      };
    });
    expect(
      booking.visible,
      `exactly one visible booking entry at ${width}px`,
    ).toBe(1);
    expect(booking.present, `booking hrefs stay in the page`).toBe(3);
    expect(
      booking.inBrief,
      `the brief door carries a booking entry at ${width}px`,
    ).toBe(1);
  }

  // Without scripting there is no door flag, so the no-JS default must present
  // the written-brief door only — both booking links stay in the page but just
  // one of them is visible (R-98 no-JS contract).
  const plain = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const noJs = await plain.newPage();
  await noJs.goto("/contact/");
  const noJsState = await noJs.evaluate(() => {
    const visible = (element: Element | null) =>
      !!element && element.getBoundingClientRect().width > 1;
    const bookingLinks = Array.from(
      document.querySelectorAll('a[href*="bookings.cloud.microsoft"]'),
    );
    return {
      briefVisible: visible(document.getElementById("brief-panel")),
      briefControls: document.querySelectorAll(
        "#brief-panel input, #brief-panel textarea, #brief-panel select",
      ).length,
      bookVisible: visible(document.getElementById("book-panel")),
      bookingLinks: bookingLinks.length,
      bookingVisible: bookingLinks.filter((link) => visible(link)).length,
      detailsOpen: (document.getElementById("agent") as HTMLDetailsElement)
        .open,
      overflow:
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    };
  });
  expect(noJsState.briefVisible, "no-JS: written brief visible").toBe(true);
  expect(
    noJsState.briefControls,
    "no-JS: written brief form present",
  ).toBeGreaterThanOrEqual(8);
  // R-438 inverted this pin once, then R-568 re-inverted it with a different
  // mechanism: the panel is no longer force-shown (it rendered as a second full
  // 350x344 panel above the brief), because the no-script notice inside the
  // brief already carries the working booking, mailto: and tel: doors. The door
  // requirement is asserted through those entries below, not through the panel.
  expect(noJsState.bookVisible, "no-JS: booking panel hidden").toBe(false);
  expect(
    noJsState.bookingLinks,
    "no-JS: booking links in the page",
  ).toBeGreaterThanOrEqual(3);
  expect(
    noJsState.bookingVisible,
    "no-JS: booking entries visible",
  ).toBeGreaterThanOrEqual(2);
  expect(noJsState.overflow, "no-JS: no horizontal overflow").toBe(false);

  // The disclosure still works natively without scripting.
  await noJs.locator("#agent > summary").click();
  const collapsed = await noJs.evaluate(
    () => (document.getElementById("agent") as HTMLDetailsElement).open,
  );
  expect(collapsed, "no-JS: agent disclosure toggles natively").toBe(false);
  await plain.close();

  // Guard the cause: the door is resolved before first paint, so the panels are
  // not switched by an attribute React adds after hydration.
  const served = await page.request.get("/contact/");
  const html = await served.text();
  expect(html, "door is resolved by the pre-paint script").toContain(
    'id="door-init"',
  );
  expect(
    /id="book-panel"[^>]*hidden/.test(html),
    "#book-panel is not hidden by an attribute the client removes",
  ).toBe(false);
});

test("contact muted text and placeholders meet AA in both themes", async ({
  page,
}) => {
  // R-87: the muted token was 4.43:1 on the tinted surface in light, and
  // colour transitions frozen inside the closed "Add context" disclosure made
  // optional-field placeholders and the provider note measure at the light
  // theme's values inside a dark page.
  const ratioChecks = async (
    theme: "light" | "dark",
    width: number,
    height: number,
  ) => {
    await page.setViewportSize({ width, height });
    await page.goto("/contact/");
    await page.evaluate((value) => {
      document.documentElement.setAttribute("data-theme", value);
    }, theme);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);

    const read = () =>
      page.evaluate(() => {
        const toHex = (value: string) => {
          const parts = value.match(/\d+/g) ?? [];
          if (parts.length < 3) return null;
          return (
            "#" +
            parts
              .slice(0, 3)
              .map((part) => Number(part).toString(16).padStart(2, "0"))
              .join("")
          );
        };
        const luminance = (hex: string) => {
          const channels = [1, 3, 5].map((offset) => {
            const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
            return value <= 0.03928
              ? value / 12.92
              : ((value + 0.055) / 1.055) ** 2.4;
          });
          return (
            0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
          );
        };
        const ratio = (foreground: string, background: string) => {
          const [high, low] = [
            luminance(foreground),
            luminance(background),
          ].sort((left, right) => right - left);
          return (high + 0.05) / (low + 0.05);
        };
        const backgroundOf = (element: Element | null) => {
          let node: Element | null = element;
          while (node) {
            const colour = getComputedStyle(node).backgroundColor;
            if (colour && !/rgba\(0, 0, 0, 0\)/.test(colour))
              return toHex(colour);
            node = node.parentElement;
          }
          return toHex(getComputedStyle(document.body).backgroundColor);
        };
        const sample = (selector: string, pseudo?: string) => {
          const element = document.querySelector(selector);
          if (!element) return null;
          const colour = toHex(getComputedStyle(element, pseudo).color);
          const background = backgroundOf(element);
          if (!colour || !background) return null;
          return { colour, background, ratio: ratio(colour, background) };
        };

        return {
          tabHint: sample("#brief-tab .contact-tab-hint"),
          agentNote: sample("#agent .contact-agent-body .form-note"),
          // The provider note lives in the closed "Add context" disclosure.
          providerNote: sample(".form-details .form-note a"),
          placeholders: ["#company", "#phone", "#location", "#environment"].map(
            (id) => sample(id, "::placeholder"),
          ),
        };
      });

    const closed = await read();
    await page.evaluate(() => {
      const details = document.querySelector(".form-details");
      if (details) (details as HTMLDetailsElement).open = true;
    });
    await page.waitForTimeout(250);
    const open = await read();

    for (const [state, data] of [
      ["closed", closed],
      ["open", open],
    ] as const) {
      for (const [label, entry] of [
        ["tab hint", data.tabHint],
        ["agent note", data.agentNote],
        ["provider note link", data.providerNote],
        ...data.placeholders.map(
          (entry, index) =>
            [`placeholder ${index + 1}`, entry] as [string, typeof entry],
        ),
      ] as const) {
        expect(
          entry,
          `${theme} ${width}px ${state}: ${label} rendered`,
        ).not.toBeNull();
        expect(
          entry!.ratio,
          `${theme} ${width}px ${state}: ${label} ${entry!.colour} on ${entry!.background}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  };

  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    await ratioChecks("light", width, height);
    await ratioChecks("dark", width, height);
  }

  // The focus ring and the R-42 fragment contract are unchanged by this fix.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/contact/");
  await page.locator("body").click({ position: { x: 4, y: 4 } });
  let reached = false;
  for (let press = 0; press < 25 && !reached; press += 1) {
    await page.keyboard.press("Tab");
    reached = await page.evaluate(
      () => document.activeElement?.id === "brief-tab",
    );
  }
  expect(reached, "#brief-tab reachable by Tab").toBe(true);
  const ring = await page.evaluate(() => {
    const style = getComputedStyle(document.activeElement as Element);
    return { width: parseFloat(style.outlineWidth), style: style.outlineStyle };
  });
  expect(ring.style).not.toBe("none");
  expect(ring.width).toBeGreaterThanOrEqual(3);

  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/contact/#brief");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);
    const gap = await page.evaluate(() => {
      const header = document
        .querySelector(".site-header")!
        .getBoundingClientRect();
      const target = document.getElementById("brief")!.getBoundingClientRect();
      return target.top - header.bottom;
    });
    expect(gap, `#brief clearance at ${width}px`).toBeGreaterThanOrEqual(15);
  }
});

test("the DNS Blocking page quotes the header its feeds actually serve", async ({
  page,
}) => {
  // R-737: the "check the raw format" block quoted a header that appears in none
  // of the five published feeds, and in the three hosts-style feeds the real
  // header says the opposite about subdomains.
  await page.setViewportSize({ width: 1440, height: 900 });
  const response = await page.goto("/products/dns-blocking/");
  expect(response?.status(), "/products/dns-blocking/").toBe(200);
  await page.evaluate(() => document.fonts.ready);

  const text = await page.evaluate(
    () => document.querySelector("main")?.innerText ?? "",
  );

  expect(
    text,
    "the quoted header matches the hosts-style feeds",
  ).toContain("- blocks the domain, not its subdomains");
  expect(
    text.split("- blocks all subdomains").length - 1,
    "the old header is gone",
  ).toBe(0);
  // The surrounding copy must not claim one header covers every feed.
  expect(
    text,
    "the page names the security feeds' hostname header",
  ).toContain("hostname");
});

test("the Aegis DNS operator scenario carries the owner-directed sentence", async ({
  page,
}) => {
  // R-192 copy half: PROCESS.md directs the Aegis DNS surface to say that
  // automated threats compress response time and programmable controls can
  // shorten the path from decision to enforcement. It must reach the visible
  // page copy, not only the llms twin.
  await page.goto("/products/aegis-dns/?cb=r192-scenario");
  await page.evaluate(() => document.fonts.ready);
  const occurrences = await page.evaluate(() => {
    const text = document.querySelector("main")?.textContent ?? "";
    return text.split("compress response time").length - 1;
  });
  expect(
    occurrences,
    "the owner-directed sentence appears once in main copy",
  ).toBe(1);
  const scenario = page.locator("main").getByText(
    "programmable controls can shorten the path from decision to enforcement",
    { exact: false },
  );
  await expect(scenario.first()).toBeVisible();
});

test("Aegis SSH-MCP states its MIT licence on both product surfaces", async ({
  page,
}) => {
  // R-580: the SSH-MCP chip dropped the licence token the API-MCP chip carries,
  // so the detail eyebrow and the hub card disagreed with the product's own
  // "MIT licensed" copy. Both surfaces are status/licence labels, not claims.
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.goto("/products/aegis-ssh-mcp/?cb=r580-detail");
  const detail = await page.evaluate(() => {
    const eyebrow = document.querySelector("main .page-intro .eyebrow");
    return (eyebrow?.textContent ?? "").replace(/\s+/g, " ").trim();
  });
  expect(detail, "the detail eyebrow names the licence").toMatch(/MIT/i);
  expect(detail, "the detail chip keeps its version prefix").toMatch(/1\.00/);

  await page.goto("/products/?cb=r580-hub");
  const hub = await page.evaluate(() => {
    const card = [...document.querySelectorAll<HTMLElement>(".product-card")].find(
      (element) =>
        (element.querySelector("h2")?.textContent ?? "").includes("Aegis SSH-MCP"),
    );
    const eyebrow = card?.querySelector(".eyebrow");
    return (eyebrow?.textContent ?? "").replace(/\s+/g, " ").trim();
  });
  expect(hub, "the hub card names the licence").toMatch(/MIT/i);
  expect(hub, "the hub chip keeps its version prefix").toMatch(/1\.00/);

  // R-581: the API-MCP card carried the same disagreement — its detail eyebrow
  // says "MIT licensed" while the hub card did not.
  const apiHub = await page.evaluate(() => {
    const card = [...document.querySelectorAll<HTMLElement>(".product-card")].find(
      (element) =>
        (element.querySelector("h2")?.textContent ?? "").includes("Aegis API-MCP"),
    );
    const eyebrow = card?.querySelector(".eyebrow");
    return (eyebrow?.textContent ?? "").replace(/\s+/g, " ").trim();
  });
  expect(apiHub, "the API-MCP card names the licence").toMatch(/MIT/i);
  expect(apiHub, "the API-MCP card keeps its version prefix").toMatch(/1\.0/);
});

test("each Aegis product page has one #quick-start with a real first step", async ({
  page,
}) => {
  // R-182: neither product page served an element with id="quick-start", so the
  // /labs/ -> product -> #quick-start path dead-ended at an off-site GitHub URL
  // (SSH) or at id="set-it-up" (API). The fragment must also land clear of the
  // sticky header, so the check measures the gap rather than assuming it.
  const routes = [
    {
      path: "/products/aegis-ssh-mcp/",
      firstStep: "docker compose pull",
      sectionTitle: "Quick start.",
    },
    {
      path: "/products/aegis-api-mcp/",
      firstStep: "docker compose up -d",
      sectionTitle: "Your first task: one file, one tool call.",
    },
    {
      path: "/products/aegis-dns/",
      firstStep: "docker compose -f examples/local-demo/compose.yaml up --build -d",
      sectionTitle: "Run the local demo.",
    },
  ];

  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const route of routes) {
      const label = `${route.path} at ${width}px`;
      const cacheBust = `?cb=r182-${width}`;
      await page.goto(`${route.path}${cacheBust}#quick-start`);
      await page.evaluate(() => document.fonts.ready);
      // scroll-behavior is smooth, so wait until the fragment scroll has
      // settled rather than sampling mid-animation.
      await page.evaluate(async () => {
        let last = -1;
        for (let i = 0; i < 40; i += 1) {
          if (window.scrollY === last) return;
          last = window.scrollY;
          await new Promise((resolve) => setTimeout(resolve, 120));
        }
      });

      const count = await page.evaluate(
        () => document.querySelectorAll("#quick-start").length,
      );
      expect(count, `${label} has exactly one #quick-start`).toBe(1);

      const section = page.locator("#quick-start");
      await expect(section, `${label} section visible`).toBeVisible();
      await expect(
        section.getByRole("heading", { name: route.sectionTitle }),
      ).toBeVisible();
      await expect(
        section.getByText(route.firstStep, { exact: false }).first(),
        `${label} first step "${route.firstStep}" visible`,
      ).toBeVisible();

      const gap = await page.evaluate(() => {
        const header = document.querySelector(".site-header");
        const target = document.getElementById("quick-start");
        if (!header || !target) return null;
        return (
          target.getBoundingClientRect().top -
          header.getBoundingClientRect().bottom
        );
      });
      expect(
        gap,
        `${label} #quick-start clears the sticky header`,
      ).not.toBeNull();
      expect(
        gap!,
        `${label} #quick-start clearance below the sticky header`,
      ).toBeGreaterThanOrEqual(15);
    }
  }
});

test("each Aegis product page exposes a keyboard-reachable in-page quick-start link", async ({
  page,
}) => {
  // R-184: the only quick-start links on these pages pointed at the GitHub
  // repo, so a keyboard visitor could not reach the install steps at all. Each
  // page now carries one local anchor in main; this walks to it with Tab (so
  // the modality is keyboard, and :focus-visible is honest), checks the ring,
  // then activates it and measures the landing clearance.
  const routes = [
    { path: "/products/aegis-ssh-mcp/", label: "Jump to the quick start" },
    { path: "/products/aegis-api-mcp/", label: "Jump to the quick start" },
    { path: "/products/aegis-dns/", label: "developer quick start" },
  ];

  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const route of routes) {
      const label = `${route.path} at ${width}px`;
      await page.goto(`${route.path}?cb=r184-${width}`);
      await page.evaluate(() => document.fonts.ready);

      const localAnchors = page.locator('main a[href="#quick-start"]');
      await expect(
        localAnchors,
        `${label} has exactly one in-page quick-start link`,
      ).toHaveCount(1);
      await expect(localAnchors, `${label} link visible`).toBeVisible();

      // Walk the tab order to the anchor rather than focusing it directly.
      let reached = false;
      for (let stop = 0; stop < 120 && !reached; stop += 1) {
        await page.keyboard.press("Tab");
        reached = await page.evaluate(() => {
          const active = document.activeElement as HTMLElement | null;
          return Boolean(
            active &&
            active.tagName === "A" &&
            active.getAttribute("href") === "#quick-start" &&
            active.closest("main"),
          );
        });
      }
      expect(reached, `${label} link is reachable by Tab`).toBe(true);

      const ring = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement;
        const style = getComputedStyle(active);
        return {
          focusVisible: active.matches(":focus-visible"),
          width: parseFloat(style.outlineWidth || "0"),
          style: style.outlineStyle,
          text: (active.textContent || "").trim(),
        };
      });
      expect(ring.text, `${label} link label`).toContain(route.label);
      expect(ring.focusVisible, `${label} shows focus-visible`).toBe(true);
      expect(ring.style, `${label} ring style`).toBe("solid");
      expect(ring.width, `${label} ring width`).toBeGreaterThanOrEqual(3);

      await page.keyboard.press("Enter");
      await page.evaluate(async () => {
        let last = -1;
        for (let i = 0; i < 40; i += 1) {
          if (window.scrollY === last) return;
          last = window.scrollY;
          await new Promise((resolve) => setTimeout(resolve, 120));
        }
      });

      const state = await page.evaluate(() => {
        const header = document.querySelector(".site-header");
        const target = document.getElementById("quick-start");
        if (!header || !target) return null;
        return {
          count: document.querySelectorAll("#quick-start").length,
          setItUp: document.querySelectorAll("#set-it-up").length,
          gap:
            target.getBoundingClientRect().top -
            header.getBoundingClientRect().bottom,
          hash: window.location.hash,
        };
      });
      expect(state, `${label} section present`).not.toBeNull();
      expect(state!.count, `${label} one #quick-start`).toBe(1);
      expect(state!.setItUp, `${label} no #set-it-up`).toBe(0);
      expect(state!.hash, `${label} hash updated`).toBe("#quick-start");
      expect(
        state!.gap,
        `${label} landing clearance below the sticky header`,
      ).toBeGreaterThanOrEqual(15);
    }
  }
});

test("contact door tabs do not scroll the activated control offscreen", async ({
  page,
}) => {
  // R-85: activating #book-tab used to run the hash-alignment scroll assist,
  // moving the document by 531px at 1440 and 522px at 390 and leaving the tab
  // it had just focused above the viewport.
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/contact/");
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0, 0));

    const before = await page.evaluate(() => ({
      y: window.scrollY,
      tabTop: document.getElementById("book-tab")!.getBoundingClientRect().top,
    }));
    expect(before.y, `page starts at the top at ${width}px`).toBe(0);
    expect(
      before.tabTop,
      `#book-tab visible at ${width}px`,
    ).toBeGreaterThanOrEqual(0);

    await page.locator("#book-tab").click();
    await page.waitForTimeout(250);
    const afterClick = await page.evaluate(() => {
      const box = document.getElementById("book-tab")!.getBoundingClientRect();
      return {
        y: window.scrollY,
        top: box.top,
        hidden: (document.getElementById("book-panel") as HTMLElement).hidden,
        focus: document.activeElement?.id,
        innerHeight: window.innerHeight,
      };
    });
    expect(
      Math.abs(afterClick.y - before.y),
      `no scroll after clicking #book-tab at ${width}px`,
    ).toBeLessThanOrEqual(1);
    expect(afterClick.hidden, `#book-panel opened at ${width}px`).toBe(false);
    expect(afterClick.focus, `focus stays on the tab at ${width}px`).toBe(
      "book-tab",
    );
    expect(
      afterClick.top,
      `#book-tab top on screen at ${width}px`,
    ).toBeGreaterThanOrEqual(0);
    expect(
      afterClick.top,
      `#book-tab inside the viewport at ${width}px`,
    ).toBeLessThanOrEqual(afterClick.innerHeight);

    // Keyboard activation takes the same path.
    await page.locator("#brief-tab").click();
    await page.waitForTimeout(150);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator("#book-tab").focus();
    const yBeforeKey = await page.evaluate(() => window.scrollY);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(250);
    const afterKey = await page.evaluate(() => {
      const box = document.getElementById("book-tab")!.getBoundingClientRect();
      return {
        y: window.scrollY,
        top: box.top,
        innerHeight: window.innerHeight,
      };
    });
    expect(
      Math.abs(afterKey.y - yBeforeKey),
      `no scroll after Enter on #book-tab at ${width}px`,
    ).toBeLessThanOrEqual(1);
    expect(afterKey.top).toBeGreaterThanOrEqual(0);
    expect(afterKey.top).toBeLessThanOrEqual(afterKey.innerHeight);

    // The agent disclosure switches the same way and must not add a scroll.
    const summary = page.locator("#agent > summary");
    await summary.scrollIntoViewIfNeeded();
    const yBeforeAgent = await page.evaluate(() => window.scrollY);
    await summary.click();
    await page.waitForTimeout(300);
    const afterAgent = await page.evaluate(() => {
      const box = document
        .querySelector("#agent > summary")!
        .getBoundingClientRect();
      return {
        y: window.scrollY,
        open: (document.getElementById("agent") as HTMLDetailsElement).open,
        top: box.top,
        innerHeight: window.innerHeight,
      };
    });
    expect(afterAgent.open, `agent disclosure opened at ${width}px`).toBe(true);
    expect(
      Math.abs(afterAgent.y - yBeforeAgent),
      `no scroll after opening #agent at ${width}px`,
    ).toBeLessThanOrEqual(1);
    expect(afterAgent.top).toBeGreaterThanOrEqual(0);
    expect(afterAgent.top).toBeLessThanOrEqual(afterAgent.innerHeight);
  }
});

test("contact form reports inline errors and never posts", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/contact")) posts.push(request.url());
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contact/#brief");
  await page.evaluate(() => document.fonts.ready);
  const briefTab = page.locator("#brief-tab");
  if (await briefTab.count()) await briefTab.click();

  const submit = page.locator("#brief button[type=submit]");
  await submit.click();

  for (const id of ["problem-error", "name-error", "email-error"]) {
    await expect(page.locator(`#${id}`), `${id} rendered`).toBeVisible();
  }
  for (const id of ["problem", "name", "email"]) {
    expect(
      await page.locator(`#${id}`).getAttribute("aria-invalid"),
      `${id} marked invalid`,
    ).toBe("true");
  }
  expect(
    await page.evaluate(() => document.activeElement?.id),
    "focus moves to the first invalid control",
  ).toBe("problem");
  expect(posts, "no /api/contact request on an invalid submit").toEqual([]);
  // Next injects its own route announcer with role=alert, so scope to the form.
  await expect(page.locator("#brief").getByRole("alert")).toContainText(
    "Check the highlighted fields",
  );

  // Reflow: errors must not widen the page at either small viewport.
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await submit.click();
    const reflow = await page.evaluate(() => {
      const root = document.documentElement;
      const errors = [
        ...document.querySelectorAll(
          "#problem-error, #name-error, #email-error",
        ),
      ];
      return {
        scrollWidth: root.scrollWidth,
        clientWidth: root.clientWidth,
        visible: errors.filter(
          (element) => element.getBoundingClientRect().width > 0,
        ).length,
        maxRight: Math.max(
          ...errors.map((element) => element.getBoundingClientRect().right),
        ),
      };
    });
    expect(reflow.visible, `three errors visible at ${width}px`).toBe(3);
    expect(
      reflow.scrollWidth,
      `no overflow with errors at ${width}px`,
    ).toBeLessThanOrEqual(reflow.clientWidth);
    expect(reflow.maxRight, `errors inside ${width}px`).toBeLessThanOrEqual(
      reflow.clientWidth + 1,
    );
  }

  // Bad email only: one error, focus lands on the field, still no request.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contact/#brief");
  if (await page.locator("#brief-tab").count())
    await page.locator("#brief-tab").click();
  await page.locator("#problem").fill("Inline validation check only.");
  await page.locator("#name").fill("Test Person");
  await page.locator("#email").fill("not-an-email");
  await page.locator("#brief button[type=submit]").click();

  await expect(page.locator("#email-error")).toBeVisible();
  await expect(page.locator("#problem-error")).toHaveCount(0);
  await expect(page.locator("#name-error")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.activeElement?.id),
    "focus lands on the email field",
  ).toBe("email");
  expect(posts, "no /api/contact request on a malformed email").toEqual([]);

  // Editing the field clears its error.
  await page.locator("#email").fill("someone@example.com");
  await expect(page.locator("#email-error")).toHaveCount(0);
});

test("contact booking panel holds at 320px with 200% text", async ({
  page,
}) => {
  // R-420: these 200 %-text cases navigate repeatedly (some over every service or
  // product page at two widths), so under nexus's normal background load one slow
  // navigation can eat the whole 45 s default budget (R-419: a 45,000 ms timeout on
  // a page that had already rendered). Triple the budget; every width and reflow
  // assertion is untouched.
  test.slow();

  // The booking panel is hidden until its tab is active, and a hidden panel
  // cannot overflow — so activate the tab before measuring. clientWidth, not
  // innerWidth (the R-54 false pass).
  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/contact/#book");
    await page.evaluate(() => document.fonts.ready);
    const tab = page.locator("#book-tab");
    if (await tab.count()) await tab.click();
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });

    const state = await page.evaluate(() => {
      const root = document.documentElement;
      const panel = document.getElementById("book-panel");
      if (!panel) return null;
      const box = panel.getBoundingClientRect();
      const inside = [
        ...panel.querySelectorAll(
          "input, select, textarea, .glass-panel, a.button-primary, button",
        ),
        ...document.querySelectorAll(".mobile-contact-bar"),
      ].map((element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, right: rect.right };
      });
      const offenders = [...document.querySelectorAll("body *")].filter(
        (element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.right > root.clientWidth + 1;
        },
      );
      return {
        scrollWidth: root.scrollWidth,
        clientWidth: root.clientWidth,
        hidden: panel.hidden,
        panel: { left: box.left, right: box.right },
        inside,
        offenders: offenders.slice(0, 5).map((element) => element.tagName),
      };
    });

    expect(state, "booking panel exists").not.toBeNull();
    expect(state!.hidden, `booking panel visible at ${width}px`).toBe(false);
    expect(
      state!.scrollWidth,
      `contact at ${width}px with 200% text`,
    ).toBeLessThanOrEqual(state!.clientWidth);
    expect(
      state!.panel.right,
      `#book-panel ends inside ${width}px`,
    ).toBeLessThanOrEqual(state!.clientWidth + 1);
    expect(state!.offenders, `nothing past ${width}px`).toEqual([]);
    for (const box of state!.inside) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(state!.clientWidth + 1);
    }
  }
});

test("contact console and agent disclosure keep the 3px focus ring", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/contact/");

  const stops = [
    { id: "brief-tab", label: "project-brief tab" },
    { id: "agent-summary", label: "agent guidance summary" },
  ];

  for (const stop of stops) {
    await page.locator("body").click({ position: { x: 4, y: 4 } });
    let reached = false;
    for (let press = 0; press < 40 && !reached; press += 1) {
      await page.keyboard.press("Tab");
      reached = await page.evaluate((id) => {
        const active = document.activeElement;
        if (!active) return false;
        return id === "agent-summary"
          ? active.tagName === "SUMMARY" && active.parentElement?.id === "agent"
          : active.id === id;
      }, stop.id);
    }
    expect(reached, `${stop.label} reachable by Tab`).toBe(true);

    const ring = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement;
      const style = getComputedStyle(active);
      return {
        width: parseFloat(style.outlineWidth),
        style: style.outlineStyle,
      };
    });
    expect(ring.style, `${stop.label} keeps a ring`).not.toBe("none");
    expect(ring.width, `${stop.label} ring width`).toBeGreaterThanOrEqual(3);
  }
});

test("process and faq hold at 320px with 200% text", async ({ page }) => {
  // R-420: these 200 %-text cases navigate repeatedly (some over every service or
  // product page at two widths), so under nexus's normal background load one slow
  // navigation can eat the whole 45 s default budget (R-419: a 45,000 ms timeout on
  // a page that had already rendered). Triple the budget; every width and reflow
  // assertion is untouched.
  test.slow();

  for (const path of ["/process/", "/faq/"]) {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const state = await page.evaluate(() => {
      const root = document.documentElement;
      const targets = [
        ...document.querySelectorAll(".project-roadmap, .roadmap-note"),
        ...document.querySelectorAll(".faq-list details, .faq-list summary"),
      ].map((element) => {
        const box = element.getBoundingClientRect();
        return { left: box.left, right: box.right };
      });
      const offenders = [...document.querySelectorAll("body *")].filter(
        (element) => {
          const box = element.getBoundingClientRect();
          return box.width > 0 && box.right > root.clientWidth + 1;
        },
      );
      return {
        scrollWidth: root.scrollWidth,
        clientWidth: root.clientWidth,
        targets,
        offenders: offenders.slice(0, 5).map((element) => element.tagName),
      };
    });

    expect(
      state.targets.length,
      `${path} renders the reflowed blocks`,
    ).toBeGreaterThan(0);
    expect(
      state.scrollWidth,
      `${path} at 320px with 200% text`,
    ).toBeLessThanOrEqual(state.clientWidth);
    expect(state.offenders, `${path} has nothing past 320px`).toEqual([]);
    for (const box of state.targets) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(state.clientWidth + 1);
    }
  }
});

test("labs research sections are not clipped at 200% text", async ({
  page,
}) => {
  // R-420: these 200 %-text cases navigate repeatedly (some over every service or
  // product page at two widths), so under nexus's normal background load one slow
  // navigation can eat the whole 45 s default budget (R-419: a 45,000 ms timeout on
  // a page that had already rendered). Triple the budget; every width and reflow
  // assertion is untouched.
  test.slow();

  // scrollWidth == clientWidth on this page even while the sections are cut
  // off, so measure the element right edges themselves.
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/labs/");
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const state = await page.evaluate(() => {
      const root = document.documentElement;
      return {
        clientWidth: root.clientWidth,
        sections: [...document.querySelectorAll("section.rounded-xl")].map(
          (element) => {
            const box = element.getBoundingClientRect();
            return { left: box.left, right: box.right };
          },
        ),
      };
    });

    expect(
      state.sections.length,
      "labs research sections render",
    ).toBeGreaterThanOrEqual(4);
    for (const box of state.sections) {
      expect(
        box.left,
        `section starts on screen at ${width}px`,
      ).toBeGreaterThanOrEqual(0);
      expect(
        box.right,
        `research section ends inside ${width}px with 200% text`,
      ).toBeLessThanOrEqual(state.clientWidth + 1);
    }
  }
});

test("resource-card hubs hold at 200% text on small viewports", async ({
  page,
}) => {
  // R-420: these 200 %-text cases navigate repeatedly (some over every service or
  // product page at two widths), so under nexus's normal background load one slow
  // navigation can eat the whole 45 s default budget (R-419: a 45,000 ms timeout on
  // a page that had already rendered). Triple the budget; every width and reflow
  // assertion is untouched.
  test.slow();

  // clientWidth, not innerWidth: R-54 showed this page family can report
  // scrollWidth == innerWidth while the content still overflows.
  for (const path of ["/resources/", "/technologies/", "/guides/"]) {
    for (const [width, height] of [
      [390, 844],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      const state = await page.evaluate(() => {
        const root = document.documentElement;
        const cards = [...document.querySelectorAll(".resource-card")].map(
          (card) => {
            const box = card.getBoundingClientRect();
            return { left: box.left, right: box.right };
          },
        );
        const offenders = [...document.querySelectorAll("body *")].filter(
          (element) => {
            const box = element.getBoundingClientRect();
            return box.width > 0 && box.right > root.clientWidth + 1;
          },
        );
        return {
          scrollWidth: root.scrollWidth,
          clientWidth: root.clientWidth,
          cards,
          offenders: offenders.slice(0, 5).map((element) => element.tagName),
        };
      });

      expect(
        state.cards.length,
        `${path} renders resource cards`,
      ).toBeGreaterThan(0);
      expect(
        state.scrollWidth,
        `${path} at ${width}px with 200% text`,
      ).toBeLessThanOrEqual(state.clientWidth);
      expect(state.offenders, `${path} has nothing past ${width}px`).toEqual(
        [],
      );
      for (const card of state.cards) {
        expect(
          card.left,
          `${path} card starts on screen`,
        ).toBeGreaterThanOrEqual(0);
        expect(
          card.right,
          `${path} card ends inside ${width}px`,
        ).toBeLessThanOrEqual(state.clientWidth + 1);
      }
    }
  }
});

test("local-first holds at 200% text and names the hosted tier", async ({
  page,
}) => {
  // R-420: these 200 %-text cases navigate repeatedly (some over every service or
  // product page at two widths), so under nexus's normal background load one slow
  // navigation can eat the whole 45 s default budget (R-419: a 45,000 ms timeout on
  // a page that had already rendered). Triple the budget; every width and reflow
  // assertion is untouched.
  test.slow();

  // This page measured scrollWidth == innerWidth while still overflowing, so
  // assert against clientWidth (the layout viewport) instead.
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/local-first/");
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const state = await page.evaluate(() => {
      const root = document.documentElement;
      const offenders = [...document.querySelectorAll("body *")].filter(
        (element) => {
          const box = element.getBoundingClientRect();
          return box.width > 0 && box.right > root.clientWidth + 1;
        },
      );
      return {
        scrollWidth: root.scrollWidth,
        clientWidth: root.clientWidth,
        offenders: offenders.slice(0, 5).map((element) => element.tagName),
      };
    });
    expect(
      state.scrollWidth,
      `local-first at ${width}px with 200% text`,
    ).toBeLessThanOrEqual(state.clientWidth);
    expect(state.offenders, `no element past the viewport at ${width}`).toEqual(
      [],
    );
  }

  // R-55 half: the hosted frontier tier is named with its caveat, and the
  // related-pages list links the AI implementation service.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/local-first/");
  const body = await page.locator("main").innerText();
  for (const name of ["Claude", "OpenAI", "Grok", "hosted"]) {
    expect(body.toLowerCase(), `local-first names ${name}`).toContain(
      name.toLowerCase(),
    );
  }
  expect(body).toContain("imply a partnership");
  expect(body).toContain("free of external data transfer");
  // Scope to the page body: the primary nav also carries this label.
  await expect(
    page
      .locator("#main-content")
      .getByRole("link", { name: "AI Implementation", exact: true }),
  ).toHaveAttribute("href", "/services/private-ai/");
});

test("compliance panels hold at 200% text on small viewports", async ({
  page,
}) => {
  // R-420: these 200 %-text cases navigate repeatedly (some over every service or
  // product page at two widths), so under nexus's normal background load one slow
  // navigation can eat the whole 45 s default budget (R-419: a 45,000 ms timeout on
  // a page that had already rendered). Triple the budget; every width and reflow
  // assertion is untouched.
  test.slow();

  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/compliance/");
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const state = await page.evaluate(() => {
      const panels = [...document.querySelectorAll(".glass-panel")].map(
        (panel) => {
          const box = panel.getBoundingClientRect();
          return { left: box.left, right: box.right };
        },
      );
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth,
        panels,
        panelsInside: panels.every(
          (box) => box.left >= -0.5 && box.right <= innerWidth + 0.5,
        ),
      };
    });
    expect(
      state.scrollWidth,
      `compliance at ${width}px with 200% text`,
    ).toBeLessThanOrEqual(state.innerWidth);
    expect(state.panels.length).toBeGreaterThanOrEqual(3);
    expect(state.panelsInside, `panels inside at ${width}`).toBe(true);
  }
});

test("the compliance page links the case studies from its body", async ({
  page,
  request,
}) => {
  // R-289: /compliance/ had no in-body link to the proof surface, so the
  // about -> compliance -> case study -> contact path could only reach it from
  // the footer (1440) or the drawer's More section (390).
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/compliance/?cb=r289-casestudies");

    const links = page.locator('main a[href^="/case-studies/"]');
    expect(
      await links.count(),
      `compliance case-studies links at ${viewport.width}px`,
    ).toBeGreaterThanOrEqual(1);

    const first = links.first();
    await expect(
      first,
      `compliance case-studies link visible at ${viewport.width}px`,
    ).toBeVisible();
    const href = (await first.getAttribute("href")) ?? "";
    expect(href).toMatch(/^\/case-studies\//);

    const direct = await request.get(href, { maxRedirects: 0 });
    expect(direct.status(), `${href} serves 200 in one hop`).toBe(200);
  }
});

test("the HIPAA assessment page states the assessment-is-not-a-certification limit", async ({
  page,
}) => {
  // R-288: the page promised "Assessment documentation suitable for compliance
  // records and audit support" with no limit sentence anywhere in its text or
  // HTML, while the sibling /technologies/hipaa-compliance/ page already carried
  // one. The same sentence now renders in this page's body; it must stay visible
  // and must not introduce horizontal overflow at 390.
  const limit =
    "it is not a certification and does not make a practice HIPAA-certified";

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/services/hipaa-security-assessment/?cb=r288-limit");
    await page.evaluate(() => document.fonts.ready);

    const state = await page.evaluate((needle) => {
      const main = document.querySelector("main");
      // Count in rendered copy only: the page carries JSON-LD/RSC scripts inside
      // main whose textContent repeats the sentence.
      const clone = main?.cloneNode(true) as HTMLElement | null;
      clone?.querySelectorAll("script, style").forEach((node) => node.remove());
      const text = clone?.textContent ?? "";
      const probe = [...(main?.querySelectorAll("p") ?? [])].find((node) =>
        (node.textContent ?? "").includes(needle),
      );
      return {
        count: text.split(needle).length - 1,
        visible: probe
          ? probe.getBoundingClientRect().width > 0 &&
            getComputedStyle(probe).visibility !== "hidden"
          : false,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    }, limit);

    expect(state.count, `limit sentence at ${viewport.width}px`).toBe(1);
    expect(state.visible, `limit sentence visible at ${viewport.width}px`).toBe(
      true,
    );
    expect(
      state.scrollWidth,
      `no horizontal overflow on /services/hipaa-security-assessment/ at ${viewport.width}px`,
    ).toBeLessThanOrEqual(state.innerWidth);
  }
});

test("the industry pages state the assessment-is-not-a-certification limit", async ({
  page,
}) => {
  // R-299: /industries/medical-offices/ sold "HIPAA security assessments that
  // find real risks" and "documentation ... for audit readiness" with no limit
  // sentence, and /industries/manufacturing-defense/ sold NIST 800-171 gap
  // assessments and SPRS preparation with none either — while the sibling
  // service and technology pages already carried the wording.
  const pages = [
    {
      path: "/industries/medical-offices/",
      limit:
        "it is not a certification and does not make a practice HIPAA-certified",
    },
    {
      path: "/industries/manufacturing-defense/",
      limit: "assessment and documentation support, not a certification",
    },
  ];

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    for (const entry of pages) {
      await page.goto(`${entry.path}?cb=r299-limit`);
      await page.evaluate(() => document.fonts.ready);

      const state = await page.evaluate((needle) => {
        const main = document.querySelector("main");
        // Count in rendered copy only: the page carries JSON-LD/RSC scripts
        // inside main whose textContent repeats the sentence.
        const clone = main?.cloneNode(true) as HTMLElement | null;
        clone
          ?.querySelectorAll("script, style")
          .forEach((node) => node.remove());
        const text = clone?.textContent ?? "";
        const probe = [...(main?.querySelectorAll("p") ?? [])].find((node) =>
          (node.textContent ?? "").includes(needle),
        );
        return {
          count: text.split(needle).length - 1,
          visible: probe
            ? probe.getBoundingClientRect().width > 0 &&
              getComputedStyle(probe).visibility !== "hidden"
            : false,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      }, entry.limit);

      expect(
        state.count,
        `${entry.path} limit sentence at ${viewport.width}px`,
      ).toBe(1);
      expect(
        state.visible,
        `${entry.path} limit sentence visible at ${viewport.width}px`,
      ).toBe(true);
      expect(
        state.scrollWidth,
        `${entry.path} horizontal overflow at ${viewport.width}px`,
      ).toBeLessThanOrEqual(state.innerWidth);
    }
  }
});

test("technology finder lists the selected service on every result card", async ({
  page,
}) => {
  // R-93: the filter matched the full relatedServices list while each card
  // rendered only the first two entries, so a filtered card could omit the
  // very service that selected it (e.g. microsoft-365 returned the Active
  // Directory card, which listed only Infrastructure Hardening / MSP
  // Transition).
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/technologies/");

  const options = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll<HTMLOptionElement>(
        "#technology-service-filter option",
      ),
    )
      .filter((option) => option.value !== "all")
      .map((option) => ({
        value: option.value,
        label: option.textContent?.trim() ?? "",
      })),
  );
  expect(options.length, "service options").toBeGreaterThanOrEqual(10);

  const readState = () =>
    page.evaluate(() => {
      const normalise = (value: string | null | undefined) =>
        (value ?? "").replace(/\s+/g, " ").trim();
      const cards = Array.from(document.querySelectorAll(".resource-card")).map(
        (card) => ({
          name: normalise(card.querySelector("h2")?.textContent),
          related: normalise(
            card.querySelector(".resource-related-links")?.textContent,
          ),
          hrefs: Array.from(
            card.querySelectorAll(".resource-related-links a"),
          ).map((link) => link.getAttribute("href") ?? ""),
        }),
      );
      return {
        cards,
        status: normalise(
          document.querySelector(".filter-status [role=status]")?.textContent,
        ),
        empty: normalise(
          document.querySelector(".resource-grid + .detail-section h2")
            ?.textContent,
        ),
      };
    });

  for (const option of options) {
    await page.selectOption("#technology-service-filter", option.value);
    await page.waitForTimeout(30);
    const state = await readState();

    expect(
      state.cards.length,
      `${option.value}: rendered cards`,
    ).toBeGreaterThan(0);
    expect(
      state.status,
      `${option.value}: counter matches rendered cards`,
    ).toBe(`Showing ${state.cards.length} of 22 technologies`);

    const missing = state.cards.filter(
      (card) => !card.related.includes(option.label),
    );
    expect(
      missing.map((card) => card.name),
      `${option.value} (${option.label}): cards that do not list the selected service`,
    ).toEqual([]);

    const unlinked = state.cards.filter(
      (card) => !card.hrefs.includes(`/services/${option.value}/`),
    );
    expect(
      unlinked.map((card) => card.name),
      `${option.value}: cards without a link to the selected service`,
    ).toEqual([]);
  }

  // The five cards Review measured, by name, with the service that selected them.
  const named: Array<[string, string]> = [
    ["microsoft-365", "Active Directory"],
    ["infrastructure-hardening", "NIST 800-53"],
    ["hipaa-security-assessment", "Microsoft 365"],
    ["vendor-lockout-recovery", "Ubiquiti UniFi"],
    ["nist-800-171-readiness", "Tenable.sc"],
  ];
  for (const [service, cardName] of named) {
    await page.selectOption("#technology-service-filter", service);
    await page.waitForTimeout(30);
    const state = await readState();
    const card = state.cards.find((entry) => entry.name === cardName);
    expect(card, `${cardName} card rendered for ${service}`).toBeDefined();
    expect(
      card!.hrefs,
      `${cardName} card links the service that selected it (${service})`,
    ).toContain(`/services/${service}/`);
  }

  // Empty intersection keeps the zero state; Reset restores 22/22.
  await page.selectOption("#technology-service-filter", "microsoft-365");
  await page.selectOption("#technology-industry-filter", "medical-offices");
  await page.getByRole("button", { name: "Cameras and Local AI" }).click();
  await page.waitForTimeout(50);
  const empty = await readState();
  expect(empty.cards.length, "empty intersection cards").toBe(0);
  expect(empty.empty).toBe("No direct matches.");

  await page.getByRole("button", { name: "Reset filters" }).click();
  await page.waitForTimeout(50);
  const reset = await readState();
  expect(reset.cards.length, "reset restores every card").toBe(22);
  expect(reset.status).toBe("Showing 22 of 22 technologies");

  // Containment does not regress now that the five three-service cards render
  // their third link.
  for (const width of [390, 320] as const) {
    for (const zoom of [1, 2] as const) {
      await page.setViewportSize({ width: 844, height: 900 });
      await page.goto("/technologies/");
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "100%";
      });
      await page.setViewportSize({ width, height: 900 });
      if (zoom === 2) {
        await page.evaluate(() => {
          document.documentElement.style.fontSize = "200%";
        });
      }
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(120);
      const state = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        offenders: Array.from(
          document.querySelectorAll(".resource-card"),
        ).filter(
          (card) =>
            card.getBoundingClientRect().right >
            document.documentElement.clientWidth + 1,
        ).length,
      }));
      expect(
        state.scrollWidth,
        `${width}px at ${zoom * 100}% text`,
      ).toBeLessThanOrEqual(state.clientWidth);
      expect(state.offenders, `cards inside at ${width}px ${zoom * 100}%`).toBe(
        0,
      );
    }
  }
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "100%";
  });
});

test("technology finder keyboard focus keeps the 3px ring", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/technologies/");

  const controls = [
    "#technology-filter",
    "#technology-service-filter",
    "#technology-industry-filter",
  ];

  for (const selector of controls) {
    // Reach the control with the keyboard so :focus-visible applies, exactly
    // like the Tab walk Review measured (stops 10-12 on this page).
    await page.locator("body").click({ position: { x: 4, y: 4 } });
    let reached = false;
    for (let press = 0; press < 25 && !reached; press += 1) {
      await page.keyboard.press("Tab");
      reached = await page.evaluate(
        (id) => document.activeElement?.id === id,
        selector.slice(1),
      );
    }
    expect(reached, `${selector} reachable by Tab`).toBe(true);

    const ring = await page.evaluate((id) => {
      const element = document.getElementById(id);
      if (!element) return null;
      const style = getComputedStyle(element);
      return {
        active: document.activeElement === element,
        width: parseFloat(style.outlineWidth),
        style: style.outlineStyle,
      };
    }, selector.slice(1));
    expect(ring, `${selector} exists`).not.toBeNull();
    expect(ring!.active, `${selector} keeps focus`).toBe(true);
    expect(ring!.style, `${selector} outline style`).not.toBe("none");
    expect(ring!.width, `${selector} outline width`).toBeGreaterThanOrEqual(3);
  }
});

test("home reaches the resources index and then the policy kit", async ({
  page,
}) => {
  await page.goto("/");
  const response = await page.goto("/resources/");
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.nextgridit.com/resources/",
  );
  // The kit is the reason the index exists; prove the forwarding link works.
  const kitLink = page.getByRole("link", {
    name: /open the policy starter kit/i,
  });
  await expect(kitLink).toHaveAttribute(
    "href",
    "/resources/policy-starter-kit/",
  );
  const kit = await page.goto("/resources/policy-starter-kit/");
  expect(kit?.status()).toBe(200);
  await expect(page).toHaveTitle(/Policy Starter Kit/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.nextgridit.com/resources/policy-starter-kit/",
  );
});

test("labs open-source cards open the product pages that own the quick start", async ({
  page,
  request,
}) => {
  await page.goto("/labs/");

  const cards = [
    {
      heading: "Aegis SSH MCP",
      href: "/products/aegis-ssh-mcp/",
      quickStart:
        "https://github.com/nextgridit-team/Aegis-SSH-MCP#quick-start",
      issues: "https://github.com/nextgridit-team/Aegis-SSH-MCP/issues",
    },
    {
      heading: "Aegis API MCP",
      href: "/products/aegis-api-mcp/",
      quickStart:
        "https://github.com/nextgridit-team/Aegis-API-MCP#quick-start",
      issues: null,
    },
    {
      heading: "DNS Blocking",
      href: "/products/dns-blocking/",
      quickStart: null,
      issues: null,
    },
  ];

  for (const card of cards) {
    // The card is the link for a simple entry and wraps one for the expanded
    // entry, so assert on the anchor that carries the product route.
    const action = page.locator(`a[href="${card.href}"]`).first();
    await expect(
      action,
      `${card.heading} card opens its product page`,
    ).toBeVisible();
    await expect(
      action,
      `${card.heading} card label describes its destination`,
    ).toContainText(/product page/i);
    // The label must not promise GitHub when the card is an internal route.
    await expect(
      page
        .locator("article, a")
        .filter({ has: page.getByRole("heading", { name: card.heading }) })
        .first(),
    ).not.toContainText("View on GitHub");

    const destination = await request.get(card.href, { maxRedirects: 0 });
    expect(destination.status(), `${card.href} resolves`).toBe(200);
    const body = await destination.text();
    if (card.quickStart) {
      expect(body, `${card.href} exposes its quick start`).toContain(
        card.quickStart.replace("&", "&amp;"),
      );
    }
    if (card.issues) {
      expect(body, `${card.href} exposes the repo issue link`).toContain(
        card.issues,
      );
    }
  }
});

test("Labs lookup validates domains and shows provider results and retry errors", async ({
  page,
}) => {
  await page.goto("/labs/");
  const input = page.getByLabel("Public domain", { exact: true });
  await input.fill("not-a-domain");
  await page.getByRole("button", { name: "Look up mail provider" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Enter a valid domain",
  );
  await input.fill("example.com");
  await page.route("**/api/surface-scan", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        domain: "example.com",
        environment: "Microsoft 365 mail routing",
        mxRecords: ["example-com.mail.protection.outlook.com"],
        summary:
          "Public MX records identify the mail provider; they do not establish security posture.",
      }),
    }),
  );
  await page.getByRole("button", { name: "Look up mail provider" }).click();
  await expect(
    page.getByRole("heading", {
      name: "example.com: Microsoft 365 mail routing",
    }),
  ).toBeVisible();
  await page.unroute("**/api/surface-scan");
  await page.route("**/api/surface-scan", (route) =>
    route.fulfill({
      status: 502,
      contentType: "application/json",
      body: '{"error":"Lookup unavailable"}',
    }),
  );
  await page.getByRole("button", { name: "Look up mail provider" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Please try again",
  );
  await expect(input).toHaveValue("example.com");
});

test("product pages hold at 200% text and keep wide code scrollable", async ({
  page,
  request,
}) => {
  // R-420: these 200 %-text cases navigate repeatedly (some over every service or
  // product page at two widths), so under nexus's normal background load one slow
  // navigation can eat the whole 45 s default budget (R-419: a 45,000 ms timeout on
  // a page that had already rendered). Triple the budget; every width and reflow
  // assertion is untouched.
  test.slow();

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const paths = [
    ...new Set(
      [
        ...sitemap.matchAll(
          /<loc>https:\/\/www\.nextgridit\.com(\/products\/[^<]*)<\/loc>/g,
        ),
      ].map((match) => match[1]),
    ),
  ].sort();
  expect(paths.length).toBeGreaterThanOrEqual(9);
  expect(paths).toContain("/products/aegis-waf/");
  expect(paths).toContain("/products/aegis-api-mcp/");

  for (const path of paths) {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      const state = await page.evaluate(() => {
        const wide = [...document.querySelectorAll("pre, code")].filter(
          (element) => element.getBoundingClientRect().width > innerWidth,
        );
        const contained = wide.every((element) => {
          let node = element.parentElement;
          while (node) {
            if (["auto", "scroll"].includes(getComputedStyle(node).overflowX)) {
              return true;
            }
            node = node.parentElement;
          }
          return false;
        });
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth,
          wideCode: wide.length,
          contained,
        };
      });
      expect(
        state.scrollWidth,
        `${path} at ${width}px with 200% text`,
      ).toBeLessThanOrEqual(state.innerWidth);
      // A wide snippet must scroll inside its own container, never the page.
      if (state.wideCode > 0) {
        expect(state.contained, `${path} code contained at ${width}`).toBe(
          true,
        );
      }
    }
  }
});

test("service pages hold at 200% text on small viewports", async ({
  page,
  request,
}) => {
  // R-420: these 200 %-text cases navigate repeatedly (some over every service or
  // product page at two widths), so under nexus's normal background load one slow
  // navigation can eat the whole 45 s default budget (R-419: a 45,000 ms timeout on
  // a page that had already rendered). Triple the budget; every width and reflow
  // assertion is untouched.
  test.slow();

  // The sitemap is the authoritative list of the service pages; deriving the
  // list here keeps the assertion covering every page the hub can add later.
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const hrefs = [
    ...new Set(
      [
        ...sitemap.matchAll(
          /<loc>https:\/\/www\.nextgridit\.com(\/services\/[^<]+)<\/loc>/g,
        ),
      ].map((match) => match[1]),
    ),
  ].sort();
  expect(hrefs.length).toBeGreaterThanOrEqual(16);

  for (const href of hrefs) {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(href);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      const state = await page.evaluate(() => {
        const inside = (selector: string) => {
          const element = document.querySelector(selector);
          if (!element) return true;
          const box = element.getBoundingClientRect();
          return box.left >= -0.5 && box.right <= innerWidth + 0.5;
        };
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth,
          intro: inside(".page-intro"),
          heading: inside(".page-intro h1"),
          actions: inside(".intro-actions"),
          button: inside(".button-primary"),
        };
      });
      expect(
        state.scrollWidth,
        `${href} at ${width}px with 200% text`,
      ).toBeLessThanOrEqual(state.innerWidth);
      expect(state.intro, `${href} intro at ${width}`).toBe(true);
      expect(state.heading, `${href} heading at ${width}`).toBe(true);
      expect(state.actions, `${href} actions at ${width}`).toBe(true);
      expect(state.button, `${href} primary button at ${width}`).toBe(true);
    }
  }
});

test("text resizing and reduced motion preserve usable navigation and content", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    // Lazy-loaded hero imagery can settle a frame after fonts; require the
    // settled layout rather than the transient during asset load.
    await expect
      .poll(
        () =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        { timeout: 2000 },
      )
      .toBe(true);
    const overlaps = await page.locator(".header-row").evaluate((header) => {
      const boxes = [...header.children]
        .map((element) => element.getBoundingClientRect())
        .filter((rect) => rect.width && rect.height);
      return boxes.some((rect, index) =>
        boxes
          .slice(index + 1)
          .some(
            (other) =>
              rect.right > other.left + 1 &&
              rect.left < other.right - 1 &&
              rect.bottom > other.top + 1 &&
              rect.top < other.bottom - 1,
          ),
      );
    });
    expect(overlaps, `text resize header at ${width}`).toBe(false);
    expect(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).scrollBehavior,
      ),
    ).toBe("auto");
    // R-458: the drawer trigger is hidden from 1320 up, so the drawer exercise
    // runs at 390 (where the trigger is the header's affordance) and the 1440
    // branch pins the exclusive state instead.
    if (width === 1440) {
      const state = await page.evaluate(() => {
        const visible = (selector: string) => {
          const element = document.querySelector<HTMLElement>(selector);
          if (!element) return false;
          const box = element.getBoundingClientRect();
          return (
            box.width > 2 &&
            box.height > 2 &&
            getComputedStyle(element).display !== "none"
          );
        };
        return {
          nav: visible(".desktop-nav"),
          trigger: visible(".menu-trigger"),
        };
      });
      // At 200% text the container collapses, so the nav gives way to the
      // trigger — the states stay exclusive and navigation is never lost.
      expect(
        state.nav && state.trigger,
        "1440 at 200% text never shows both header states",
      ).toBe(false);
      expect(
        state.nav || state.trigger,
        "1440 at 200% text keeps a navigation affordance",
      ).toBe(true);
    }
    if (width === 320) {
      const trigger = page.getByRole("button", {
        name: "Open navigation menu",
      });
      await trigger.click();
      await expect(page.locator("main")).toHaveAttribute("inert", "");
      const lastControl = page
        .locator("#mobile-navigation")
        .getByRole("button", { name: "Light", exact: true });
      await lastControl.focus();
      await expect(lastControl).toBeInViewport();
      // At 320 the drawer stays open when the text size changes; close it the
      // way a keyboard visitor would and require the page to come back.
      await page.keyboard.press("Escape");
      await expect(page.locator("main")).not.toHaveAttribute("inert", "");
      await expect(page.locator("#mobile-navigation")).toBeHidden();
    }
  }
});

test("phone and tablet contents navigate before the article, with usable touch controls", async ({
  page,
}) => {
  for (const width of [390, 768, 820]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, label] of [
      ["/guides/why-local-dns-matters/", "In this guide"],
      [
        "/resources/policy-starter-kit/password-and-mfa-policy/",
        "In this document",
      ],
    ]) {
      await page.goto(path);
      const contents = page.locator(".reading-contents-mobile");
      expect(
        await contents.evaluate(
          (element) =>
            !!(
              element.compareDocumentPosition(
                document.querySelector("article")!,
              ) & Node.DOCUMENT_POSITION_FOLLOWING
            ),
        ),
      ).toBe(true);
      await expect(contents.locator("summary")).toContainText(label);
      await contents.locator("summary").click();
      const link = contents.getByRole("link").last();
      const href = await link.getAttribute("href");
      await link.click();
      await expect(page.locator(href!)).toBeInViewport();
      await expect
        .poll(() =>
          page
            .locator(href!)
            .evaluate((element) => element.getBoundingClientRect().top),
        )
        .toBeGreaterThan(67);
    }
    await page.goto("/technologies/");
    for (const button of await page.locator(".category-filters button").all()) {
      const box = await button.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }
  }
});

test("navigation transitions keep short landscape menus usable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 820, height: 480 });
  await page.goto("/");
  const panel = page.locator("#mobile-navigation");
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  const review = panel.getByRole("link", {
    name: "Request a Security & AI Readiness Review",
  });
  await review.focus();
  await expect(review).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveAttribute("inert", "");
  await expect(panel).toBeHidden();
  // Every top-level destination is a real link in the desktop nav. Six, then
  // eight when R-51 added project fit and the FAQ, nine when R-69 gave the
  // product catalogue a visible desktop path, ten with R-94's resources hub,
  // eleven with R-195's services hub, twelve with R-290's industries hub.
  // R-720: five sit in the row and nine under "More"; all fourteen remain
  // real links inside the desktop nav.
  await page.setViewportSize({ width: 1440, height: 900 });
  const desktopLinks = page.locator(".desktop-nav a.nav-link");
  await expect(desktopLinks).toHaveCount(14);
  await expect(desktopLinks.first()).toHaveAttribute(
    "href",
    "/services/cybersecurity-services/",
  );
});

test("section motion runs once, respects changed preferences, and content works without JavaScript", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  // Observe actual animation creation, rather than inferring it from attributes.
  await page.evaluate(() => {
    const original = Element.prototype.animate;
    const recorded: string[] = [];
    Object.assign(window, { recordedArrivals: recorded });
    Element.prototype.animate = function (frames, options) {
      if (typeof options === "object" && options.id === "section-arrival")
        recorded.push(this.textContent!.slice(0, 80));
      return original.call(this, frames, options);
    };
  });
  const section = page.locator("[data-reveal]").first();
  await section.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as { recordedArrivals: string[] }).recordedArrivals
            .length,
      ),
    )
    .toBeGreaterThan(0);
  await expect
    .poll(() => section.evaluate((element) => element.getAnimations().length))
    .toBe(0);
  const firstCount = await page.evaluate(
    () =>
      (window as unknown as { recordedArrivals: string[] }).recordedArrivals
        .length,
  );
  await page.evaluate(() => scrollTo(0, 0));
  await section.scrollIntoViewIfNeeded();
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { recordedArrivals: string[] }).recordedArrivals
          .length,
    ),
  ).toBe(firstCount);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("[data-reveal]").last().scrollIntoViewIfNeeded();
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { recordedArrivals: string[] }).recordedArrivals
          .length,
    ),
  ).toBe(firstCount);
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const plain = await context.newPage();
  await plain.goto("/");
  await expect(plain.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(plain.locator(".project-cta")).toBeVisible();
  await plain.goto("/guides/why-local-dns-matters/");
  await plain.locator(".reading-contents-mobile summary").click();
  await expect(
    plain.locator(".reading-contents-mobile").getByRole("link").first(),
  ).toBeVisible();
  await expect(plain.locator("article")).toBeVisible();
  await context.close();
});

test("service finder supports touch, keyboard selection, and real service destinations", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const tabs = page.getByRole("tablist", {
    name: "What do you need help with?",
  });
  await expect(
    tabs.getByRole("tab", { name: "Connect", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  const protect = tabs.getByRole("tab", { name: "Protect", exact: true });
  await protect.click();
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
  await expect(page.getByRole("tabpanel").getByRole("heading")).toContainText(
    "Know where you stand",
  );
  await protect.press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "Take control" })).toBeFocused();
  await expect(
    page
      .getByRole("tabpanel")
      .getByRole("link", { name: "Changing IT providers" }),
  ).toHaveAttribute("href", "/services/msp-transition/");
  await page.keyboard.press("Home");
  await expect(
    tabs.getByRole("tab", { name: "Connect", exact: true }),
  ).toBeFocused();
  await expect(
    page
      .getByRole("tabpanel")
      .getByRole("link", { name: "Networks, Wi-Fi & cabling" }),
  ).toHaveAttribute("href", "/services/network-wifi/");
  await page.keyboard.press("End");
  await page
    .getByRole("tabpanel")
    .getByRole("link", { name: "Changing IT providers" })
    .click();
  await expect(page).toHaveURL(/\/services\/msp-transition\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("decorative globe has no controls, stops offscreen, and responds to reduced-motion changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const canvas = page.locator(".network-globe canvas[data-ready=true]");
  await expect(canvas).toBeVisible();
  const picture = () =>
    canvas.evaluate((element) => (element as HTMLCanvasElement).toDataURL());
  const first = await picture();
  await expect.poll(picture).not.toBe(first);
  await expect(page.locator(".network-globe button")).toHaveCount(0);
  await page.locator("footer").scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  const offscreen = await picture();
  await page.waitForTimeout(250);
  expect(await picture()).toBe(offscreen);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(picture).not.toBe(offscreen);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".network-globe canvas")).toHaveCount(0);
  await expect(page.locator(".network-globe img")).toBeVisible();
  await expect(page.locator(".network-globe button")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(canvas).toBeVisible();
  await expect(page.locator(".network-globe button")).toHaveCount(0);
});

test("a saved dark theme is applied before the first content paint", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("nextgridit-theme", "dark");
    const audit = { applied: 0 };
    Object.assign(window, { themeBootAudit: audit });
    const observer = new MutationObserver((mutations) => {
      if (
        mutations.some(
          (mutation) => mutation.target === document.documentElement,
        ) &&
        document.documentElement.dataset.theme === "dark"
      ) {
        audit.applied = performance.now();
        observer.disconnect();
      }
    });
    observer.observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  });
  await page.goto("/");
  await expect
    .poll(() =>
      page.evaluate(
        () => performance.getEntriesByName("first-contentful-paint").length,
      ),
    )
    .toBe(1);
  const timing = await page.evaluate(() => ({
    applied: (window as unknown as { themeBootAudit: { applied: number } })
      .themeBootAudit.applied,
    painted: performance.getEntriesByName("first-contentful-paint")[0]
      .startTime,
  }));
  expect(timing.applied).toBeGreaterThan(0);
  expect(timing.applied).toBeLessThanOrEqual(timing.painted);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("sample finding shows report facts; acknowledgment wall stays data-gated", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  const card = page.locator(".finding-card");
  await expect(card).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "What a finding looks like" }),
  ).toBeVisible();
  // The example label and its lead paragraphs come before the report facts.
  await expect(card.locator(".finding-example-label")).toHaveText(
    "Example assessment finding",
  );
  const cardText = (await card.innerText()).toLowerCase();
  const labelIndex = cardText.indexOf("example assessment finding");
  const meansIndex = cardText.indexOf("what it means.");
  const fixIndex = cardText.indexOf("the fix.");
  const metaIndex = cardText.indexOf("ng-sa-2026-014");
  expect(labelIndex).toBeGreaterThanOrEqual(0);
  expect(meansIndex).toBeGreaterThan(labelIndex);
  expect(fixIndex).toBeGreaterThan(meansIndex);
  expect(metaIndex).toBeGreaterThan(fixIndex);
  await expect(card.getByRole("heading", { level: 3 })).toContainText(
    "Password reset",
  );
  await expect(card.locator(".finding-severity")).toHaveText("High");
  await expect(card.locator(".finding-status")).toContainText("Verified fixed");
  await expect(card.getByText("CWE-307")).toBeVisible();
  await expect(card).toContainText("Names and hosts redacted");
  const services = page.getByRole("link", {
    name: "Penetration testing",
  });
  await expect(services).toHaveAttribute(
    "href",
    "/services/security-audits-pentesting/",
  );
  // The credit band renders only with real acknowledgment entries; Microsoft
  // is credited in MSRC's own advisory data for CVE-2025-33051.
  const wall = page.locator(".studio-ack-band");
  await expect(wall).toBeVisible();
  await expect(wall.getByRole("heading", { level: 2 })).toContainText(
    "acknowledged",
  );
  await expect(wall.getByRole("img", { name: "Microsoft" })).toHaveCount(1);
  await expect(
    wall.getByRole("link", { name: "Microsoft", exact: true }),
  ).toHaveAttribute(
    "href",
    "https://msrc.microsoft.com/update-guide/vulnerability/CVE-2025-33051",
  );
  const creditLink = wall.getByRole("link", {
    name: "Read Microsoft’s acknowledgment",
  });
  await expect(creditLink).toHaveAttribute(
    "href",
    "https://msrc.microsoft.com/update-guide/vulnerability/CVE-2025-33051",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(wall.getByRole("img", { name: "Microsoft" })).toHaveCount(1);
  const creditBox = await creditLink.boundingBox();
  expect(creditBox!.height).toBeGreaterThanOrEqual(44);
  const box = await services.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
});

test("home page shows hosted and local AI choices and the service page names the providers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const choices = page.getByRole("list", {
    name: "Hosted and local AI options",
  });
  await expect(choices).toBeVisible();
  await expect(choices).toContainText("Hosted");
  await expect(choices).toContainText("Claude, OpenAI, Grok");
  await expect(choices).toContainText("Local");
  await expect(choices).toContainText("Models you run yourself");
  await page.getByRole("link", { name: "Compare hosted and local AI" }).click();
  await expect(page).toHaveURL(/\/services\/private-ai\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Hosted and Local AI Implementation",
  );
  for (const provider of ["Anthropic", "Claude", "OpenAI", "Grok"]) {
    await expect(page.locator("main")).toContainText(provider);
  }
  await expect(
    page
      .locator('nav[aria-label="Related pages"]')
      .getByRole("link", { name: "Local-first systems", exact: true }),
  ).toHaveAttribute("href", "/local-first/");
  const bookingLinks = page
    .locator("main")
    .getByRole("link", { name: "Book a consultation" });
  expect(await bookingLinks.count()).toBeGreaterThan(0);
  for (const link of await bookingLinks.all()) {
    await expect(link).toHaveAttribute("href", siteConfig.bookingUrl);
  }
  // The hosted/local choice stays readable in the first mobile viewport.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(choices).toBeVisible();
  await expect(choices).toBeInViewport();
  // The longer service copy reflows without horizontal overflow.
  for (const width of [320, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/services/private-ai/");
    await expect(page.locator("h1")).toHaveCount(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `private-ai overflow at ${width}`,
    ).toBe(true);
  }
});

test("hosted and local AI choices stay fully visible in the first laptop viewport", async ({
  page,
}) => {
  const choices = page.getByRole("list", {
    name: "Hosted and local AI options",
  });
  for (const [width, height] of [
    [1366, 768],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(choices).toBeVisible();
    await expect(choices).toContainText("Claude, OpenAI, Grok");
    await expect(choices).toContainText("Models you run yourself");
    const box = await choices.boundingBox();
    expect(box, `choices box at ${width}x${height}`).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(
      box!.y + box!.height,
      `choices bottom at ${width}x${height}`,
    ).toBeLessThanOrEqual(height);
    // The sticky header must not cover the choices either.
    const header = await page.locator(".site-header").boundingBox();
    if (header && header.y + header.height > box!.y) {
      expect(box!.y).toBeGreaterThanOrEqual(header.y + header.height);
    }
  }
});

test("unknown routes return a real 404 with a descriptive title", async ({
  page,
}) => {
  const response = await page.goto("/definitely-not-a-page-xyz/");
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle(/Page not found \| NextGridIT/);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator('main a[href="/services/"]')).toBeVisible();
  await expect(page.locator('main a[href="/contact/"]')).toBeVisible();
});

test("shared header fits around the compact-laptop breakpoint", async ({
  page,
}) => {
  // R-94 added a tenth desktop label (/resources/); the row must keep fitting
  // from the 1280px compact breakpoint up, and the drawer must take over below
  // it with the same entry.
  for (const width of [390, 1280, 1319, 1320, 1366, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/products/aegis-ssh-mcp/");
    // The header is tuned against the shipped webfont; the fallback face is
    // ~70px wider across ten labels. Under a loaded preview server the font can
    // still be in flight, so measure only after it settles (R-69).
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `no horizontal overflow at ${width}`,
    ).toBe(true);
    const cta = page.locator(".header-cta");
    if (await cta.isVisible()) {
      const right = await cta.evaluate(
        (element) => element.getBoundingClientRect().right,
      );
      expect(
        right,
        `header CTA inside viewport at ${width}`,
      ).toBeLessThanOrEqual(width);
    }

    const header = await page.evaluate(() => {
      const visible = (element: Element | null) =>
        !!element && element.getBoundingClientRect().width > 1;
      const links = Array.from(
        document.querySelectorAll(".desktop-nav a"),
      ).filter((link) => visible(link));
      const ctaElement = document.querySelector(".header-cta");
      const ctaBox = visible(ctaElement)
        ? ctaElement!.getBoundingClientRect()
        : null;
      const trigger = document.querySelector(".menu-trigger");
      return {
        links: links.map((link) => ({
          href: link.getAttribute("href"),
          right: link.getBoundingClientRect().right,
          label: link.textContent?.trim() ?? "",
        })),
        ctaLeft: ctaBox ? ctaBox.left : null,
        triggerVisible: visible(trigger),
      };
    });

    if (header.links.length > 0) {
      // R-290: the desktop row carries twelve labels (Industries added).
      expect(header.links.length, `desktop nav links at ${width}`).toBe(14);
      expect(
        header.links.map((link) => link.href),
        `desktop nav carries /resources/ at ${width}`,
      ).toContain("/resources/");
      expect(
        header.links.map((link) => link.href),
        `desktop nav carries /industries/ at ${width}`,
      ).toContain("/industries/");
      // R-458 supersedes R-393 in this band: from 1320 up the desktop nav is the
      // only header state and the drawer trigger is hidden (it used to stand in
      // for the CTA here, which left two live controls at 1320 and 1366). The
      // CTA returns at 1440 (R-465), so 1320-1439 carries the nav and no header
      // contact control.
      // The enclosing branch already proves the desktop nav is live here.
      expect(
        header.triggerVisible,
        `drawer trigger hidden while the desktop nav is up at ${width}`,
      ).toBe(false);
      if (header.ctaLeft !== null) {
        const overlapping = header.links
          .filter((link) => link.right > header.ctaLeft!)
          .map((link) => link.label);
        expect(
          overlapping,
          `no header link overlaps the CTA at ${width}`,
        ).toEqual([]);
      }
    } else {
      // Below the container breakpoint the drawer carries the same entry.
      expect(header.triggerVisible, `hamburger shown at ${width}`).toBe(true);
      expect(
        await page.locator('#mobile-navigation a[href="/resources/"]').count(),
        `drawer carries /resources/ at ${width}`,
      ).toBe(1);
    }
  }
});

test("the resources hub has a visible header and drawer entry", async ({
  page,
}) => {
  // R-94: /resources/ was footer-only on desktop; the header label is the
  // already-public footer column heading, breadcrumb and hub eyebrow.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/resources/policy-starter-kit/");

  const headerEntries = await page.evaluate(() =>
    Array.from(document.querySelectorAll('a[href^="/resources/"]'))
      .filter((link) => !link.closest("footer"))
      .map((link) => ({
        href: link.getAttribute("href"),
        width: link.getBoundingClientRect().width,
        inHeader: !!link.closest(".site-header"),
      })),
  );
  expect(
    headerEntries.filter(
      (entry) => entry.href === "/resources/" && entry.width > 1,
    ).length,
    "at least one visible /resources/ link outside the footer at 1440",
  ).toBeGreaterThanOrEqual(1);
  expect(
    headerEntries.some(
      (entry) => entry.inHeader && entry.href === "/resources/",
    ),
    "/resources/ is in the desktop header row",
  ).toBe(true);

  const landing = await page.goto("/resources/");
  expect(landing?.status()).toBe(200);

  // 390: the drawer carries it, and it is reachable by opening the menu.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/resources/");
  const drawerLink = page.locator('#mobile-navigation a[href="/resources/"]');
  await expect(drawerLink).toHaveCount(1);
  await page.getByRole("button", { name: /open navigation menu/i }).click();
  await expect(page.locator("#mobile-navigation")).toHaveAttribute(
    "data-open",
    "true",
  );
  await expect(drawerLink).toBeVisible();
  await drawerLink.click();
  await expect(page).toHaveURL(/\/resources\/$/);
});

test("Aegis SSH-MCP media loads the video, diagram and active WebVTT cues", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/products/aegis-ssh-mcp/");
  const captionsResponse = await page.request.get(
    "/aegis/ssh-mcp-walkthrough.vtt",
  );
  expect(captionsResponse.status()).toBe(200);
  expect(captionsResponse.headers()["content-type"]).toContain("text/vtt");
  const video = page.locator("#walkthrough video");
  await expect(video).toHaveAttribute("preload", "metadata");
  await expect(video).toHaveJSProperty("defaultMuted", false);
  await expect(video).toHaveAttribute(
    "poster",
    "/aegis/ssh-mcp-walkthrough-poster.jpg",
  );
  const captions = page.locator('#walkthrough video track[kind="captions"]');
  await expect(captions).toHaveAttribute(
    "src",
    "/aegis/ssh-mcp-walkthrough.vtt",
  );
  await expect(captions).toHaveAttribute("srclang", "en");
  await expect(captions).toHaveAttribute("label", "English captions");
  // R-104: the walkthrough ships captions on by default, so a visitor who never
  // touches the track control still sees them.
  await expect(captions).toHaveAttribute("default", "");
  await video.evaluate((element) => {
    const media = element as HTMLVideoElement;
    media.load();
    const track = media.textTracks[0];
    if (track) track.mode = "showing";
  });
  await expect
    .poll(
      () =>
        video.evaluate(
          (element) =>
            (element as HTMLVideoElement).textTracks[0]?.cues?.length ?? 0,
        ),
      { timeout: 10000 },
    )
    .toBeGreaterThan(0);
  await expect
    .poll(
      () =>
        video.evaluate((element) => (element as HTMLVideoElement).readyState),
      { timeout: 10000 },
    )
    .toBeGreaterThanOrEqual(1);
  expect(
    await video.evaluate((element) => (element as HTMLVideoElement).duration),
  ).toBeCloseTo(28, 1);
  const flow = page.locator('img[src="/aegis/ssh-mcp-operator-flow.svg"]');
  await flow.scrollIntoViewIfNeeded();
  await expect
    .poll(
      () =>
        flow.evaluate((element) => (element as HTMLImageElement).naturalWidth),
      { timeout: 10000 },
    )
    .toBeGreaterThan(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("Aegis API-MCP walkthrough ships a first-party player, captions and transcript", async ({
  page,
  request,
}) => {
  // V-14: the API-MCP page carried no media while WAF, DNS, DLP and SSH-MCP did.
  // Every asset must stay same-origin static, because the route CSP serves
  // media-src 'self' and a third-party host would break the player silently.
  const assetBases = "/media/products/aegis-api-mcp/";
  const files: Array<[string, string]> = [
    ["walkthrough.mp4", "video/mp4"],
    ["walkthrough.vtt", "text/vtt"],
    ["walkthrough-poster.png", "image/png"],
  ];
  for (const [file, type] of files) {
    const response = await request.get(`${assetBases}${file}`);
    expect(response.status(), `${file} status`).toBe(200);
    expect(
      response.headers()["content-type"],
      `${file} content type`,
    ).toContain(type);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  const violations: string[] = [];
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /content security policy/i.test(message.text())
    ) {
      violations.push(message.text().slice(0, 140));
    }
  });
  await page.addInitScript(() => {
    (window as unknown as { __v: string[] }).__v = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { __v: string[] }).__v.push(
        `${event.violatedDirective} ${event.blockedURI}`,
      );
    });
  });
  await page.goto("/products/aegis-api-mcp/");

  const video = page.locator("#walkthrough video");
  await expect(video).toHaveAttribute("preload", "metadata");
  await expect(video).toHaveAttribute("playsinline", "");
  await expect(video).toHaveAttribute(
    "poster",
    "/media/products/aegis-api-mcp/walkthrough-poster.png",
  );
  await expect(
    page.locator('#walkthrough video source[type="video/mp4"]'),
  ).toHaveAttribute("src", "/media/products/aegis-api-mcp/walkthrough.mp4");

  const captions = page.locator('#walkthrough video track[kind="captions"]');
  await expect(captions).toHaveAttribute(
    "src",
    "/media/products/aegis-api-mcp/walkthrough.vtt",
  );
  await expect(captions).toHaveAttribute("srclang", "en");
  await expect(captions).toHaveAttribute("label", "English captions");
  await expect(captions).toHaveAttribute("default", "");

  await video.evaluate((element) => {
    const media = element as HTMLVideoElement;
    media.load();
    const track = media.textTracks[0];
    if (track) track.mode = "showing";
  });
  await expect
    .poll(
      () =>
        video.evaluate(
          (element) =>
            (element as HTMLVideoElement).textTracks[0]?.cues?.length ?? 0,
        ),
      { timeout: 15000 },
    )
    .toBe(7);
  await expect
    .poll(
      () =>
        video.evaluate((element) => (element as HTMLVideoElement).readyState),
      { timeout: 15000 },
    )
    .toBeGreaterThanOrEqual(1);
  expect(
    await video.evaluate((element) => (element as HTMLVideoElement).duration),
  ).toBeCloseTo(64.24, 1);

  // The transcript is the narration the captions carry, and the demo's fixture
  // framing has to stay visible next to it.
  const transcript = page.locator("#api-mcp-walkthrough-transcript");
  await expect(transcript).toBeVisible();
  await expect(transcript).toContainText("github_list_issues");
  await expect(transcript).toContainText("synthetic fixture");
  await expect(transcript).toContainText("MIT licensed");
  await expect(page.locator("#walkthrough figcaption")).toContainText(
    "synthetic",
  );

  // No claim the page must not make: no image-tag pullability, no response-time
  // promise, no real token or repository.
  const body = await page.locator("body").innerText();
  expect(body).not.toMatch(/ghcr\.io[^\s]*:1\.0/);
  expect(body).not.toMatch(/response time|turnkey/i);

  // Client width, not innerWidth: an overlay scrollbar makes innerWidth a false
  // reading on this harness (R-54, R-65).
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth, "no 390 overflow").toBeLessThanOrEqual(
    overflow.clientWidth,
  );

  const fired = await page.evaluate(
    () => (window as unknown as { __v: string[] }).__v,
  );
  expect(fired, "no securitypolicyviolation").toEqual([]);
  expect(violations, "no CSP console errors").toEqual([]);
});

test("Aegis exploit-detections walkthrough ships a first-party player and transcript", async ({
  page,
  request,
}) => {
  // V-15: the exploit-detections page carried no media. All three assets must
  // stay same-origin static, because the route CSP serves media-src 'self'.
  const assets: Array<[string, string]> = [
    ["walkthrough.mp4", "video/mp4"],
    ["walkthrough.vtt", "text/vtt"],
    ["walkthrough-poster.png", "image/png"],
  ];
  for (const [file, type] of assets) {
    const response = await request.get(
      `/media/products/exploit-detections/${file}`,
    );
    expect(response.status(), `${file} status`).toBe(200);
    expect(response.headers()["content-type"], `${file} type`).toContain(type);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  const violations: string[] = [];
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /content security policy/i.test(message.text())
    ) {
      violations.push(message.text().slice(0, 140));
    }
  });
  await page.addInitScript(() => {
    (window as unknown as { __v: string[] }).__v = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { __v: string[] }).__v.push(
        `${event.violatedDirective} ${event.blockedURI}`,
      );
    });
  });
  await page.goto("/products/exploit-detections/");

  const section = page.locator("#walkthrough");
  await expect(section).toBeVisible();
  const video = section.locator("video");
  await expect(video).toHaveAttribute("preload", "metadata");
  await expect(video).toHaveAttribute("playsinline", "");
  await expect(video).toHaveAttribute(
    "poster",
    "/media/products/exploit-detections/walkthrough-poster.png",
  );
  await expect(video.locator('source[type="video/mp4"]')).toHaveAttribute(
    "src",
    "/media/products/exploit-detections/walkthrough.mp4",
  );

  const captions = video.locator('track[kind="captions"]');
  await expect(captions).toHaveAttribute(
    "src",
    "/media/products/exploit-detections/walkthrough.vtt",
  );
  await expect(captions).toHaveAttribute("srclang", "en");
  await expect(captions).toHaveAttribute("default", "");

  await video.evaluate((element) => {
    const media = element as HTMLVideoElement;
    media.load();
    const track = media.textTracks[0];
    if (track) track.mode = "showing";
  });
  await expect
    .poll(
      () =>
        video.evaluate(
          (element) =>
            (element as HTMLVideoElement).textTracks[0]?.cues?.length ?? 0,
        ),
      { timeout: 15000 },
    )
    .toBe(6);
  await expect
    .poll(
      () =>
        video.evaluate((element) => (element as HTMLVideoElement).readyState),
      { timeout: 15000 },
    )
    .toBeGreaterThanOrEqual(1);
  expect(
    await video.evaluate((element) => (element as HTMLVideoElement).duration),
  ).toBeCloseTo(58.08, 1);

  const transcript = section.locator(
    "#exploit-detections-walkthrough-transcript",
  );
  await expect(transcript).toHaveCount(1);
  await expect(transcript).toContainText("Documentation, not a product");
  await expect(transcript).toContainText("CWE-59");
  await expect(transcript).toContainText("MIT license");

  // The status line above the player now carries the shipped v1.0.0 package
  // status (R-196); the page must still not acquire a detection-count or
  // coverage claim, and the video transcript stays methodology.
  await expect(page.locator(".product-status")).toContainText(
    "Status: Versioned detection content · v1.0.0",
  );
  const body = await page.locator("body").innerText();
  expect(body).not.toMatch(/\bdetects? (?:\d|all|every)\b/i);
  expect(body).not.toMatch(/coverage (?:of )?\d/);
  expect(body).not.toMatch(/responds? in \d/);
  expect(body).not.toMatch(/one package shipped/i);

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth, "section holds at 390").toBeLessThanOrEqual(
    overflow.clientWidth,
  );

  const fired = await page.evaluate(
    () => (window as unknown as { __v: string[] }).__v,
  );
  expect(fired, "no securitypolicyviolation").toEqual([]);
  expect(violations, "no CSP console errors").toEqual([]);
});

test("Exposure Intelligence explainer ships a labelled player, captions and transcript", async ({
  page,
  request,
}) => {
  // V-16: this page is design intent, not a shipped product. The media must
  // stay first-party (route CSP serves media-src 'self'), and the in-development
  // label has to stay above the player rather than being replaced by the video.
  const assets: Array<[string, string]> = [
    ["explainer.mp4", "video/mp4"],
    ["explainer.vtt", "text/vtt"],
    ["explainer-poster.png", "image/png"],
  ];
  for (const [file, type] of assets) {
    const response = await request.get(
      `/media/products/exposure-intelligence/${file}`,
    );
    expect(response.status(), `${file} status`).toBe(200);
    expect(response.headers()["content-type"], `${file} type`).toContain(type);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  const violations: string[] = [];
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /content security policy/i.test(message.text())
    ) {
      violations.push(message.text().slice(0, 140));
    }
  });
  await page.addInitScript(() => {
    (window as unknown as { __v: string[] }).__v = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { __v: string[] }).__v.push(
        `${event.violatedDirective} ${event.blockedURI}`,
      );
    });
  });
  await page.goto("/products/exposure-intelligence/");

  // The page's own status copy stays above the player.
  await expect(
    page.locator("main p", { hasText: "Not available yet" }).first(),
  ).toBeVisible();

  const section = page.locator("#explainer");
  await expect(section).toBeVisible();
  const label = section.locator("p", {
    hasText: "IN DEVELOPMENT — NOT AVAILABLE TODAY",
  });
  await expect(label).toBeVisible();

  const video = section.locator("video");
  await expect(video).toHaveAttribute("preload", "metadata");
  await expect(video).toHaveAttribute("playsinline", "");
  await expect(video).toHaveAttribute(
    "poster",
    "/media/products/exposure-intelligence/explainer-poster.png",
  );
  await expect(video.locator('source[type="video/mp4"]')).toHaveAttribute(
    "src",
    "/media/products/exposure-intelligence/explainer.mp4",
  );
  const captions = video.locator('track[kind="captions"]');
  await expect(captions).toHaveCount(1);
  await expect(captions).toHaveAttribute(
    "src",
    "/media/products/exposure-intelligence/explainer.vtt",
  );
  await expect(captions).toHaveAttribute("srclang", "en");
  await expect(captions).toHaveAttribute("default", "");

  // The label must precede the player in the document, not follow it.
  const order = await section.evaluate((element) => {
    const labelEl = [...element.querySelectorAll("p")].find((p) =>
      p.textContent?.includes("IN DEVELOPMENT"),
    );
    const videoEl = element.querySelector("video");
    if (!labelEl || !videoEl) return "missing";
    return labelEl.compareDocumentPosition(videoEl) &
      Node.DOCUMENT_POSITION_FOLLOWING
      ? "label-first"
      : "video-first";
  });
  expect(order, "label sits above the player").toBe("label-first");

  await video.evaluate((element) => {
    const media = element as HTMLVideoElement;
    media.load();
    const track = media.textTracks[0];
    if (track) track.mode = "showing";
  });
  await expect
    .poll(
      () =>
        video.evaluate(
          (element) =>
            (element as HTMLVideoElement).textTracks[0]?.cues?.length ?? 0,
        ),
      { timeout: 15000 },
    )
    .toBe(4);
  await expect
    .poll(
      () =>
        video.evaluate((element) => (element as HTMLVideoElement).readyState),
      { timeout: 15000 },
    )
    .toBeGreaterThanOrEqual(1);
  expect(
    await video.evaluate((element) => (element as HTMLVideoElement).duration),
  ).toBeCloseTo(43.68, 1);

  const transcript = section.locator(
    "#exposure-intelligence-explainer-transcript",
  );
  await expect(transcript).toHaveCount(1);
  await expect(transcript).toContainText("planned, not shipped");
  await expect(transcript).toContainText("not a vulnerability scanner");

  // No console, dashboard, scan-result, coverage figure, price, date, customer
  // name or email-frequency promise may appear on the page.
  const body = await page.locator("main").innerText();
  expect(body).not.toMatch(
    /\b(?:\d+)\s*(?:assets|findings|vulnerabilities)\b/i,
  );
  expect(body).not.toMatch(/\$\d|per month|\/month/i);
  expect(body).not.toMatch(/no spam|one email/i);
  expect(body).not.toMatch(
    /available (?:in )?(?:q[1-4]|january|february|march|april|may|june|july|august|september|october|november|december|20\d\d)/i,
  );

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth, "explainer holds at 390").toBeLessThanOrEqual(
    overflow.clientWidth,
  );

  const fired = await page.evaluate(
    () => (window as unknown as { __v: string[] }).__v,
  );
  expect(fired, "no securitypolicyviolation").toEqual([]);
  expect(violations, "no CSP console errors").toEqual([]);
});

test("the footer links the live YouTube channel and the schema keeps the clean URL", async ({
  page,
}) => {
  // Ben, 2026-12-07: the channel is live at @NextGridIT. The footer link carries
  // the media plan's UTM tags; the schema sameAs carries the untagged URL so
  // Google consolidates the entity rather than a campaign variant.
  await page.goto("/");
  const link = page.locator('footer a[aria-label="NextGridIT on YouTube"]');
  await expect(link).toHaveCount(1);
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  expect(href).toContain("https://www.youtube.com/@NextGridIT");
  expect(href).toContain("utm_source=nextgridit.com");
  expect(href).toContain("utm_medium=social");
  expect(href).toContain("utm_campaign=consulting-local");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");

  const organization = await page
    .locator("#organization-schema")
    .evaluate((node) => JSON.parse(node.textContent ?? "{}"));
  expect(organization.sameAs).toContain(
    "https://www.linkedin.com/company/next-grid-it",
  );
  expect(organization.sameAs).toContain("https://www.youtube.com/@NextGridIT");
  expect(
    organization.sameAs.filter((url: string) => url.includes("utm_")).length,
  ).toBe(0);
});

test("city maps keep the decorative geography out of the tab order", async ({
  page,
}) => {
  // R-144: react-simple-maps puts tabIndex="0" on every geography <path>, so the
  // state outline was a keyboard stop with no role, no name, no handler and no
  // focus ring — the inline `outline: none` in its style map killed the site's
  // 3px :focus-visible ring. Only the pin links should be focusable.
  const cities = [
    "/service-areas/seneca-sc/",
    "/service-areas/clemson-sc/",
    "/service-areas/anderson-sc/",
    "/service-areas/easley-sc/",
    "/service-areas/greenville-sc/",
  ];
  await page.setViewportSize({ width: 1440, height: 900 });

  for (const path of cities) {
    await page.goto(path);
    await page.waitForSelector(".rsm-geography", { timeout: 20000 });

    const geography = await page.evaluate(() => {
      const element = document.querySelector(".rsm-geography");
      if (!element) return null;
      return {
        tabIndex: element.getAttribute("tabindex"),
        ariaHidden: element.getAttribute("aria-hidden"),
        focusable: element.getAttribute("focusable"),
      };
    });
    expect(geography, `${path} renders a geography`).not.toBeNull();
    expect(geography!.tabIndex, `${path} geography tabIndex`).toBe("-1");
    expect(geography!.ariaHidden, `${path} geography aria-hidden`).toBe("true");
    expect(geography!.focusable, `${path} geography focusable`).toBe("false");

    // Walk the whole tab order. Every stop must show at least the site's 3px
    // ring, and the geography must never be one of them.
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    const stops: Array<{ cls: string; tag: string; width: number }> = [];
    let firstKey = "";
    for (let step = 0; step < 120; step += 1) {
      await page.keyboard.press("Tab");
      const stop = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        if (!element || element === document.body) return null;
        const style = getComputedStyle(element);
        return {
          tag: element.tagName,
          cls: element.getAttribute("class") ?? "",
          key: `${element.tagName}:${element.getAttribute("href") ?? ""}:${(
            element.textContent ?? ""
          ).slice(0, 24)}`,
          width:
            style.outlineStyle === "none"
              ? 0
              : parseFloat(style.outlineWidth || "0"),
        };
      });
      if (!stop) break;
      if (step === 0) firstKey = stop.key;
      else if (stop.key === firstKey) break; // full cycle, back at the start
      stops.push(stop);
    }

    expect(stops.length, `${path} has a real tab order`).toBeGreaterThan(10);
    expect(
      stops.filter((stop) => stop.cls.includes("rsm-geography")),
      `${path} geography is not a tab stop`,
    ).toEqual([]);
    expect(
      stops
        .filter((stop) => stop.width < 3)
        .map((stop) => `${stop.tag}.${stop.cls}`),
      `${path} every focus stop shows a >= 3px ring`,
    ).toEqual([]);
  }

  // The pins are the interactive part of the map and must still work from the
  // keyboard: focus one and press Enter.
  await page.goto("/service-areas/greenville-sc/");
  await page.waitForSelector(".rsm-geography", { timeout: 20000 });
  const pinCount = await page.locator('svg a[href^="/service-areas/"]').count();
  expect(pinCount, "city pins are links").toBeGreaterThan(0);
  const target = page.locator('svg a[href^="/service-areas/"]').first();
  await target.focus();
  const targetHref = await target.getAttribute("href");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`${targetHref}$`));
});

test("the fixed contact bar never covers the last footer control", async ({
  page,
}) => {
  // R-152: the bar is fixed, so the document must end above it. At 320px wide
  // with root text at 200% the bar grows to ~237px and covered the footer's
  // theme button by 57px. The footer now reserves the bar's measured height.
  const pages = [
    "/process/",
    "/project-fit/",
    "/faq/",
    "/about/",
    "/resources/",
    "/resources/policy-starter-kit/",
    "/resources/policy-starter-kit/ai-acceptable-use-policy/",
  ];

  for (const path of pages) {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(path);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await page.waitForTimeout(150);
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
      document.documentElement.scrollTop =
        document.documentElement.scrollHeight;
    });
    await page.waitForTimeout(150);

    const geometry = await page.evaluate(() => {
      const bar = document.querySelector<HTMLElement>(".mobile-contact-bar");
      const barBox = bar?.getBoundingClientRect() ?? null;
      const barHidden = !bar || barBox === null || barBox.height === 0;
      const last = [
        ...document.querySelectorAll<HTMLElement>("footer a, footer button"),
      ]
        .filter(
          (element) =>
            element.getBoundingClientRect().height > 0 &&
            !(bar && bar.contains(element)),
        )
        .sort(
          (a, b) =>
            b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom,
        )[0];
      return {
        barHidden,
        barTop: barBox ? barBox.top : 0,
        barHeight: barBox ? barBox.height : 0,
        lastBottom: last ? last.getBoundingClientRect().bottom : 0,
        lastText: last ? (last.textContent ?? "").trim().slice(0, 24) : "",
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        scale: window.visualViewport?.scale ?? 1,
      };
    });

    // The bar is allowed to be suppressed; what it may never do is cover the
    // last interactive element while it is on screen.
    if (!geometry.barHidden) {
      expect(
        geometry.lastBottom,
        `${path} 320/200%: last control "${geometry.lastText}" bottom ${geometry.lastBottom} <= bar top ${geometry.barTop}`,
      ).toBeLessThanOrEqual(geometry.barTop);
    }
    expect(
      geometry.scrollWidth,
      `${path} no horizontal overflow`,
    ).toBeLessThanOrEqual(geometry.clientWidth);
    expect(geometry.scale, `${path} not pinch-zoomed`).toBe(1);

    // The theme control must be fully visible and clickable above the bar.
    const themeButton = page
      .locator("footer button", { hasText: "Light" })
      .first();
    await expect(themeButton).toBeVisible();
    const buttonBox = await themeButton.boundingBox();
    expect(buttonBox, `${path} theme control has a box`).not.toBeNull();
    if (!geometry.barHidden) {
      expect(buttonBox!.y + buttonBox!.height).toBeLessThanOrEqual(
        geometry.barTop,
      );
    }
    // Click through both stored themes: a control hidden under the bar would
    // receive neither click.
    for (const mode of ["dark", "light"]) {
      const control = page.locator("footer button", { hasText: mode }).first();
      await control.click();
      await expect
        .poll(() =>
          page.evaluate(() => document.documentElement.dataset.theme ?? ""),
        )
        .toBe(mode);
    }
  }

  // The 390x844 case stays clean.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/process/");
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    document.documentElement.scrollTop = document.documentElement.scrollHeight;
  });
  await page.waitForTimeout(150);
  const at390 = await page.evaluate(() => {
    const bar = document
      .querySelector<HTMLElement>(".mobile-contact-bar")
      ?.getBoundingClientRect();
    const last = [
      ...document.querySelectorAll<HTMLElement>("footer a, footer button"),
    ]
      .filter((element) => element.getBoundingClientRect().height > 0)
      .sort(
        (a, b) =>
          b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom,
      )[0];
    return {
      barTop: bar?.top ?? 0,
      lastBottom: last?.getBoundingClientRect().bottom ?? 0,
    };
  });
  expect(
    at390.lastBottom,
    "390x844 stays clear of the bar",
  ).toBeLessThanOrEqual(at390.barTop);
});

test("/resources/ promises only the artifacts the kit ships", async ({
  page,
}) => {
  // R-159: the index claimed "each with a PDF and an editable copy" while the
  // kit ships PDFs only — neither kit article carries an editable source or a
  // link to one. Keep the promise to what a visitor can actually download.
  await page.goto("/resources/");
  const body = await page.locator("main").innerText();
  expect(body, "no editable-copy promise").not.toMatch(/editable copy/i);
  expect(body, "no editable-copy wording variant").not.toMatch(
    /editable (?:version|file|source|document)/i,
  );
  expect(body).toMatch(/\d+ policy documents, each with a PDF\b/);

  // The artifact the sentence promises really is there for every kit article.
  const kit = await page
    .locator('a[href^="/resources/policy-starter-kit"]')
    .count();
  expect(kit, "the kit is linked from the index").toBeGreaterThan(0);
});

test("/about/ carries no uncorroborated credential count and agrees with llms", async ({
  page,
  request,
}) => {
  // R-162: "100+ certifications" had no issuer named anywhere on the site, so
  // the page now states the research credential it can support. "20+ years"
  // and "more than 100 medical offices" are legitimate and must survive.
  await page.goto("/about/");
  const body = await page.locator("main").innerText();
  expect(body, "20+ years stays").toMatch(
    /20\+ years of professional IT experience/i,
  );
  expect(body, "no bare certification count").not.toMatch(
    /\b\d+\+?\s+certifications?\b/i,
  );
  expect(body, "the research credential is named").toMatch(/Microsoft MSRC/);
  expect(body, "the medical-office record stays").toMatch(
    /100 medical offices/i,
  );

  // The generated llms twin must say the same thing, with no count.
  const llms = await request.get("/llms/about.md");
  expect(llms.status()).toBe(200);
  const llmsText = await llms.text();
  expect(llmsText, "llms has no certification count").not.toMatch(
    /\b\d+\+?\s+(?:professional )?certifications?\b/i,
  );
  expect(llmsText).toMatch(
    /Active security research through Microsoft MSRC and HackerOne/,
  );

  // /company-facts/ is the plain summary /about/ links to; it must agree.
  await page.goto("/company-facts/");
  const facts = await page.locator("main").innerText();
  expect(facts).toMatch(/20\+ years of professional IT experience/);
  expect(facts).toMatch(/Microsoft MSRC and HackerOne/);
  expect(facts).not.toMatch(/\b\d+\+?\s+certifications?\b/i);
});

test("the mobile contact bar ring clears 3:1 against every surface it can touch", async ({
  page,
}) => {
  // R-161: the ring resolved to --accent at 3px / 4px offset. The control is a
  // pixel shorter than the bar, so the ring landed on the dark footer strip —
  // 2.17:1. Review then found the inset variant (-3px) still touched the bar
  // border and the neighbouring control. It is now fully inside the control
  // with a full ring-width gap, so the pixel outside the ring on every edge is
  // the control's own fill; this asserts that geometry and then checks the ring
  // against every surface it could be adjacent to, not just the fill.
  const luminance = (rgb: number[]) => {
    const [r, g, b] = rgb.map((channel) => {
      const value = channel / 255;
      return value <= 0.03928
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: number[], b: number[]) => {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
  };
  const parse = (value: string) =>
    value
      .replace(/[^0-9.,]/g, "")
      .split(",")
      .slice(0, 3)
      .map(Number);

  const cases: Array<[number, number, number, string]> = [
    [390, 844, 100, "light"],
    [320, 568, 200, "light"],
    [390, 844, 100, "dark"],
  ];

  for (const [width, height, zoom, theme] of cases) {
    await page.setViewportSize({ width, height });
    await page.goto("/process/");
    await page.evaluate(
      ({ zoomValue, themeName }) => {
        document.documentElement.style.fontSize = `${zoomValue}%`;
        document.documentElement.dataset.theme = themeName;
      },
      { zoomValue: zoom, themeName: theme },
    );
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      document.documentElement.scrollTop =
        document.documentElement.scrollHeight;
    });
    await page.waitForTimeout(250);

    for (const control of ["first-child", "last-child"]) {
      const selector = `.mobile-contact-bar a:${control}`;
      await page.locator(selector).focus();
      const label = `${selector} at ${width}x${height}/${zoom}%/${theme}`;

      const measured = await page.evaluate((target) => {
        const element = document.querySelector<HTMLElement>(target);
        if (!element) return null;
        const style = getComputedStyle(element);
        const bar = element.closest<HTMLElement>(".mobile-contact-bar");
        const barStyle = bar ? getComputedStyle(bar) : null;
        let node: HTMLElement | null = element;
        let fill = "rgba(0, 0, 0, 0)";
        while (node && fill === "rgba(0, 0, 0, 0)") {
          fill = getComputedStyle(node).backgroundColor;
          node = node.parentElement;
        }
        const box = element.getBoundingClientRect();
        return {
          focused: document.activeElement === element,
          outlineStyle: style.outlineStyle,
          outlineWidth: parseFloat(style.outlineWidth || "0"),
          outlineOffset: parseFloat(style.outlineOffset || "0"),
          ring: style.outlineColor,
          fill,
          barSurface: barStyle ? barStyle.backgroundColor : "rgba(0, 0, 0, 0)",
          barBorder: barStyle ? barStyle.borderTopColor : "rgba(0, 0, 0, 0)",
          box: { width: box.width, height: box.height },
        };
      }, selector);

      expect(measured, `${label} exists`).not.toBeNull();
      expect(measured!.focused, `${label} keeps focus`).toBe(true);
      expect(measured!.outlineStyle, `${label} has a ring`).toBe("solid");
      expect(
        measured!.outlineWidth,
        `${label} ring width`,
      ).toBeGreaterThanOrEqual(3);

      // Geometry: the ring sits at |offset| inside the control and is |width|
      // thick, so a gap of at least its own width must separate it from the
      // control's edge — otherwise the outside pixel is the bar, not the fill.
      const gap = Math.abs(measured!.outlineOffset);
      expect(gap, `${label} ring offset is inset`).toBeGreaterThan(0);
      expect(
        gap,
        `${label} keeps a ${measured!.outlineWidth}px gap of fill outside the ring`,
      ).toBeGreaterThanOrEqual(measured!.outlineWidth);
      expect(
        measured!.box.width,
        `${label} is wide enough for the ring`,
      ).toBeGreaterThan(gap * 2 + measured!.outlineWidth);

      // The gap above is the whole argument for the surface set: the ring is at
      // least its own width inside the control, so the pixels it borders on all
      // four edges are the control's fill. The bar surface and bar border are
      // read too, purely so a failure message names them.
      const ring = parse(measured!.ring);
      const contrast = ratio(ring, parse(measured!.fill));
      expect(
        contrast,
        `${label} ring rgb(${ring.join(",")}) vs fill ${measured!.fill} = ${contrast.toFixed(2)}:1 ` +
          `(bar surface ${measured!.barSurface}, border ${measured!.barBorder}, gap ${gap}px, ring ${measured!.outlineWidth}px)`,
      ).toBeGreaterThanOrEqual(3);
    }
  }
});

test("HTML responses declare their charset on GET and HEAD", async ({
  request,
}) => {
  // R-140: the asset layer served every page as bare `text/html`. Rendering was
  // correct because each head carries <meta charSet>, but a machine reading the
  // header had no encoding. The Worker now appends it for every HTML response,
  // so this guards the header rather than a hand-listed set of pages.
  const routes = [
    "/",
    "/products/",
    "/services/",
    "/contact/",
    "/products/exploit-detections/",
    "/products/exposure-intelligence/",
  ];
  for (const path of routes) {
    const get = await request.get(path);
    expect(get.status(), `${path} GET status`).toBe(200);
    expect(get.headers()["content-type"], `${path} GET content-type`).toBe(
      "text/html; charset=utf-8",
    );

    const head = await request.head(path);
    expect(head.status(), `${path} HEAD status`).toBe(200);
    expect(head.headers()["content-type"], `${path} HEAD content-type`).toBe(
      "text/html; charset=utf-8",
    );
  }

  // The text surfaces keep the parameter they already had.
  const llms = await request.get("/llms.txt");
  expect(llms.headers()["content-type"]).toBe("text/plain; charset=utf-8");

  // And the R-135 range branch is untouched by the charset work.
  const ranged = await request.get(
    "/media/products/exploit-detections/walkthrough.mp4",
    { headers: { Range: "bytes=0-1023" } },
  );
  expect(ranged.status()).toBe(206);
  expect(ranged.headers()["content-range"]).toBe("bytes 0-1023/1600226");
  expect(ranged.headers()["content-type"]).toBe("video/mp4");
});

test("first-party video assets answer byte ranges so players can seek", async ({
  request,
}) => {
  // R-135: the asset layer returns the whole object for a Range request, so a
  // proxied MP4 answered 200 with the full body and no Accept-Ranges. Seeking
  // re-downloaded the file and Safari/iOS would not start at all. The Worker
  // resolves the range itself; this guards both halves.
  const videos: Array<[string, number]> = [
    ["/media/products/exploit-detections/walkthrough.mp4", 1600226],
    ["/media/products/aegis-api-mcp/walkthrough.mp4", 1568147],
    ["/media/products/exposure-intelligence/explainer.mp4", 1002971],
    ["/aegis/waf-request-path-walkthrough.mp4", 548664],
    ["/aegis/ssh-mcp-walkthrough.mp4", 510278],
    ["/media/products/aegis-ai-dlp/walkthrough.mp4", 299479],
    ["/media/products/aegis-dns/walkthrough.mp4", 298198],
    ["/media/products/dns-blocking/walkthrough.mp4", 236338],
  ];

  for (const [path, size] of videos) {
    const bounded = await request.get(path, {
      headers: { Range: "bytes=0-1023" },
    });
    expect(bounded.status(), `${path} bounded status`).toBe(206);
    expect(bounded.headers()["content-range"], `${path} content-range`).toBe(
      `bytes 0-1023/${size}`,
    );
    expect(bounded.headers()["accept-ranges"], `${path} accept-ranges`).toBe(
      "bytes",
    );
    expect((await bounded.body()).byteLength, `${path} bounded bytes`).toBe(
      1024,
    );

    const whole = await request.get(path);
    expect(whole.status(), `${path} unbounded status`).toBe(200);
    expect(whole.headers()["content-type"], `${path} type`).toContain(
      "video/mp4",
    );
    expect(whole.headers()["content-length"], `${path} full length`).toBe(
      String(size),
    );
    expect(whole.headers()["accept-ranges"], `${path} advertises ranges`).toBe(
      "bytes",
    );

    const past = await request.get(path, {
      headers: { Range: `bytes=${size + 1000}-` },
    });
    expect(past.status(), `${path} past EOF status`).toBe(416);
    expect(past.headers()["content-range"], `${path} past EOF range`).toBe(
      `bytes */${size}`,
    );

    // A HEAD has no body to measure, so it must still report the same range
    // instead of "bytes */0".
    const head = await request.head(path, {
      headers: { Range: "bytes=0-1023" },
    });
    expect(head.status(), `${path} HEAD range status`).toBe(206);
    expect(head.headers()["content-range"], `${path} HEAD range`).toBe(
      `bytes 0-1023/${size}`,
    );

    // A range we do not implement must degrade to the whole object, not to a
    // 500: the body is read once, so an unparsed range has to reply from the
    // buffer it already holds.
    for (const header of ["bytes=0-1023,2048-3071", "items=0-1023"]) {
      const fallback = await request.get(path, { headers: { Range: header } });
      expect(fallback.status(), `${path} ${header} status`).toBe(200);
      expect(
        fallback.headers()["content-length"],
        `${path} ${header} keeps the full length`,
      ).toBe(String(size));
      expect(
        (await fallback.body()).byteLength,
        `${path} ${header} full body`,
      ).toBe(size);
    }
  }
});

test("AI security service is discoverable from core routes and exposes guardrail scope", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  const response = await page.goto("/services/ai-security/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "AI Security & Agent Guardrails in Upstate South Carolina",
  );
  await expect(page.locator("main")).toContainText(
    "AI Governance & Guardrails",
  );
  const serviceSchema = JSON.parse(
    (await page.locator("script#service-schema-ai-security").textContent()) ??
      "{}",
  );
  expect(serviceSchema["@type"]).toBe("Service");
  expect(serviceSchema["@id"]).toBe(
    "https://www.nextgridit.com/services/ai-security/#service",
  );
  expect(serviceSchema.provider["@id"]).toBe(
    "https://www.nextgridit.com/#professionalservice",
  );
  // R-500: the provider is a bare @id reference; the one complete
  // ProfessionalService node comes from the layout graph. Both contracts are
  // asserted together in service-schema-identity.spec.ts across all 18 pages.
  expect(Object.keys(serviceSchema.provider)).toEqual(["@id"]);
  expect(serviceSchema.areaServed).toHaveLength(5);
  expect(
    serviceSchema.areaServed.map(
      (area: { "@type": string; name: string }) => area["@type"],
    ),
  ).toEqual(Array(5).fill("AdministrativeArea"));
  expect(
    serviceSchema.areaServed.map((area: { name: string }) => area.name),
  ).toEqual([
    "Greenville County",
    "Spartanburg County",
    "Anderson County",
    "Pickens County",
    "Oconee County",
  ]);
  for (const area of serviceSchema.areaServed) {
    expect(area.containedInPlace).toEqual({
      "@type": "State",
      name: "South Carolina",
    });
  }
  const main = page.locator("main");
  const faqSchema = JSON.parse(
    (await page.locator("script#faq-schema-ai-security").textContent()) ?? "{}",
  );
  const visibleFaqs = await main.locator(".faq-list details").count();
  expect(faqSchema.mainEntity).toHaveLength(visibleFaqs);
  const visibleQuestions = await main
    .locator(".faq-list summary")
    .allTextContents();
  expect(
    faqSchema.mainEntity.map((item: { name: string }) => item.name),
  ).toEqual(visibleQuestions);
  for (const deliverable of [
    "Data-flow and model-routing map",
    "Agent permissions and tool inventory",
    "Scoped control validation",
    "Policy handoff",
  ]) {
    await expect(main).toContainText(deliverable);
  }
  await expect(
    main.locator('a[href="/case-studies/aegis-dns-policy-enforcement/"]'),
  ).toHaveCount(1);
  for (const product of [
    "/products/aegis-waf/",
    "/products/aegis-ssh-mcp/",
    "/products/aegis-api-mcp/",
  ]) {
    await expect(main.locator(`a[href="${product}"]`).first()).toBeVisible();
  }
  const booking = main.getByRole("link", { name: "Book a consultation" });
  expect(await booking.count()).toBeGreaterThan(0);
  for (const link of await booking.all()) {
    await expect(link).toHaveAttribute("href", siteConfig.bookingUrl);
  }

  for (const path of [
    "/",
    "/services/",
    "/services/private-ai/",
    "/services/cybersecurity-services/",
    "/labs/",
  ]) {
    await page.goto(path);
    // R-592: the hub card now deep-links to the scope section, so the
    // discoverability pin accepts the fragment rather than the bare path.
    expect(
      await page.locator('main a[href^="/services/ai-security/"]').count(),
      `${path} links AI security`,
    ).toBeGreaterThan(0);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/services/ai-security/");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    "ai-security overflow at 390",
  ).toBe(true);

  // 200% text at 320px must wrap the FAQ question without horizontal scroll,
  // while keeping the disclosure readable and keyboard focusable.
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/services/ai-security/");
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    "ai-security overflow at 320 with 200% text",
  ).toBe(true);
  const firstQuestion = page.locator(".faq-list summary").first();
  await expect(firstQuestion).toContainText(
    "What is AI security, and how is it different from AI implementation?",
  );
  await firstQuestion.focus();
  await expect(firstQuestion).toBeFocused();
});

test("technology and industry pages always link the Seneca base city", async ({
  page,
}) => {
  const families = [
    {
      hub: "/technologies/",
      prefix: "/technologies/",
      heading: "Local project support",
    },
    { hub: "/industries/", prefix: "/industries/", heading: "Service areas" },
  ];

  for (const family of families) {
    await page.goto(family.hub);
    const pages = await page.locator(`a[href^="${family.prefix}"]`).evaluateAll(
      (anchors, hub) => [
        ...new Set(
          anchors.flatMap((anchor) => {
            const href = anchor.getAttribute("href");
            return href && href !== hub && href.startsWith(hub) ? [href] : [];
          }),
        ),
      ],
      family.hub,
    );
    expect(pages.length).toBeGreaterThan(0);

    for (const path of pages) {
      await page.goto(path);
      const section = page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name: family.heading }) })
        .first();
      await expect(section).toBeVisible();
      await expect(
        section.locator('a[href="/service-areas/seneca-sc/"]'),
      ).toHaveCount(1);
      expect(
        await section.locator('a[href^="/service-areas/"]').count(),
        `${path}: expected at least four city links`,
      ).toBeGreaterThanOrEqual(4);
    }
  }
});

test("DNS Blocking and Aegis DNS agree that the source is public", async ({
  page,
}) => {
  await page.goto("/products/dns-blocking/");
  await expect(page.locator("body")).not.toContainText(/source in review/i);
  await expect(page.locator("body")).toContainText("source public");

  await page.goto("/products/aegis-dns/");
  await expect(page.locator("body")).toContainText("source public");
  await expect(page.locator("body")).not.toContainText(/source in review/i);
});

test("guides hub links the resources hub in the body", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/guides/");
  const visibleInBody = await page
    .locator('a[href="/resources/"]')
    .evaluateAll((anchors) =>
      anchors.some((anchor) => {
        const rect = anchor.getBoundingClientRect();
        return rect.width > 1 && !anchor.closest("header,footer");
      }),
    );
  expect(visibleInBody).toBe(true);
});

test("/process/ links the case-studies hub in the body", async ({ page }) => {
  // R-410: the about → process → case-studies credibility path had no in-body
  // control from /process/ (0 main a[href="/case-studies/"] at 1440 and 390 on
  // 7a7ce125); the footer was the only fallback.
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/process/?cb=r410-casestudy");
    await page.evaluate(() => document.fonts.ready);
    const link = page.locator('main a[href="/case-studies/"]').first();
    await expect(
      link,
      `case-studies link visible at ${viewport.width}`,
    ).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/case-studies\/$/);
    await expect(page.locator("main h1")).toHaveCount(1);
  }
});

test("/products/aegis-waf/ carries the mobile contact bar at 390x844", async ({
  page,
}) => {
  // R-206: the WAF page was the only product route that rendered no sticky
  // contact bar — a hard suppression in MobileStickyBar with no page element
  // occupying the band. A phone visitor arriving from the repo had no call or
  // booking path without hunting. The bar is the sitewide answer; this reads
  // it back at the viewport the survey used.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/products/aegis-waf/?cb=r206");
  await page.evaluate(() => document.fonts.ready);

  const bar = page.locator(".mobile-contact-bar");
  await expect(bar, "WAF page renders the contact bar").toHaveCount(1);
  await expect(bar).toBeVisible();
  await expect(
    bar.locator('a[href="tel:+1-864-780-0202"]'),
    "bar carries the one phone number",
  ).toHaveCount(1);
  await expect(
    bar.locator(
      'a[href="https://bookings.cloud.microsoft/book/ITProjectConsulation@nextgridit.com/"]',
    ),
    "bar carries the one booking URL",
  ).toHaveCount(1);

  const geometry = await bar.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return {
      display: getComputedStyle(element).display,
      height: box.height,
      bottom: box.bottom,
      innerHeight: window.innerHeight,
    };
  });
  expect(geometry.display).not.toBe("none");
  expect(geometry.height, "bar has a rendered height").toBeGreaterThan(0);
  expect(
    Math.abs(geometry.bottom - geometry.innerHeight),
    "bar bottom sits on the viewport edge",
  ).toBeLessThanOrEqual(1);
});

test("/services/ai-security/ links to the AI red team service", async ({
  page,
}) => {
  // R-208: the AI security page described assessment work but never linked the
  // adversarial-testing offer, so the new service was unreachable from the page
  // that argues for it. The shared service template renders relatedServices in
  // main; this reads the rendered link back at both widths.
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/services/ai-security/?cb=r208");
    await page.evaluate(() => document.fonts.ready);

    const links = page.locator(
      'main a[href^="/services/ai-red-team-testing/"]',
    );
    const count = await links.count();
    expect(
      count,
      `ai-security links AI red team testing at ${width}x${height}`,
    ).toBeGreaterThanOrEqual(1);

    const link = links.first();
    await expect(link).toBeVisible();
    await link.focus();
    const ring = await link.evaluate((element) => ({
      focusVisible: element.matches(":focus-visible"),
      outlineWidth: parseFloat(getComputedStyle(element).outlineWidth),
    }));
    expect(
      ring.focusVisible,
      `link reports :focus-visible at ${width}x${height}`,
    ).toBe(true);
    expect(
      ring.outlineWidth,
      `link focus ring >= 3px at ${width}x${height}`,
    ).toBeGreaterThanOrEqual(3);

    await Promise.all([
      page.waitForURL(/\/services\/ai-red-team-testing\//, { timeout: 10000 }),
      link.press("Enter"),
    ]);
    const landing = await page.request.get(page.url());
    expect(landing.status(), "Enter lands the AI red team page 200").toBe(200);
    expect(page.url()).toContain("/services/ai-red-team-testing/");
  }
});

test("the header links the services hub and clears the CTA at every desktop width", async ({
  page,
}) => {
  // R-195: /services/ was reachable from body copy and the footer only — the
  // header's two service links are named buyer paths, not the hub. The entry
  // now sits in catalogueNav; this reads the row back at the widths where the
  // pieces appear (CTA returns at 1424, the phone at 1600) rather than trusting
  // the source array.
  for (const [width, height] of [
    [1320, 800],
    [1424, 900],
    [1440, 900],
    [1600, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/services/?cb=r195-header");
    await page.evaluate(() => document.fonts.ready);

    const state = await page.evaluate(() => {
      const root = document.documentElement;
      const nav = document.querySelector(".desktop-nav");
      const cta = document.querySelector(".header-cta");
      const links = nav
        ? [...nav.querySelectorAll('a[href="/services/"]')].filter((a) => {
            const rect = a.getBoundingClientRect();
            const style = getComputedStyle(a);
            return (
              rect.width > 1 &&
              rect.height > 1 &&
              style.display !== "none" &&
              style.visibility !== "hidden"
            );
          })
        : [];
      const navBox =
        nav && getComputedStyle(nav).display !== "none"
          ? nav.getBoundingClientRect()
          : null;
      const ctaBox =
        cta && getComputedStyle(cta).display !== "none"
          ? cta.getBoundingClientRect()
          : null;
      return {
        scrollWidth: root.scrollWidth,
        innerWidth: window.innerWidth,
        links: links.length,
        navRight: navBox ? navBox.right : null,
        ctaLeft: ctaBox ? ctaBox.left : null,
        ctaShown: ctaBox !== null,
      };
    });

    expect(
      state.scrollWidth,
      `no horizontal overflow at ${width}px`,
    ).toBeLessThanOrEqual(state.innerWidth);
    expect(
      state.links,
      `one visible header services link at ${width}px`,
    ).toBe(1);
    if (state.ctaShown) {
      expect(
        state.navRight!,
        `nav clears the header CTA by 8px at ${width}px`,
      ).toBeLessThanOrEqual(state.ctaLeft! - 8);
    }
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/services/?cb=r195-enter");
  await page.evaluate(() => document.fonts.ready);
  // R-720: the hub link sits under the desktop "More" disclosure; open it from
  // the keyboard the way a keyboard visitor would.
  const more = page.locator(".desktop-nav .nav-more > summary");
  await more.focus();
  await more.press("Enter");
  await expect(page.locator(".desktop-nav .nav-more")).toHaveAttribute(
    "open",
    "",
  );
  const link = page.locator('.desktop-nav a[href="/services/"]').first();
  await expect(link).toBeVisible();
  await link.focus();
  const ring = await link.evaluate((element) => ({
    focusVisible: element.matches(":focus-visible"),
    outlineWidth: parseFloat(getComputedStyle(element).outlineWidth),
  }));
  expect(ring.focusVisible, "header services link is keyboard-visible").toBe(
    true,
  );
  expect(ring.outlineWidth, "header services link ring >= 3px").toBeGreaterThanOrEqual(
    3,
  );
  await Promise.all([
    page.waitForURL(/\/services\/$/, { timeout: 10000 }),
    link.press("Enter"),
  ]);
  const landing = await page.request.get(page.url());
  expect(landing.status(), "Enter lands the services hub 200").toBe(200);
  expect(
    await page.locator(".service-card").count(),
    "hub renders 18 service cards",
  ).toBe(18);
  const numberOfItems = await page.evaluate(() => {
    const blocks = [
      ...document.querySelectorAll('script[type="application/ld+json"]'),
    ];
    type Json = Record<string, unknown> | unknown[];
    const walk = (node: unknown): Record<string, unknown> | null => {
      if (Array.isArray(node)) {
        for (const child of node) {
          const found = walk(child);
          if (found) return found;
        }
        return null;
      }
      if (!node || typeof node !== "object") return null;
      const record = node as Record<string, unknown>;
      if (record["@type"] === "ItemList" && typeof record.numberOfItems === "number") {
        return record;
      }
      for (const value of Object.values(record)) {
        const found = walk(value as Json);
        if (found) return found;
      }
      return null;
    };
    for (const block of blocks) {
      let data: unknown;
      try {
        data = JSON.parse(block.textContent ?? "");
      } catch {
        continue;
      }
      const found = walk(data);
      if (found) return found.numberOfItems as number;
    }
    return null;
  });
  expect(numberOfItems, "hub ItemList numberOfItems").toBe(18);
});

test("the drawer links the services hub once and Escape restores focus", async ({
  page,
}) => {
  // Below 1320 the desktop nav is display:none; the secondaryNav entry is the
  // drawer's path to the hub, and the close behaviour must stay intact.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/services/?cb=r195-drawer");
  await page.evaluate(() => document.fonts.ready);

  const trigger = page.locator('button[aria-controls="mobile-navigation"]');
  await expect(trigger).toBeVisible();
  await trigger.click();
  const drawerLinks = page.locator(
    '#mobile-navigation a[href="/services/"]',
  );
  await expect(drawerLinks, "drawer has exactly one services link").toHaveCount(
    1,
  );
  await expect(drawerLinks).toHaveText(/^Services$/);
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});

test("dark-theme interactive boundaries clear 3:1 on every surface", async ({
  page,
}) => {
  // R-194 / R-226: the dark token --border was rgb(52,69,57) = 1.72:1 against
  // the page background, so card outlines, resource rules, glass panels and
  // the theme toggle were effectively invisible boundaries. The token is now
  // consolidated onto --border-strong (#6d816c). This reads the effective
  // boundary of every component that uses it back from the rendered page.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?cb=r194-dark");
  await page
    .locator("footer")
    .getByRole("button", { name: "Dark", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  const cases: Array<[string, string, number | null]> = [
    ["/", ".theme-toggle", null],
    ["/products/", ".product-card", 8],
    ["/services/", ".service-card", 18],
    ["/compliance/", ".glass-panel", 5],
    ["/resources/", ".resource-card", null],
    ["/guides/", ".resource-card", null],
  ];

  for (const [path, selector, expected] of cases) {
    await page.goto(`${path}?cb=r194-boundaries`);
    await page.evaluate(() => document.fonts.ready);
    // border-color transitions restart around hydration; measure the settled
    // token, not a frame of the theme change (R-226's census caught the same
    // mid-transition value and read it as the palette).
    await page.addStyleTag({
      content: "*,*::before,*::after{transition:none !important}",
    });
    await page.waitForTimeout(100);
    const measured = await page.evaluate((target) => {
      type Rgba = { r: number; g: number; b: number; a: number };
      const parse = (value: string): Rgba | null => {
        const match = value.match(/rgba?\(([^)]+)\)/);
        if (!match) return null;
        const parts = match[1].split(",").map((part) => Number(part));
        return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 };
      };
      const luminance = (color: Rgba) => {
        const channel = (value: number) => {
          const v = value / 255;
          return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        };
        return (
          0.2126 * channel(color.r) +
          0.7152 * channel(color.g) +
          0.0722 * channel(color.b)
        );
      };
      const ratio = (a: Rgba, b: Rgba) => {
        const la = luminance(a);
        const lb = luminance(b);
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
      };
      const composite = (over: Rgba, base: Rgba): Rgba => ({
        r: over.r * over.a + base.r * (1 - over.a),
        g: over.g * over.a + base.g * (1 - over.a),
        b: over.b * over.a + base.b * (1 - over.a),
        a: 1,
      });
      const backgroundOf = (element: Element): Rgba => {
        let node = element.parentElement;
        while (node) {
          const color = parse(getComputedStyle(node).backgroundColor);
          if (color && color.a >= 0.999) return color;
          node = node.parentElement;
        }
        return parse(getComputedStyle(document.body).backgroundColor) ?? {
          r: 17,
          g: 27,
          b: 22,
          a: 1,
        };
      };
      return [...document.querySelectorAll(target)].map((element) => {
        const style = getComputedStyle(element);
        // Pick the side that actually has a border: cards may only carry a
        // bottom rule (the services catalogue does), and borderTopColor is
        // always a colour string even when the top width is 0 — reading it
        // unconditionally would pass on currentColor rather than the token.
        const sides = [
          { width: "borderTopWidth", color: "borderTopColor" },
          { width: "borderRightWidth", color: "borderRightColor" },
          { width: "borderBottomWidth", color: "borderBottomColor" },
          { width: "borderLeftWidth", color: "borderLeftColor" },
        ];
        const painted = sides.find(
          (side) =>
            (parseFloat(style[side.width as keyof CSSStyleDeclaration] as string) ||
              0) > 0,
        );
        const boundary =
          (painted
            ? parse(style[painted.color as keyof CSSStyleDeclaration] as string)
            : parse(style.backgroundColor)) ?? null;
        const background = backgroundOf(element);
        if (!boundary) return { ratio: 0, detail: "no resolvable boundary" };
        const solid =
          boundary.a < 1 ? composite(boundary, background) : boundary;
        return {
          ratio: ratio(solid, background),
          detail: `${style.borderTopWidth} ${style.borderTopColor} on rgb(${background.r},${background.g},${background.b})`,
        };
      });
    }, selector);

    expect(measured.length, `${selector} exists on ${path}`).toBeGreaterThan(0);
    if (expected !== null) {
      expect(measured.length, `${selector} count on ${path}`).toBe(expected);
    }
    for (const entry of measured) {
      expect(
        entry.ratio,
        `${selector} on ${path} >= 3:1 (${entry.detail})`,
      ).toBeGreaterThanOrEqual(3);
    }
  }
});

test("landscape phones keep a contact affordance in the first viewport", async ({
  page,
}) => {
  // R-236: at 844x390 and 667x375 the sticky bar was display:none (grid only
  // up to 639px) and .header-cta is hidden below 89em, so `/` had no contact
  // path above the fold — 0 of 3 CTAs were fully visible. At least one of the
  // three affordances must be reachable without scrolling.
  for (const viewport of [
    { width: 844, height: 390 },
    { width: 667, height: 375 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/?cb=r236-landscape");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);

    const state = await page.evaluate(() => {
      const bar = document.querySelector(".mobile-contact-bar");
      const barStyle = bar ? getComputedStyle(bar) : null;
      const barRect = bar?.getBoundingClientRect();
      const headerCtas = [
        ...document.querySelectorAll<HTMLElement>(".header-cta"),
      ].filter((element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          rect.width > 1 &&
          rect.height > 1
        );
      });
      const inBodyContactLinks = [
        ...document.querySelectorAll<HTMLAnchorElement>(
          'main a[href^="/contact"]',
        ),
      ].filter((link) => {
        const rect = link.getBoundingClientRect();
        return (
          rect.width > 1 &&
          rect.height > 1 &&
          rect.top >= 0 &&
          rect.bottom <= window.innerHeight
        );
      });
      return {
        barVisible: Boolean(barStyle && barStyle.display !== "none"),
        barPinned:
          barRect !== undefined &&
          Math.abs(barRect.bottom - window.innerHeight) <= 1,
        headerCtaVisible: headerCtas.length > 0,
        inViewportContactLinks: inBodyContactLinks.length,
        label: `${viewport.width}x${viewport.height}`,
      };
    });

    const affordance =
      (state.barVisible && state.barPinned) ||
      state.headerCtaVisible ||
      state.inViewportContactLinks >= 1;
    expect(
      affordance,
      `${viewport.width}x${viewport.height}: bar=${state.barVisible}/${state.barPinned} headerCta=${state.headerCtaVisible} inViewportLinks=${state.inViewportContactLinks}`,
    ).toBe(true);
  }
});

test("short landscape viewports do not scroll horizontally", async ({ page }) => {
  // R-236 guard: the bar may not introduce a wide fixed element or reflow.
  for (const viewport of [
    { width: 844, height: 390 },
    { width: 812, height: 375 },
    { width: 667, height: 375 },
  ]) {
    await page.setViewportSize(viewport);
    for (const path of ["/", "/services/", "/contact/", "/case-studies/"]) {
      await page.goto(`${path}?cb=r236-width`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(
        overflow,
        `${path} at ${viewport.width}x${viewport.height} scrolls ${overflow}px`,
      ).toBeLessThanOrEqual(0);
    }
  }
});

test("contact tablist selected tab carries a >=3:1 non-text indicator", async ({
  page,
}) => {
  // R-265: selection was carried by text colour only — the selected surface
  // measured 1.1:1 (dark) / 1.17:1 (light) against the unselected tab and the
  // 1px border stayed identical, so the review criterion (3:1 non-text
  // selected-state indicator) failed in both themes. The selected tab now
  // paints an accent bar; this reads it back and requires 3:1 against both the
  // selected and the unselected tab surfaces, in dark and light, at both sizes.
  const measure = (label: string) =>
    page.evaluate((where) => {
      type Rgba = { r: number; g: number; b: number };
      const parse = (value: string): Rgba | null => {
        const match = value.match(/rgba?\(([^)]+)\)/);
        if (!match) return null;
        const parts = match[1].split(",").map((part) => Number(part));
        return { r: parts[0], g: parts[1], b: parts[2] };
      };
      const luminance = (color: Rgba) => {
        const channel = (value: number) => {
          const v = value / 255;
          return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        };
        return (
          0.2126 * channel(color.r) +
          0.7152 * channel(color.g) +
          0.0722 * channel(color.b)
        );
      };
      const ratio = (a: Rgba, b: Rgba) => {
        const la = luminance(a);
        const lb = luminance(b);
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
      };
      const selected = document.querySelector<HTMLElement>(
        '[role="tab"][aria-selected="true"]',
      );
      const unselected = [
        ...document.querySelectorAll<HTMLElement>(
          '[role="tab"][aria-selected="false"]',
        ),
      ];
      if (!selected || unselected.length === 0) {
        return { where, error: "tab pair not found" };
      }
      const selectedStyle = getComputedStyle(selected);
      const unselectedStyle = getComputedStyle(unselected[0]);
      // The indicator is the accent bar in box-shadow; fall back to the bottom
      // border if a future implementation paints a border instead.
      const indicator =
        parse(selectedStyle.boxShadow) ??
        parse(selectedStyle.borderBottomColor);
      const selectedBackground = parse(selectedStyle.backgroundColor);
      const unselectedBackground = parse(unselectedStyle.backgroundColor);
      if (!indicator || !selectedBackground || !unselectedBackground) {
        return { where, error: "unresolved colours" };
      }
      return {
        where,
        theme: document.documentElement.getAttribute("data-theme") ?? "light",
        boxShadow: selectedStyle.boxShadow,
        indicator,
        selectedBackground,
        unselectedBackground,
        vsSelected: ratio(indicator, selectedBackground),
        vsUnselected: ratio(indicator, unselectedBackground),
        // Selection must be *distinguishable*: the selected tab needs an
        // indicator the unselected tab does not have. In dark the shared 1px
        // border already measured 3.27:1 on its own, which is why contrast
        // alone would have passed the broken build.
        distinct:
          selectedStyle.boxShadow !== unselectedStyle.boxShadow ||
          selectedStyle.borderBottomColor !==
            unselectedStyle.borderBottomColor,
        ratioOk:
          ratio(indicator, selectedBackground) >= 3 &&
          ratio(indicator, unselectedBackground) >= 3,
        unselectedIndicator: unselectedStyle.boxShadow,
      };
    }, label);

  type TabIndicatorResult = {
    where?: string;
    error?: string;
    distinct?: boolean;
    ratioOk?: boolean;
    vsSelected?: number;
    vsUnselected?: number;
    indicator?: unknown;
  };
  const results: TabIndicatorResult[] = [];
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/contact/?cb=r265-tab-light");
    await page.evaluate(() => document.fonts.ready);
    results.push(await measure(`light ${viewport.width}`));
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/contact/?cb=r265-tab-dark");
  await page
    .locator("footer")
    .getByRole("button", { name: "Dark", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/contact/?cb=r265-tab-dark");
    results.push(await measure(`dark ${viewport.width}`));
  }

  for (const result of results) {
    expect(result.error, JSON.stringify(result)).toBeUndefined();
    expect(
      result.distinct,
      `${result.where}: selected tab needs an indicator the unselected tab does not have`,
    ).toBe(true);
    expect(
      result.ratioOk,
      `${result.where}: indicator ${JSON.stringify(result.indicator)} vs selected ${result.vsSelected?.toFixed(2)} / unselected ${result.vsUnselected?.toFixed(2)}`,
    ).toBe(true);
  }
});

test("aegis WAF hero breadcrumb clears 4.5:1 in both themes", async ({ page }) => {
  // R-277: section.aegis-hero is a hard-coded dark surface even in the light
  // theme, but the shared breadcrumb kept the light-theme muted colour and
  // measured 3.22:1 on rgb(14,27,33). The hero-scoped rule must clear 4.5:1
  // for both the "Products" link and the current-page span, keep the two
  // distinguishable, and leave light-surface breadcrumbs alone.
  type Reading = {
    where?: string;
    error?: string;
    linkRatio?: number;
    currentRatio?: number;
    linkColor?: string;
    currentColor?: string;
    heroBackground?: string;
    distinguishable?: boolean;
  };

  const read = (label: string): Promise<Reading> =>
    page.evaluate((where) => {
      type Rgba = { r: number; g: number; b: number };
      const parse = (value: string): Rgba | null => {
        const match = value.match(/rgba?\(([^)]+)\)/);
        if (!match) return null;
        const parts = match[1].split(",").map((part) => Number(part));
        return { r: parts[0], g: parts[1], b: parts[2] };
      };
      const luminance = (color: Rgba) => {
        const channel = (value: number) => {
          const v = value / 255;
          return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        };
        return (
          0.2126 * channel(color.r) +
          0.7152 * channel(color.g) +
          0.0722 * channel(color.b)
        );
      };
      const ratio = (a: Rgba, b: Rgba) => {
        const la = luminance(a);
        const lb = luminance(b);
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
      };
      const hero = document.querySelector(".aegis-hero");
      const link = document.querySelector<HTMLAnchorElement>(
        'nav.breadcrumbs a[href="/products/"]',
      );
      const current = document.querySelector<HTMLElement>(
        'nav.breadcrumbs span[aria-current="page"]',
      );
      if (!hero || !link || !current) return { where, error: "nodes missing" };
      const heroBackground = getComputedStyle(hero).backgroundColor;
      const background = parse(heroBackground);
      const linkColor = getComputedStyle(link).color;
      const currentColor = getComputedStyle(current).color;
      const linkRgba = parse(linkColor);
      const currentRgba = parse(currentColor);
      if (!background || !linkRgba || !currentRgba) {
        return { where, error: "colours unresolved" };
      }
      return {
        where,
        heroBackground,
        linkColor,
        currentColor,
        linkRatio: ratio(linkRgba, background),
        currentRatio: ratio(currentRgba, background),
        distinguishable: linkColor !== currentColor,
      };
    }, label);

  const readings: Reading[] = [];
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/products/aegis-waf/?cb=r277-light");
    await page.evaluate(() => document.fonts.ready);
    readings.push(await read(`light ${viewport.width}`));
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-waf/?cb=r277-dark");
  await page
    .locator("footer")
    .getByRole("button", { name: "Dark", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/products/aegis-waf/?cb=r277-dark");
    readings.push(await read(`dark ${viewport.width}`));
  }

  for (const reading of readings) {
    expect(reading.error, JSON.stringify(reading)).toBeUndefined();
    expect(
      reading.linkRatio,
      `${reading.where}: link ${reading.linkColor} on ${reading.heroBackground} = ${reading.linkRatio?.toFixed(2)}`,
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      reading.currentRatio,
      `${reading.where}: current ${reading.currentColor} on ${reading.heroBackground} = ${reading.currentRatio?.toFixed(2)}`,
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      reading.distinguishable,
      `${reading.where}: link and current page share one colour`,
    ).toBe(true);
  }

  // Scope: a light-surface breadcrumb keeps the shared muted colour. Switch
  // back to light first — the dark click above persists in localStorage.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products/aegis-waf/?cb=r277-scope-reset");
  await page
    .locator("footer")
    .getByRole("button", { name: "Light", exact: true })
    .click();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  await page.goto("/services/security-audits-pentesting/?cb=r277-scope");
  await page.evaluate(() => document.fonts.ready);
  const scoped = await page.evaluate(() => {
    const link = document.querySelector<HTMLAnchorElement>(
      'nav.breadcrumbs a[href="/services/"]',
    );
    if (!link) return null;
    return getComputedStyle(link).color;
  });
  expect(scoped, "light-surface breadcrumb link present").not.toBeNull();
  // Unchanged shared token (pre-fix value on every light-surface breadcrumb),
  // and emphatically not either of the hero-scoped colours.
  expect(scoped).toBe("rgb(95, 109, 99)");
  expect(["rgb(237, 245, 244)", "rgb(184, 202, 208)"]).not.toContain(scoped);
});

test("contact agent disclosure exposes the state it shows", async ({
  page,
  browser,
}) => {
  // R-282: <details id="agent" open> is server-rendered for the no-JS fallback,
  // but the collapsed state was CSS-only (`display:none` body) while the real
  // `open` property stayed true — AT announced "expanded" over nothing
  // (WCAG 2.1 SC 4.1.2). The DOM property, the visible body and the AX
  // DisclosureTriangle state must always agree.
  const axExpanded = async (): Promise<boolean | null> => {
    const client = await page.context().newCDPSession(page);
    const { nodes } = await client.send("Accessibility.getFullAXTree");
    await client.detach();
    const node = nodes.find(
      (entry: { role?: { value?: string }; name?: { value?: string } }) =>
        entry.role?.value === "DisclosureTriangle" &&
        (entry.name?.value ?? "").includes("Using an AI assistant"),
    );
    if (!node) return null;
    const properties = (node as unknown as { properties?: Array<{ name: string; value: { value: unknown } }> }).properties;
    const expanded = properties?.find((p) => p.name === "expanded");
    return expanded ? Boolean(expanded.value.value) : false;
  };

  const state = () =>
    page.evaluate(() => {
      const details = document.getElementById("agent") as HTMLDetailsElement | null;
      const body = details?.querySelector<HTMLElement>(".contact-agent-body");
      const rect = body?.getBoundingClientRect();
      return {
        open: details?.open ?? null,
        bodyDisplay: body ? getComputedStyle(body).display : null,
        bodyVisible: Boolean(rect && rect.height > 1),
      };
    });

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/contact/?cb=r282-default");
    await page.waitForTimeout(400);
    const closed = await state();
    expect(closed, `${viewport.width} default DOM`).toEqual({
      open: false,
      bodyDisplay: "none",
      bodyVisible: false,
    });
    expect(
      await axExpanded(),
      `${viewport.width} default AX expanded`,
    ).toBe(false);

    const summary = page.locator("#agent > summary");
    await summary.focus();
    await summary.press("Enter");
    await page.waitForTimeout(250);
    const opened = await state();
    expect(opened, `${viewport.width} after Enter DOM`).toEqual({
      open: true,
      bodyDisplay: "grid",
      bodyVisible: true,
    });
    expect(await axExpanded(), `${viewport.width} after Enter AX`).toBe(true);

    await summary.press("Enter");
    await page.waitForTimeout(250);
    const reclosed = await state();
    expect(reclosed.open, `${viewport.width} after second Enter`).toBe(false);
    expect(await axExpanded(), `${viewport.width} after second Enter AX`).toBe(
      false,
    );
  }

  // Space must drive the same real state, not just the CSS flag.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/contact/?cb=r282-space");
  await page.waitForTimeout(400);
  const summary = page.locator("#agent > summary");
  await summary.focus();
  await summary.press("Space");
  await page.waitForTimeout(250);
  const spaced = await state();
  expect(spaced.open).toBe(true);
  expect(spaced.bodyDisplay).toBe("grid");
  expect(await axExpanded()).toBe(true);

  // A direct #agent load opens the disclosure for real (R-98 layout kept).
  await page.goto("/contact/?cb=r282-hash#agent");
  await page.waitForTimeout(600);
  const hashed = await state();
  expect(hashed.open).toBe(true);
  expect(hashed.bodyDisplay).toBe("grid");

  // No JS: the server-rendered open disclosure still shows the guidance.
  const origin = new URL(page.url()).origin;
  const noJs = await browser.newContext({ javaScriptEnabled: false });
  const noJsPage = await noJs.newPage();
  await noJsPage.goto(`${origin}/contact/?cb=r282-nojs`);
  const guidance = await noJsPage.evaluate(() => {
    const details = document.getElementById("agent") as HTMLDetailsElement | null;
    const body = details?.querySelector<HTMLElement>(".contact-agent-body");
    const rect = body?.getBoundingClientRect();
    return {
      open: details?.open ?? null,
      bodyVisible: Boolean(rect && rect.height > 1),
      text: body?.textContent ?? "",
    };
  });
  expect(guidance.open).toBe(true);
  expect(guidance.bodyVisible).toBe(true);
  expect(guidance.text).toContain("Agents acting for a person");
  await noJs.close();
});

test("industries is in both primary navs and the header row still fits", async ({
  page,
  request,
}) => {
  // R-290: /industries/ was the only top-level route in neither primary nav
  // (footer-only from the homepage). It is now the twelfth desktop label and
  // the seventh drawer link; the row must still fit without overlap at every
  // desktop width that renders it.
  const target = await request.get("/industries/", { maxRedirects: 0 });
  expect(target.status(), "/industries/ serves 200 in one hop").toBe(200);

  for (const viewport of [
    { width: 1320, height: 900 },
    { width: 1366, height: 900 },
    { width: 1438, height: 900 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/?cb=r290-nav");
    await page.evaluate(() => document.fonts.ready);

    const state = await page.evaluate(() => {
      const nav = document.querySelector(".desktop-nav");
      const link = document.querySelector<HTMLAnchorElement>(
        '.desktop-nav a[href="/industries/"]',
      );
      const cta = document.querySelector<HTMLElement>(".header-cta");
      const links = nav ? [...nav.querySelectorAll("a")] : [];
      const last = links[links.length - 1];
      const linkRect = link?.getBoundingClientRect();
      const ctaStyle = cta ? getComputedStyle(cta) : null;
      const ctaRect = cta?.getBoundingClientRect();
      return {
        hasIndustries: Boolean(
          linkRect && linkRect.width > 0 && getComputedStyle(link!).display !== "none",
        ),
        linkCount: links.length,
        lastRight: last ? Math.round(last.getBoundingClientRect().right) : null,
        ctaVisible: Boolean(
          ctaStyle && ctaStyle.display !== "none" && ctaRect && ctaRect.width > 0,
        ),
        ctaLeft: ctaRect ? Math.round(ctaRect.left) : null,
        ctaRight: ctaRect ? Math.round(ctaRect.right) : null,
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
      };
    });

    expect(state.hasIndustries, `industries in desktop nav at ${viewport.width}`).toBe(true);
    expect(state.linkCount, `all fourteen desktop labels at ${viewport.width}`).toBe(14);
    expect(
      state.scrollWidth,
      `no horizontal overflow at ${viewport.width}`,
    ).toBeLessThanOrEqual(state.innerWidth);
    if (state.ctaVisible) {
      expect(state.ctaRight!, `CTA inside the viewport at ${viewport.width}`).toBeLessThanOrEqual(state.innerWidth);
      expect(
        state.lastRight!,
        `nav labels clear the CTA at ${viewport.width}`,
      ).toBeLessThanOrEqual(state.ctaLeft! - 8);
    }
  }

  // Drawer at 390: the same component, so the label must be there too.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?cb=r290-drawer");
  const trigger = page.locator(".menu-trigger");
  await trigger.focus();
  await trigger.press("Enter");
  const drawer = page.locator('#mobile-navigation a[href="/industries/"]');
  await expect(drawer, "industries in the drawer").toBeVisible();
  await expect(drawer).toHaveText(/^Industries$/);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, "no horizontal overflow at 390").toBeLessThanOrEqual(0);
});

test("decorative icons are hidden from the accessibility tree", async ({
  page,
}) => {
  // R-300: every decorative Tabler icon inside a link or button that already
  // carries text was exposed as an unnamed `image` node (7-10 per page). The
  // icons now carry aria-hidden="true"; the AX tree must have no non-ignored
  // unnamed image nodes on these six pages at either width.
  const pages = [
    "/",
    "/services/",
    "/products/",
    "/contact/",
    "/resources/",
    "/guides/hipaa-security-assessment-checklist/",
  ];

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    for (const path of pages) {
      await page.goto(`${path}?cb=r300-ax`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(200);
      const client = await page.context().newCDPSession(page);
      const { nodes } = await client.send("Accessibility.getFullAXTree");
      await client.detach();
      const unnamed = nodes.filter(
        (node: { role?: { value?: string }; ignored?: boolean; name?: { value?: string } }) =>
          node.role?.value === "image" &&
          !node.ignored &&
          !(node.name?.value ?? "").trim(),
      );
      expect(
        unnamed.length,
        `${path} at ${viewport.width}: unnamed AX image nodes`,
      ).toBe(0);
    }
  }
});

test("guide and kit landmarks have distinct accessible names", async ({
  page,
}) => {
  // R-300: the compact and full ReadingContents both rendered
  // <nav aria-label="Guide sections">; R-310: the policy-kit article had the
  // same collision with "Policy sections". Each mobile copy is now named
  // "<section> — compact"; no two nav landmarks may share a name.
  const cases: Array<{ path: string; names: string[]; label: string }> = [
    {
      path: "/guides/hipaa-security-assessment-checklist/",
      names: ["Guide sections", "Guide sections — compact"],
      label: "guide",
    },
    {
      path: "/resources/policy-starter-kit/ai-acceptable-use-policy/",
      names: ["Policy sections", "Policy sections — compact"],
      label: "kit article",
    },
  ];
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    for (const item of cases) {
      await page.goto(`${item.path}?cb=r310-nav`);
      const names = await page.evaluate(() =>
        [...document.querySelectorAll("nav[aria-label]")].map(
          (nav) => nav.getAttribute("aria-label") ?? "",
        ),
      );
      expect(
        names,
        `${item.label}: both contents present at ${viewport.width}`,
      ).toEqual(expect.arrayContaining(item.names));
      const duplicates = names.filter(
        (name, index) => names.indexOf(name) !== index,
      );
      expect(
        duplicates,
        `${item.label}: duplicate nav names at ${viewport.width}`,
      ).toEqual([]);
    }
  }
});

test("print output keeps answers, contrast and destinations", async ({
  page,
}) => {
  // R-304: with no @media print rules the closed details printed only their
  // summaries, light-on-dark text landed on the unpainted white sheet at
  // 1.10-1.62:1, and no booking/repo URL was recoverable. Print now forces a
  // light sheet, opens every disclosure and appends the destinations.
  const answerPages: Array<{ path: string; details: number }> = [
    { path: "/faq/", details: 11 },
    { path: "/contact/", details: 2 },
    { path: "/services/hipaa-security-assessment/", details: 2 },
  ];

  for (const { path, details } of answerPages) {
    await page.goto(`${path}?cb=r304-print`);
    await page.emulateMedia({ media: "print" });
    await page.waitForTimeout(150);
    const bodies = await page.evaluate(() =>
      [...document.querySelectorAll("details")]
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => {
          const body = [...element.children].find(
            (child) => child.tagName.toLowerCase() !== "summary",
          );
          if (!body) return "";
          const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
          let longest = "";
          while (walker.nextNode()) {
            const text = (walker.currentNode.textContent ?? "").trim();
            if (text.length > longest.length) longest = text;
          }
          return longest;
        })
        .filter((text) => text.length >= 20),
    );
    expect(bodies.length, `${path} printed detail bodies`).toBe(details);

    const pdf = await page.pdf({ format: "A4", printBackground: false });
    const text = squash(printPdfText(pdf));
    for (const body of bodies) {
      expect(
        text.includes(squash(body).slice(0, 40)),
        `${path}: "${body.slice(0, 40)}" in the PDF text layer`,
      ).toBe(true);
    }
  }

  await page.goto("/?cb=r304-print");
  await page.emulateMedia({ media: "print" });
  await page.waitForTimeout(150);
  const ratios = await page.evaluate(() => {
    const luminance = ([red, green, blue]: number[]) => {
      const channel = (value: number) => {
        const scaled = value / 255;
        return scaled <= 0.03928
          ? scaled / 12.92
          : ((scaled + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
    };
    const out: number[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const element = node.parentElement;
      if (!element || !node.textContent?.trim()) continue;
      if (element.closest("[hidden],[aria-hidden='true']")) continue;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const style = getComputedStyle(element);
      if (style.visibility === "hidden" || Number(style.opacity) === 0) continue;
      const match = style.color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!match) continue;
      const foreground = luminance(match.slice(1, 4).map(Number));
      const background = luminance([255, 255, 255]);
      const [lighter, darker] = [foreground, background].sort((a, b) => b - a);
      out.push((lighter + 0.05) / (darker + 0.05));
    }
    return out;
  });
  expect(ratios.length, "printed text runs measured").toBeGreaterThan(50);
  expect(Math.min(...ratios), "lightest printed text against white").toBeGreaterThanOrEqual(3);

  const homePdf = await page.pdf({ format: "A4", printBackground: false });
  const homeText = printPdfText(homePdf);
  expect(homeText, "booking URL in print").toContain("bookings.cloud.microsoft");
  expect(homeText, "repository URL in print").toMatch(/github\.com\/nextgridit[^\s)]*/i);
});

test("forced colours keep a non-colour selected cue", async ({ page }) => {
  // R-305: in forced-colors mode every selected/pressed state was carried by a
  // background tint the mode flattens to Canvas, so the /technologies/ chip,
  // the /contact/ tab, the home tab group and the theme toggle looked
  // identical to their unselected siblings. The selected state now has an
  // outline ring and an underline, which survive the mode.
  type Cue = { outline: string; border: string; underline: string };
  const readCue = (selectedSelector: string, unselectedSelector: string) =>
    page.evaluate(
      ([selectedSel, unselectedSel]) => {
        const cue = (element: Element | null): Cue | null => {
          if (!element) return null;
          const style = getComputedStyle(element);
          return {
            outline: `${style.outlineStyle} ${style.outlineWidth}`,
            border: `${style.borderStyle} ${style.borderWidth}`,
            underline: style.textDecorationLine,
          };
        };
        const selected = document.querySelector(selectedSel);
        const unselected = document.querySelector(unselectedSel);
        return {
          selected: cue(selected),
          unselected: cue(unselected),
          state: [
            selected?.getAttribute("aria-pressed") ?? selected?.getAttribute("aria-selected"),
            unselected?.getAttribute("aria-pressed") ?? unselected?.getAttribute("aria-selected"),
          ] as Array<string | null>,
        };
      },
      [selectedSelector, unselectedSelector],
    );

  const diff = (selected: Cue | null, unselected: Cue | null) => {
    if (!selected || !unselected) return [];
    const keys: Array<keyof Cue> = ["outline", "border", "underline"];
    return keys.filter((key) => selected[key] !== unselected[key]);
  };

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ media: "screen", forcedColors: "active" });

    await page.goto("/technologies/?cb=r305-fc");
    await page.waitForTimeout(250);
    const chips = await readCue(
      '.category-filters button[aria-pressed="true"]',
      '.category-filters button[aria-pressed="false"]',
    );
    expect(
      diff(chips.selected, chips.unselected).length,
      `/technologies/ selected chip at ${viewport.width}: non-colour cue`,
    ).toBeGreaterThan(0);
    expect(chips.state).toEqual(["true", "false"]);

    await page.goto("/contact/?cb=r305-fc");
    await page.waitForTimeout(400);
    const tabs = await readCue(
      '.contact-tab[aria-selected="true"]',
      '.contact-tab[aria-selected="false"]',
    );
    expect(
      diff(tabs.selected, tabs.unselected).length,
      `/contact/ selected tab at ${viewport.width}: non-colour cue`,
    ).toBeGreaterThan(0);
    expect(tabs.state).toEqual(["true", "false"]);

    await page.goto("/?cb=r305-fc");
    await page.waitForTimeout(400);
    const home = await readCue(
      '[role="tab"][aria-selected="true"]',
      '[role="tab"][aria-selected="false"]',
    );
    const toggle = await readCue(
      '.theme-toggle-button[aria-pressed="true"]',
      '.theme-toggle-button[aria-pressed="false"]',
    );
    expect(
      diff(home.selected, home.unselected).length,
      `home tab group at ${viewport.width}: non-colour cue`,
    ).toBeGreaterThan(0);
    expect(
      diff(toggle.selected, toggle.unselected).length,
      `theme toggle at ${viewport.width}: non-colour cue`,
    ).toBeGreaterThan(0);

    await page.emulateMedia({ forcedColors: "none" });
  }
});

test("header geometry does not depend on late-arriving content", async ({
  page,
}) => {
  // R-307: on a cold throttled load the streamed document painted the header
  // before the CTA text and the last nav labels arrived, so NAV.desktop-nav
  // jumped 397->813 px and the CTA grew 13->240 px after first paint. The
  // header now reserves the CTA's settled width and gives the nav the whole
  // remaining track, so removing that late content cannot move anything.
  const boxes = async () => {
    const box = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      if (!rect.width && !rect.height) return null;
      return [Math.round(rect.x), Math.round(rect.y), Math.round(rect.width), Math.round(rect.height)];
    };
    return {
      nav: box(".desktop-nav"),
      cta: box(".header-cta"),
      hero: box(".connected-hero-layout"),
      shell: box("section.connected-hero"),
    } as Record<string, number[] | null>;
  };

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/?cb=r307-geometry");
    const before = await page.evaluate(boxes);

    // Reproduce the partial-parse state: an empty CTA anchor and a header
    // that has received only the first half of its nav links.
    await page.evaluate(() => {
      const cta = document.querySelector(".header-cta");
      if (cta) cta.innerHTML = "";
      const links = [...document.querySelectorAll(".desktop-nav .nav-link")];
      links.slice(-6).forEach((link) => link.remove());
    });
    await page.waitForTimeout(100);
    const after = await page.evaluate(boxes);

    expect(before.hero, `hero present at ${viewport.width}`).not.toBeNull();
    expect(after.hero, `hero stable at ${viewport.width}`).toEqual(before.hero);
    expect(after.shell, `hero shell stable at ${viewport.width}`).toEqual(
      before.shell,
    );
    if (before.nav && before.cta) {
      expect(after.nav, `nav box stable at ${viewport.width}`).toEqual(
        before.nav,
      );
      expect(after.cta, `CTA box stable at ${viewport.width}`).toEqual(
        before.cta,
      );
    }
    await page.goto("about:blank");
  }
});

test("cold throttled home load keeps CLS under 0.1", async ({ page }) => {
  // R-307 acceptance profile: 400 ms / 400 kbit network, 4x CPU, fresh
  // context, visible tab. The measured pre-fix run was 0.3128.
  test.setTimeout(120_000);
  const session = await page.context().newCDPSession(page);
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 400,
    downloadThroughput: 50_000,
    uploadThroughput: 50_000,
  });
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(() => {
    const shifts: Array<{ value: number; sources: string[] }> = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<
        PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
          sources?: Array<{ node?: Node | null }>;
        }
      >) {
        if (entry.hadRecentInput) continue;
        shifts.push({
          value: entry.value,
          sources: (entry.sources ?? []).map(
            (source) =>
              `${source.node?.nodeName}.${(source.node as Element | null)?.className ?? ""}`,
          ),
        });
      }
    }).observe({ type: "layout-shift", buffered: true });
    (window as unknown as { __shifts: typeof shifts }).__shifts = shifts;
  });

  await page.goto("/?cb=r307-cls", { waitUntil: "load", timeout: 90_000 });
  await page.waitForTimeout(2500);
  const result = await page.evaluate(() => {
    const shifts = (window as unknown as {
      __shifts: Array<{ value: number; sources: string[] }>;
    }).__shifts;
    return {
      cls: shifts.reduce((sum, shift) => sum + shift.value, 0),
      headerOrHero: shifts
        .flatMap((shift) => shift.sources)
        .filter((source) => /desktop-nav|header-cta|site-shell|connected-hero/.test(source)),
    };
  });
  await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });

  expect(result.cls, "cumulative layout shift on /").toBeLessThanOrEqual(0.1);
  expect(result.headerOrHero, "header/hero shift sources").toEqual([]);
});

test("mobile header navigation works without JavaScript", async ({
  browser,
}) => {
  // R-317: with JS off, #mobile-navigation is inert/hidden and the trigger is
  // dead, so 0/12 header destinations were reachable at 390. The header now
  // carries a <noscript> copy of all 12 destinations.
  const noJs = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const noJsPage = await noJs.newPage();
  await noJsPage.goto("/?cb=r317-nojs");

  const links = noJsPage.locator(".noscript-nav a");
  await expect(links, "no-JS header destinations").toHaveCount(14);
  // R-466: the static nav is a native <details> so it cannot pin 850 px of
  // sticky header over the page at 320 px. It ships collapsed.
  const disclosure = noJsPage.locator(".noscript-nav");
  await expect(disclosure, "the no-JS nav is a disclosure").toHaveJSProperty(
    "tagName",
    "DETAILS",
  );
  expect(
    await disclosure.evaluate((element) => (element as HTMLDetailsElement).open),
    "the no-JS nav starts collapsed",
  ).toBe(false);
  expect(
    await noJsPage.evaluate(() =>
      Math.round(document.querySelector("header")!.getBoundingClientRect().height),
    ),
    "390 JS-off header stays short",
  ).toBeLessThanOrEqual(120);
  await noJsPage.locator(".noscript-nav summary").click();
  await expect(disclosure).toHaveJSProperty("open", true);
  const metrics = await noJsPage.evaluate(() => {
    const items = [...document.querySelectorAll<HTMLAnchorElement>(".noscript-nav a")];
    return {
      visible: items.filter((link) => {
        const rect = link.getBoundingClientRect();
        const style = getComputedStyle(link);
        return (
          rect.width > 0 &&
          rect.height >= 44 &&
          style.visibility !== "hidden" &&
          style.display !== "none"
        );
      }).length,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      labels: items.map((link) => link.textContent?.trim() ?? ""),
    };
  });
  expect(metrics.visible, "visible no-JS destinations once opened").toBe(14);
  expect(metrics.labels).toEqual([
    "AI & Security Assessments",
    "AI Implementation",
    "Compliance (HIPAA / NIST)",
    "MSP Transitions",
    "Research & Labs",
    "Project fit",
    "Common questions",
    "About",
    "Services",
    "Products",
    "Industries",
    "Resources",
    "Service areas",
    "Case studies",
  ]);
  expect(metrics.scrollWidth, "no horizontal overflow at 390").toBe(
    metrics.innerWidth,
  );

  const focusable = [];
  for (let index = 0; index < 14; index += 1) {
    await links.nth(index).focus();
    focusable.push(
      await links
        .nth(index)
        .evaluate((element) => document.activeElement === element),
    );
  }
  expect(focusable.filter(Boolean).length, "keyboard-reachable").toBe(14);
  await noJs.close();

  // The JS drawer keeps its behaviour and the header height.
  const jsOn = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const jsPage = await jsOn.newPage();
  await jsPage.goto("/?cb=r317-js");
  const height = await jsPage.evaluate(() =>
    Math.round(document.querySelector("header.site-header")!.getBoundingClientRect().height),
  );
  expect(height, "mobile header height").toBe(69);
  const trigger = jsPage.locator(".menu-trigger");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const drawer = jsPage.locator("#mobile-navigation");
  await expect(drawer).toBeVisible();
  // Focus stays inside the drawer while it is open.
  const focusTrapped = await jsPage.evaluate(() => {
    const nav = document.querySelector("#mobile-navigation")!;
    const focusable = [...nav.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),summary")];
    const last = focusable[focusable.length - 1];
    last.focus();
    return last === document.activeElement && focusable.length > 10;
  });
  expect(focusTrapped, "drawer focusables").toBe(true);
  await jsPage.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(
    await trigger.evaluate((element) => document.activeElement === element),
    "Escape returns focus to the trigger",
  ).toBe(true);
  await jsOn.close();
});

test("contact required fields announce an inline error on blur", async ({
  page,
}) => {
  // R-326: an empty required #problem blurred to #name produced no
  // aria-invalid, no announcement and no visible error — the form is noValidate
  // and its submit handler posts directly, so the only feedback was the native
  // validationMessage. Validation now runs on blur and announces through a
  // polite live region; nothing may be submitted.
  const posts: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/contact") && request.method() === "POST")
      posts.push(request.url());
  });

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/contact/?cb=r326-validation#brief");
    const problem = page.locator("#problem");
    await problem.focus();
    await page.keyboard.press("Tab");

    await expect(
      problem,
      `#problem invalid at ${viewport.width}`,
    ).toHaveAttribute("aria-invalid", "true");
    const error = page.locator("#problem-error");
    await expect(error, `visible error at ${viewport.width}`).toBeVisible();
    await expect(error).not.toBeEmpty();
    expect(
      await problem.getAttribute("aria-describedby"),
      `error linked at ${viewport.width}`,
    ).toContain("problem-error");
    const live = await page
      .locator(".form-live[aria-live]")
      .first()
      .textContent();
    expect(
      (live ?? "").trim().length,
      `live announcement at ${viewport.width}`,
    ).toBeGreaterThan(0);
  }
  expect(posts, "no contact POST during validation").toEqual([]);
});

test("the skip link moves focus to the main landmark", async ({ page }) => {
  // R-424: activating the skip link scrolled the page but left
  // document.activeElement on BODY, so a keyboard visitor landed nowhere.
  // <main id="main-content"> now carries tabIndex={-1}.
  const pages = ["/", "/services/", "/products/", "/contact/"];

  for (const path of pages) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);

    await page.keyboard.press("Tab");
    const skip = page.locator('a[href="#main-content"]');
    await expect(skip, `${path}: first Tab reaches the skip link`).toBeFocused();

    // The 3 px focus ring is unchanged before activation.
    const ring = await skip.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        focused: element.matches(":focus-visible"),
        width: parseFloat(style.outlineWidth),
        style: style.outlineStyle,
      };
    });
    expect(ring.focused, `${path}: skip link matches :focus-visible`).toBe(true);
    expect(ring.style, `${path}: skip link outline style`).not.toBe("none");
    expect(
      ring.width,
      `${path}: skip link ring is at least 3 px`,
    ).toBeGreaterThanOrEqual(3);

    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () => document.activeElement?.id === "main-content",
    ).catch(() => {});

    const landed = await page.evaluate(() => {
      const main = document.getElementById("main-content");
      const header =
        document.querySelector("header.site-header") ??
        document.querySelector("header");
      const mainBox = main?.getBoundingClientRect();
      const headerBox = header?.getBoundingClientRect();
      return {
        nodeName: document.activeElement?.nodeName ?? null,
        id: document.activeElement?.id ?? null,
        mainTop: mainBox ? mainBox.top : null,
        headerBottom: headerBox ? headerBox.bottom : 0,
        hash: window.location.hash,
      };
    });

    expect(landed.hash, `${path}: hash follows the skip link`).toBe(
      "#main-content",
    );
    expect(landed.nodeName, `${path}: activeElement is the main landmark`).toBe(
      "MAIN",
    );
    expect(landed.id, `${path}: activeElement is #main-content`).toBe(
      "main-content",
    );
    // The existing 81 px sticky-header contract: the landmark must not land
    // underneath the header after the jump.
    expect(
      landed.mainTop!,
      `${path}: #main-content top ${landed.mainTop} vs header bottom ${landed.headerBottom}`,
    ).toBeGreaterThanOrEqual(Math.max(81, landed.headerBottom));
  }
});

test("no-JS headers hide the dead drawer trigger and keep the static nav", async ({
  browser,
}) => {
  // R-435: at 390 px with scripting off, `.menu-trigger` rendered `display:
  // flex` with aria-expanded="false", sat in the tab order and did nothing,
  // next to the working 13-destination `.noscript-nav`. The trigger must not
  // present at all without JS; the static nav must keep every destination.
  for (const path of ["/", "/resources/"]) {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.goto(path);

    const state = await page.evaluate(() => {
      const trigger = document.querySelector("header .menu-trigger");
      const triggerStyle = trigger ? getComputedStyle(trigger) : null;
      const triggerVisible = trigger
        ? Boolean(
            trigger.getClientRects().length &&
              triggerStyle &&
              triggerStyle.display !== "none" &&
              triggerStyle.visibility !== "hidden",
          )
        : false;
      const nav = document.querySelector(".noscript-nav");
      const destinations = nav
        ? [...nav.querySelectorAll("a[href]")].filter(
            (anchor) => anchor.getClientRects().length > 0,
          )
        : [];
      return {
        triggerPresent: Boolean(trigger),
        triggerVisible,
        triggerDisplay: triggerStyle ? triggerStyle.display : null,
        destinationCount: destinations.length,
        firstHref: destinations[0]?.getAttribute("href") ?? null,
        headerHeight: Math.round(
          document.querySelector("header")?.getBoundingClientRect().height ?? 0,
        ),
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      };
    });

    expect(
      state.triggerPresent && state.triggerVisible,
      `${path}: .menu-trigger must be absent or hidden without JS (present=${state.triggerPresent}, display=${state.triggerDisplay})`,
    ).toBe(false);
    expect(
      state.destinationCount,
      `${path}: .noscript-nav still exposes its 14 destinations`,
    ).toBe(14);
    expect(
      state.firstHref,
      `${path}: static nav destinations are real paths`,
    ).toMatch(/^\/[a-z0-9/\-]*$/i);
    expect(
      state.headerHeight,
      `${path}: the no-JS header still renders`,
    ).toBeGreaterThan(69);
    expect(
      state.scrollWidth,
      `${path}: no horizontal overflow at 390 px without JS`,
    ).toBeLessThanOrEqual(state.clientWidth + 1);

    await context.close();
  }
});

test("no-JS technology filters stay out of reach while every card renders", async ({
  browser,
}) => {
  // R-436: with scripting off, /technologies/ showed a live-looking search box,
  // two selects, six category buttons and Reset filters — none of which had a
  // handler. They must present as absent/hidden; the served 22-card list and the
  // "Showing N of M" status stay readable.
  for (const width of [390, 1440]) {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width, height: 900 },
    });
    const page = await context.newPage();
    await page.goto("/technologies/");

    const state = await page.evaluate(() => {
      const visible = (element: Element | null) =>
        Boolean(element && element.getClientRects().length);
      const filters = ["#technology-filter", "#technology-service-filter", "#technology-industry-filter"];
      return {
        visibleFilters: filters.filter((selector) =>
          visible(document.querySelector(selector)),
        ),
        categoryButtons: [
          ...document.querySelectorAll(".catalog-filters .category-filters button"),
        ].filter(visible).length,
        resetVisible: visible(
          document.querySelector(".catalog-filters .filter-status .text-link"),
        ),
        statusText:
          document.querySelector(".catalog-filters .filter-status p")
            ?.textContent?.trim() ?? null,
        cards: document.querySelectorAll("article.resource-card").length,
        cardsWithLinks: [
          ...document.querySelectorAll("article.resource-card"),
        ].filter((card) => card.querySelector("a[href]")).length,
        h1: [...document.querySelectorAll("main h1")].filter(visible).length,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      };
    });

    expect(
      state.visibleFilters,
      `${width}px: no filter input or select may be visible without JS`,
    ).toEqual([]);
    expect(
      state.categoryButtons,
      `${width}px: no category button may be visible without JS`,
    ).toBe(0);
    expect(
      state.resetVisible,
      `${width}px: Reset filters must not present without JS`,
    ).toBe(false);
    expect(
      state.statusText,
      `${width}px: the card-count status stays readable`,
    ).toBe("Showing 22 of 22 technologies");
    expect(state.cards, `${width}px: all 22 technology cards render`).toBe(22);
    expect(
      state.cardsWithLinks,
      `${width}px: every card keeps its link`,
    ).toBe(22);
    expect(state.h1, `${width}px: one visible main heading`).toBe(1);
    expect(
      state.scrollWidth,
      `${width}px: no horizontal overflow without JS`,
    ).toBeLessThanOrEqual(state.clientWidth + 1);

    await context.close();
  }
});

test("no-JS contact page still offers a working door and says what the form needs", async ({
  browser,
}) => {
  // R-438: with scripting off the door tabs cannot switch, and the head's
  // `html:not([data-door]) #book-panel` rule hid the entire booking panel — so an
  // inert `#book-tab` was the only booking affordance on the page, and the brief
  // form (no action, no method, novalidate) could never send, silently.
  for (const width of [390, 1440]) {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width, height: 900 },
    });
    const page = await context.newPage();
    await page.goto("/contact/");

    const state = await page.evaluate(() => {
      const visible = (element: Element | null) =>
        Boolean(element && element.getClientRects().length);
      const booking = document.querySelector("#book-panel");
      const bookingCta = booking?.querySelector("a[href]");
      const notice = document.querySelector('#brief-panel noscript p.form-note');
      const noticeLinks = notice
        ? [...notice.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"))
        : [];
      return {
        visibleTabs: [
          ...document.querySelectorAll(".contact-console [role=tab]"),
        ].filter(visible).length,
        bookingVisible: visible(booking),
        bookingHref: bookingCta?.getAttribute("href") ?? null,
        bookingText: bookingCta?.textContent?.replace(/\s+/g, " ").trim() ?? null,
        noticeVisible: visible(notice),
        noticeText: notice?.textContent?.replace(/\s+/g, " ").trim() ?? null,
        noticeLinks,
        formAction: document.querySelector("form#brief")?.getAttribute("action") ?? null,
        formMethod: document.querySelector("form#brief")?.getAttribute("method") ?? null,
        briefCount: document.querySelectorAll("#brief").length,
        bookTabDom: document.querySelectorAll("#book-tab").length,
        h1: [...document.querySelectorAll("main h1")].filter(visible).length,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      };
    });

    expect(
      state.visibleTabs,
      `${width}px: no inert door tab may be visible without JS`,
    ).toBe(0);
    // R-568: the panel is no longer force-shown without JS (it painted as a
    // second full panel above the brief); the reachable door is the no-script
    // notice's booking link, asserted below. The panel and its CTA stay in the
    // DOM, so the JS-on contract is unchanged.
    expect(
      state.bookingVisible,
      `${width}px: the booking panel stays hidden without JS`,
    ).toBe(false);
    expect(
      state.bookingHref,
      `${width}px: the booking CTA points at the calendar`,
    ).toMatch(/^https:\/\/bookings\.cloud\.microsoft\//);
    expect(state.bookingText, `${width}px: booking CTA label`).toContain(
      "Choose a time",
    );
    expect(
      state.noticeVisible,
      `${width}px: the brief panel explains what the form needs`,
    ).toBe(true);
    expect(state.noticeText, `${width}px: notice text`).toContain(
      "This form needs JavaScript to send",
    );
    expect(
      state.noticeLinks.some((href) => href?.startsWith("mailto:contact@")),
      `${width}px: notice names the email fallback`,
    ).toBe(true);
    expect(
      state.noticeLinks.some((href) => href?.startsWith("tel:")),
      `${width}px: notice names the phone fallback`,
    ).toBe(true);
    expect(
      state.noticeLinks.some((href) => href?.startsWith("https://bookings.")),
      `${width}px: notice names the booking fallback`,
    ).toBe(true);
    // The form itself is unchanged — the notice is what makes it honest.
    expect(state.formAction, `${width}px: form action unchanged`).toBeNull();
    expect(state.formMethod, `${width}px: form method unchanged`).toBeNull();
    expect(state.briefCount, `${width}px: one #brief`).toBe(1);
    expect(state.bookTabDom, `${width}px: the tab stays in the DOM`).toBe(1);
    expect(state.h1, `${width}px: one visible main heading`).toBe(1);
    expect(
      state.scrollWidth,
      `${width}px: no horizontal overflow without JS`,
    ).toBeLessThanOrEqual(state.clientWidth + 1);

    await context.close();
  }
});

test("the homepage service-areas row sits inside the first three viewports", async ({
  page,
}) => {
  // R-441 (in-body half): the row must be reachable without scrolling deep —
  // within the first three viewport heights at both widths, inside main, never
  // in the header or footer.
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);

    const state = await page.evaluate(() => {
      const visible = (element: Element | null) =>
        Boolean(element?.getClientRects().length);
      const anchors = [
        ...document.querySelectorAll('main a[href="/service-areas/"]'),
      ].filter(visible);
      const first = anchors[0];
      const box = first?.getBoundingClientRect();
      return {
        count: anchors.length,
        top: box ? Math.round(box.top) : null,
        limit: 3 * window.innerHeight,
        href: first?.getAttribute("href") ?? null,
        inHeader: Boolean(first?.closest("header")),
        inFooter: Boolean(first?.closest("footer")),
        inMain: Boolean(first?.closest("main")),
        text: first?.textContent?.replace(/\s+/g, " ").trim() ?? null,
      };
    });

    expect(state.href, `${width}px: exact href`).toBe("/service-areas/");
    expect(state.inMain, `${width}px: inside main`).toBe(true);
    expect(state.inHeader, `${width}px: not in the header`).toBe(false);
    expect(state.inFooter, `${width}px: not in the footer`).toBe(false);
    expect(state.count, `${width}px: one visible anchor`).toBeGreaterThanOrEqual(1);
    expect(state.text, `${width}px: row label`).toContain(
      "See the service areas",
    );
    expect(
      state.top,
      `${width}px: row top ${state.top} within ${state.limit}`,
    ).toBeLessThan(state.limit);
  }
});

test("the header gives service areas one visible top-level entry", async ({
  page,
}) => {
  // R-441 (header half): /service-areas/ was reachable only through the "Who we
  // help" panel, an expanded <details> in the drawer, or the footer. It is now a
  // top-level desktop item and a top-level drawer item.
  for (const width of [1280, 1319, 1320, 1366, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);

    const state = await page.evaluate(() => {
      const visible = (element: Element | null) =>
        Boolean(element?.getClientRects().length);
      const nav = document.querySelector("header nav.desktop-nav");
      const navLinks = nav
        ? [...nav.querySelectorAll("a")].filter(visible)
        : [];
      const cta = document.querySelector(".header-cta");
      const wordmark = document.querySelector(".wordmark");
      const phone = document.querySelector(".header-phone");
      return {
        navVisible: visible(nav),
        serviceAreasLinks: navLinks.filter(
          (link) => link.getAttribute("href") === "/service-areas/",
        ).length,
        ctaVisible: visible(cta),
        ctaRight: cta && visible(cta) ? Math.round(cta.getBoundingClientRect().right) : null,
        triggerVisible: visible(document.querySelector(".menu-trigger")),
        wordmark: wordmark?.textContent?.replace(/\s+/g, " ").trim() ?? null,
        phoneHref: phone?.getAttribute("href") ?? null,
        headerHeight: Math.round(
          document.querySelector("header")?.getBoundingClientRect().height ?? 0,
        ),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });

    expect(
      state.scrollWidth,
      `${width}px: the header row does not overflow`,
    ).toBeLessThanOrEqual(state.innerWidth);
    // 69 px is the collapsed header, 81 px the full row: anything taller means a
    // second row appeared.
    expect(
      state.headerHeight,
      `${width}px: header keeps one row`,
    ).toBeLessThanOrEqual(81);
    expect(state.wordmark, `${width}px: wordmark intact`).toContain("NextGridIT");
    if (state.navVisible) {
      expect(
        state.serviceAreasLinks,
        `${width}px: one visible service-areas item in the desktop nav`,
      ).toBe(1);
      // The phone is one of the items the header trims in the CTA seam; it must
      // stay in the DOM with its tel: target even when the row hides it.
      expect(state.phoneHref, `${width}px: phone link intact`).toMatch(
        /^tel:/,
      );
    } else {
      // Below the 1320 breakpoint the compact header — wordmark, menu trigger,
      // CTA — is the agreed desktop navigation (the 6ed21bf overflow fix);
      // the drawer it opens carries the single service-areas entry.
      expect(
        state.triggerVisible,
        `${width}px: the drawer trigger carries the header`,
      ).toBe(true);
    }
    // The CTA seam applies at every tested width, not only where the desktop
    // nav renders.
    if (state.ctaVisible) {
      expect(
        state.ctaRight,
        `${width}px: CTA right edge inside the viewport`,
      ).toBeLessThanOrEqual(state.innerWidth);
    }
  }

  // 1280/1319 (refit): the desktop nav stays hidden below 1320, so the drawer
  // is the header's service-areas affordance there — exactly one visible
  // entry, the top-level mobile-main-link (the "More" duplicate is gone).
  for (const width of [1280, 1319]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const trigger = page.locator(".menu-trigger");
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const drawerCount = await page.evaluate(() => {
      const visible = (element: Element | null) =>
        Boolean(element?.getClientRects().length);
      return [
        ...document.querySelectorAll(
          '#mobile-navigation a[href="/service-areas/"]',
        ),
      ].filter(visible).length;
    });
    expect(
      drawerCount,
      `${width}px: exactly one service-areas entry in the open drawer`,
    ).toBe(1);
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  }

  // 1280 with root 200 % text: compact or the trigger, never an overflow.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const zoomed = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    triggerVisible: Boolean(
      document.querySelector(".menu-trigger")?.getClientRects().length,
    ),
  }));
  expect(
    zoomed.scrollWidth,
    "1280px at 200% text: no horizontal overflow",
  ).toBeLessThanOrEqual(zoomed.innerWidth);
  expect(zoomed.triggerVisible, "1280px at 200%: the trigger is available").toBe(
    true,
  );
});

test("service areas is active in the header on its own pages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/service-areas/");
  const active = await page.evaluate(() => {
    const link = document.querySelector(
      'header nav.desktop-nav a[href="/service-areas/"]',
    );
    return {
      className: link?.className ?? null,
      current: link?.getAttribute("aria-current") ?? null,
    };
  });
  expect(active.className, "is-active on /service-areas/").toContain(
    "is-active",
  );
  expect(active.current, "aria-current=page on /service-areas/").toBe("page");
});

test("the mobile drawer offers service areas without opening a details", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  // The trigger's aria-label flips to "Close navigation menu" once open, so it is
  // addressed by class rather than by accessible name.
  const trigger = page.locator(".menu-trigger");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  const drawerLink = page.locator(
    '#mobile-navigation > .mobile-nav-content > a[href="/service-areas/"]',
  );
  await expect(drawerLink, "top-level drawer link").toHaveCount(1);
  await expect(drawerLink).toBeVisible();
  const insideDetails = await drawerLink.evaluate(
    (element) => Boolean(element.closest("details")),
  );
  expect(insideDetails, "not nested inside a <details>").toBe(false);

  // Refit: the drawer must offer /service-areas/ exactly once in total —
  // the top-level link above, with no second copy in the "More" section.
  const drawerTotal = await page.evaluate(() => {
    const visible = (element: Element | null) =>
      Boolean(element?.getClientRects().length);
    return [
      ...document.querySelectorAll(
        '#mobile-navigation a[href="/service-areas/"]',
      ),
    ].filter(visible).length;
  });
  expect(
    drawerTotal,
    "exactly one service-areas entry in the open drawer",
  ).toBe(1);

  await expect(page.locator("#mobile-navigation")).not.toHaveAttribute(
    "inert",
    "",
  );
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#mobile-navigation")).toBeHidden();
  const focusBack = await page.evaluate(
    () => document.activeElement?.classList.contains("menu-trigger") ?? false,
  );
  expect(focusBack, "Escape returns focus to the trigger").toBe(true);

  // The drawer link is tabbable once the drawer is open.
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const tabbable = await drawerLink.evaluate((element) => {
    element.focus();
    return document.activeElement === element;
  });
  expect(tabbable, "the drawer link takes focus").toBe(true);
});
// R-451: the homepage carried its only in-body links to /services/, /process/ and
// /guides/ thousands of pixels down the page, well past the third viewport. A
// visitor who never scrolls that far has no path into the site's own structure.
for (const { width, height } of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`the homepage reaches services, process and guides within the first three viewports at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const response = await page.goto("/");
    expect(response?.status(), "/").toBe(200);

    const state = await page.evaluate(() => {
      const main = document.querySelector("main");
      if (!main) return null;
      const scrollTop = document.scrollingElement?.scrollTop ?? 0;
      const found: Record<string, { top: number; text: string } | null> = {};
      for (const href of ["/services/", "/process/", "/guides/"]) {
        const anchors = [...main.querySelectorAll(`a[href="${href}"]`)];
        const visible = anchors.find((anchor) => {
          const rect = anchor.getBoundingClientRect();
          const style = getComputedStyle(anchor);
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            style.visibility !== "hidden" &&
            style.display !== "none"
          );
        });
        found[href] = visible
          ? {
              top: Math.round(visible.getBoundingClientRect().top + scrollTop),
              text: (visible.textContent ?? "").trim(),
            }
          : null;
      }
      return { found, innerHeight: window.innerHeight };
    });

    expect(state, `${width}px: the homepage has a main landmark`).not.toBeNull();
    const limit = 3 * state!.innerHeight;
    for (const href of ["/services/", "/process/", "/guides/"]) {
      const entry = state!.found[href];
      expect(entry, `${width}px: an in-body anchor to ${href} inside main`).not.toBeNull();
      expect(
        entry!.top,
        `${width}px: ${href} sits inside the first three viewports (${entry!.top} < ${limit})`,
      ).toBeLessThan(limit);
      expect(entry!.text, `${width}px: ${href} anchor text`).not.toBe("");
      expect(entry!.text, `${width}px: ${href} is not bare URL text`).not.toMatch(
        /^https?:\/\//,
      );
    }
  });
}

test("decision pages render a visible breadcrumb trail", async ({ page }) => {
  // R-454: /about/, /process/, /project-fit/ and /contact/ each carried a
  // JSON-LD BreadcrumbList with no visible counterpart on the decision path.
  // The visible trail reuses the service template's nav.breadcrumbs markup and
  // mirrors the schema exactly: Home, then the current page as text.
  const trail: Array<[string, string]> = [
    ["/about/", "About"],
    ["/process/", "Process"],
    ["/project-fit/", "Project Fit"],
    ["/contact/", "Contact"],
  ];

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    for (const [path, label] of trail) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const state = await page.evaluate(() => {
        const visible = (element: Element | null) =>
          Boolean(element?.getClientRects().length);
        const navs = [
          ...document.querySelectorAll('nav[aria-label*="breadcrumb" i]'),
        ].filter(
          (element) =>
            visible(element) && Boolean(element.closest("main")),
        );
        const nav = navs[0];
        const home = nav
          ? [...nav.querySelectorAll('a[href="/"]')].filter(visible)
          : [];
        const last = nav ? nav.lastElementChild : null;
        const box = nav?.getBoundingClientRect();
        const h1 = document.querySelector("main h1");
        return {
          navCount: navs.length,
          homeCount: home.length,
          homeText: home[0]?.textContent?.trim() ?? null,
          lastText: last?.textContent?.trim() ?? null,
          lastIsLink: last ? last.tagName === "A" : null,
          lastAriaCurrent: last?.getAttribute("aria-current") ?? null,
          oneLine: box ? Math.round(box.height) <= 32 : false,
          insideViewport: box
            ? box.left >= 0 && box.right <= window.innerWidth
            : false,
          crumbTop: box ? Math.round(box.top) : null,
          h1Top: h1 ? Math.round(h1.getBoundingClientRect().top) : null,
        };
      });

      expect(
        state.navCount,
        `${path}@${width}: one visible breadcrumb nav inside main`,
      ).toBe(1);
      expect(
        state.homeCount,
        `${path}@${width}: exactly one Home link`,
      ).toBe(1);
      expect(state.homeText, `${path}@${width}: Home label`).toBe("Home");
      expect(
        state.lastText,
        `${path}@${width}: trail ends with the current page`,
      ).toBe(label);
      if (state.lastIsLink) {
        expect(
          state.lastAriaCurrent,
          `${path}@${width}: linked current page is aria-current`,
        ).toBe("page");
      } else {
        expect(
          state.lastIsLink,
          `${path}@${width}: current page is plain text, not a link`,
        ).toBe(false);
      }
      expect(
        state.oneLine,
        `${path}@${width}: breadcrumb is one line`,
      ).toBe(true);
      expect(
        state.insideViewport,
        `${path}@${width}: breadcrumb fully inside the viewport`,
      ).toBe(true);
    }
  }

  // The Home crumb resolves.
  const home = await page.request.get("/");
  expect(home.status(), "breadcrumb Home target").toBe(200);

  // Cold deep load of /project-fit/ at 390: the breadcrumb and the main h1
  // sit below the sticky header.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/project-fit/");
  await page.evaluate(() => document.fonts.ready);
  const cold = await page.evaluate(() => {
    const header = document.querySelector("header");
    const headerBottom = header
      ? Math.round(header.getBoundingClientRect().bottom)
      : 0;
    const crumb = document.querySelector('nav[aria-label*="breadcrumb" i]');
    const h1 = document.querySelector("main h1");
    return {
      headerBottom,
      crumbTop: crumb ? Math.round(crumb.getBoundingClientRect().top) : null,
      h1Top: h1 ? Math.round(h1.getBoundingClientRect().top) : null,
    };
  });
  expect(cold.crumbTop, "project-fit crumb below the sticky header").toBeGreaterThanOrEqual(cold.headerBottom);
  expect(cold.h1Top, "project-fit h1 below the sticky header").toBeGreaterThanOrEqual(cold.headerBottom);
});

test("retired service slugs redirect in one hop and keep their query", async ({
  request,
}) => {
  // R-498: commit 6e3ffb88 renamed the site-data slug private-air-gapped-ai to
  // private-ai. The URL had been in the sitemap, and public/_redirects retired
  // its three siblings but not this one, so the legacy pair answered a bare 404
  // with a live successor. It now retires the same way the others do: one 301
  // straight to the live route, query string intact.
  const retirements = [
    ["/services/private-air-gapped-ai", "/services/private-ai/"],
    ["/services/private-air-gapped-ai/", "/services/private-ai/"],
    // regression neighbours: the three pairs that already worked
    ["/services/it-support", "/services/"],
    ["/services/it-support/", "/services/"],
    ["/services/security-hardening", "/services/infrastructure-hardening/"],
    ["/services/security-hardening/", "/services/infrastructure-hardening/"],
    ["/technologies/hikvision", "/services/camera-systems/"],
    ["/technologies/hikvision/", "/services/camera-systems/"],
  ] as const;

  for (const [legacy, target] of retirements) {
    const first = await request.get(`${legacy}?ref=github`, {
      maxRedirects: 0,
    });
    expect(first.status(), `${legacy}: one 301`).toBe(301);
    expect(first.headers().location, `${legacy}: straight to the live route`)
      .toBe(`${target}?ref=github`);
  }

  // One hop, not a chain: the target itself answers 200 with the query intact.
  for (const legacy of [
    "/services/private-air-gapped-ai",
    "/services/private-air-gapped-ai/",
  ]) {
    const terminal = await request.get(`${legacy}?ref=github`);
    expect(terminal.status(), `${legacy} terminal`).toBe(200);
    expect(terminal.url(), `${legacy} terminal URL`).toContain(
      "/services/private-ai/",
    );
    expect(terminal.url(), `${legacy} query survives`).toContain("ref=github");
  }
});

// R-566: an article could only reach the policy starter kit by going back to the
// /guides/ index, so a reader mid-article had no path into the resource family.
test("a guide article links into the resources library from its body", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const response = await page.goto("/guides/hipaa-security-assessment-checklist/");
  expect(response?.status(), "the guide article").toBe(200);

  const state = await page.evaluate(() => {
    const main = document.querySelector("main");
    const anchors = [
      ...(main?.querySelectorAll('a[href^="/resources"]') ?? []),
    ].filter((anchor) => anchor.getBoundingClientRect().height > 0);
    return {
      count: anchors.length,
      href: anchors[0]?.getAttribute("href") ?? null,
      text: (anchors[0]?.textContent ?? "").replace(/\s+/g, " ").trim(),
      inHeader: Boolean(anchors[0]?.closest("header")),
      inFooter: Boolean(anchors[0]?.closest("footer")),
      inBreadcrumbNav: Boolean(anchors[0]?.closest('nav[aria-label*="breadcrumb" i]')),
      h1: main?.querySelectorAll("h1").length ?? 0,
    };
  });

  expect(state.count, "one in-body anchor into /resources").toBeGreaterThanOrEqual(1);
  expect(state.href, "root-relative resources href").toMatch(/^\/resources/);
  expect(state.text, "the anchor carries prose text").not.toBe("");
  expect(state.inHeader, "not in the header").toBe(false);
  expect(state.inFooter, "not in the footer").toBe(false);
  expect(state.inBreadcrumbNav, "not in the breadcrumb nav").toBe(false);
  expect(state.h1, "one main heading").toBe(1);

  const target = await page.request.get(state.href!);
  expect(target.status(), `${state.href} answers 200`).toBe(200);
});

// R-559: the AI red team testing service page spoke about adversarial testing
// without the hosted/local/hybrid parity and the provider non-partnership caveat
// its two sibling AI pages carry, so a reader could not tell what it covers or
// what naming a model provider does and does not mean.
test("the AI red team testing page states deployment parity and the provider caveat", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const response = await page.goto("/services/ai-red-team-testing/");
  expect(response?.status(), "/services/ai-red-team-testing/").toBe(200);

  const state = await page.evaluate(() => {
    const main = document.querySelector("main");
    return {
      text: main?.innerText ?? "",
      h1: main?.querySelectorAll("h1").length ?? 0,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    };
  });

  expect(state.h1, "one main heading").toBe(1);
  expect(state.text, "hosted deployment named").toMatch(/hosted/i);
  expect(state.text, "local deployment named").toMatch(/local/i);
  expect(state.text, "hybrid deployment named").toMatch(/hybrid/i);
  expect(
    state.text,
    "the provider caveat explains naming a provider is not a partnership",
  ).toMatch(/do(?:es)? not imply (?:a )?partnership|do not imply a partnership/i);
  expect(state.text, "the caveat also covers resellers").toMatch(
    /reseller relationship/i,
  );
  // The page must not promise that hosted work keeps data in one place.
  expect(state.text, "no blanket no-egress promise").not.toMatch(
    /(?:never|does not|do not) leave (?:your|the) (?:environment|network)|data (?:never )?leaves/i,
  );
  expect(state.scrollWidth, "no horizontal overflow").toBeLessThanOrEqual(
    state.clientWidth + 1,
  );
});

// R-570: an industry page named no sibling industry and a city page named no other
// service area, so the only route between them ran back through the hub. Each page
// now carries a row of the family it belongs to, and that row must reflow rather
// than widen the document at root 200% text on the narrowest phones.
test("local pages link their siblings in-body and hold at 200% text", async ({
  page,
}) => {
  test.slow();

  const pairs = [
    {
      from: "/industries/small-business/",
      href: "/industries/manufacturing-defense/",
      otherHref: "/industries/medical-offices/",
    },
    {
      from: "/service-areas/seneca-sc/",
      href: "/service-areas/greenville-sc/",
      otherHref: "/service-areas/clemson-sc/",
    },
  ];

  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });

    for (const pair of pairs) {
      const source = await page.goto(pair.from);
      expect(source?.status(), pair.from).toBe(200);
      await page.evaluate(() => document.fonts.ready);

      const state = await page.evaluate((href) => {
        const main = document.querySelector("main");
        const anchors = [
          ...(main?.querySelectorAll(`a[href="${href}"]`) ?? []),
        ].filter((anchor) => anchor.getBoundingClientRect().height > 0);
        const first = anchors[0];
        return {
          count: anchors.length,
          text: (first?.textContent ?? "").replace(/\s+/g, " ").trim(),
          inHeader: Boolean(first?.closest("header")),
          inFooter: Boolean(first?.closest("footer")),
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        };
      }, pair.href);

      expect(state.count, `${pair.from} links ${pair.href}`).toBeGreaterThanOrEqual(1);
      expect(state.text, `${pair.from} label`).not.toBe("");
      expect(state.inHeader, `${pair.from} row is not the header`).toBe(false);
      expect(state.inFooter, `${pair.from} row is not the footer`).toBe(false);
      expect(
        state.scrollWidth,
        `${pair.from} at ${width}px with 200% text`,
      ).toBeLessThanOrEqual(state.clientWidth);

      // The sibling row is more than the one page the row was filed for.
      const others = await page.evaluate((href) => {
        const main = document.querySelector("main");
        return [
          ...(main?.querySelectorAll(`a[href="${href}"]`) ?? []),
        ].filter((anchor) => anchor.getBoundingClientRect().height > 0).length;
      }, pair.otherHref);
      expect(others, `${pair.from} links ${pair.otherHref} too`).toBeGreaterThanOrEqual(1);

      // Root 200% text must wrap the row, not widen the document.
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      const reflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(
        reflow.scrollWidth,
        `${pair.from} at ${width}px with root 200% text`,
      ).toBeLessThanOrEqual(reflow.clientWidth);

      const target = await page.request.get(pair.href);
      expect(target.status(), `${pair.href} answers 200`).toBe(200);

      const destination = await page.goto(pair.href);
      expect(destination?.status(), pair.href).toBe(200);
      const h1 = await page.evaluate(() => {
        const headings = [...(document.querySelectorAll("main h1") ?? [])];
        return {
          count: headings.length,
          text: (headings[0]?.textContent ?? "").replace(/\s+/g, " ").trim(),
        };
      });
      expect(h1.count, `${pair.href} has one main heading`).toBe(1);
      expect(h1.text, `${pair.href} heading is not empty`).not.toBe("");
    }
  }
});
// R-553: the seven policy-starter-kit pages sat at body-link depth 4 because no
// in-body control on / pointed at /resources/; the only path ran through /guides/.
// Keep one visible in-body anchor so the leaves stay at depth 3.
test("the homepage links the resources library in-body", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const response = await page.goto("/");
  expect(response?.status(), "/").toBe(200);

  const state = await page.evaluate(() => {
    const main = document.querySelector("main");
    const anchors = [
      ...(main?.querySelectorAll('a[href="/resources/"]') ?? []),
    ].filter((anchor) => anchor.getBoundingClientRect().height > 0);
    return {
      count: anchors.length,
      text: (anchors[0]?.textContent ?? "").replace(/\s+/g, " ").trim(),
      inHeader: Boolean(anchors[0]?.closest("header")),
      inFooter: Boolean(anchors[0]?.closest("footer")),
      h1: main?.querySelectorAll("h1").length ?? 0,
    };
  });

  expect(state.count, "a visible in-body anchor to /resources/").toBeGreaterThanOrEqual(1);
  expect(state.inHeader, "not in the header").toBe(false);
  expect(state.inFooter, "not in the footer").toBe(false);
  expect(state.text, "the control is labelled, not a bare URL").toContain("resources");
  expect(state.text, "the label is not a bare URL").not.toMatch(/^https?:\/\//);
  expect(state.h1, "one main heading").toBe(1);
});

// R-553: the crawl-depth contract behind the homepage anchor. The seven
// policy-starter-kit leaves used to sit at body-link depth 4 from `/` (the only
// path ran / -> /guides/ -> an article -> the kit index -> leaf). Crawl `/`
// following only `main a[href]`, and each leaf must be reachable in at most
// three body links.
test("every policy-starter-kit leaf sits within three body links of /", async ({
  page,
}) => {
  test.slow();

  const targets = [
    "/resources/policy-starter-kit/ai-acceptable-use-policy/",
    "/resources/policy-starter-kit/company-computer-use-policy/",
    "/resources/policy-starter-kit/employee-offboarding-access-checklist/",
    "/resources/policy-starter-kit/mobile-device-byod-policy/",
    "/resources/policy-starter-kit/msp-transition-checklist/",
    "/resources/policy-starter-kit/password-and-mfa-policy/",
    "/resources/policy-starter-kit/vendor-access-policy/",
  ];

  const home = await page.goto("/");
  expect(home?.status(), "/").toBe(200);
  const origin = new URL(page.url()).origin;

  // Absolute -> path, query and fragment stripped, trailing-slash convention,
  // mailto:/tel:/off-site and non-page assets dropped.
  const normalize = (href: string): string | null => {
    if (!href) return null;
    const trimmed = href.trim();
    if (/^(mailto:|tel:|javascript:|data:|#)/i.test(trimmed)) return null;
    let url: URL;
    try {
      url = new URL(trimmed, origin);
    } catch {
      return null;
    }
    if (url.origin !== origin) return null;
    let path = url.pathname;
    if (/\.[a-z0-9]{2,5}$/i.test(path)) return null;
    if (!path.endsWith("/")) path = `${path}/`;
    return path;
  };

  const bodyLinks = async () =>
    page.evaluate(() =>
      [...document.querySelectorAll("main a[href]")].map((anchor) =>
        anchor.getAttribute("href") ?? "",
      ),
    );

  const depth = new Map<string, number>([["/", 0]]);
  let frontier = ["/"];
  let loads = 0;
  const maxLoads = 120;

  for (let level = 0; level < 3; level += 1) {
    const next: string[] = [];
    for (const node of frontier) {
      if (loads >= maxLoads) break;
      const response = await page.goto(node, { waitUntil: "domcontentloaded" });
      loads += 1;
      if (!response || response.status() >= 400) continue;
      for (const href of await bodyLinks()) {
        const path = normalize(href);
        if (!path || depth.has(path)) continue;
        depth.set(path, level + 1);
        next.push(path);
      }
    }
    frontier = next;
    if (targets.every((target) => depth.has(target))) break;
  }

  for (const target of targets) {
    const found = depth.get(target);
    expect(
      found,
      `${target} is not reachable from / through main body links (loaded ${loads} pages, discovered ${depth.size})`,
    ).toBeDefined();
    expect(
      found!,
      `${target} sits at body-link depth ${found} from /`,
    ).toBeLessThanOrEqual(3);
  }
});

// R-678: the print stylesheet hid the header, the mobile contact bar and the skip
// link but left the footer's navigation columns on the paper — three lists, 32
// links and 87 words on all 42 graded cells, 10.1 % of the text on the longest
// kit policy, and it dragged the Dark/Light toggle labels along. Those columns
// are gone from print now; the footer's letterhead stays.
test("printed documents drop the footer navigation and keep the letterhead", async ({
  page,
  context,
}) => {
  test.setTimeout(240_000);
  const client = await context.newCDPSession(page);
  const cases = [
    {
      path: "/resources/policy-starter-kit/password-and-mfa-policy/",
      legal: true,
    },
    { path: "/guides/hipaa-security-assessment-checklist/", legal: false },
  ] as const;

  const readPdf = (file: string) =>
    execFileSync(
      "python3",
      [
        "-c",
        "import sys;from pypdf import PdfReader;r=PdfReader(sys.argv[1]);print('\\n'.join((p.extract_text() or '') for p in r.pages))",
        file,
      ],
      { encoding: "utf8" },
    ).replace(/\s+/g, " ");

  for (const item of cases) {
    await page.goto(item.path);
    await page.evaluate(() => document.fonts.ready);
    await client.send("Emulation.setEmulatedMedia", { media: "print" });
    await page.waitForTimeout(200);

    const state = await page.evaluate(() => {
      const footer = document.querySelector("footer") as HTMLElement;
      const navs = [...document.querySelectorAll("footer nav")];
      return {
        navs: navs.length,
        navDisplays: navs.map((node) => getComputedStyle(node).display),
        footerDisplay: getComputedStyle(footer).display,
        footerText: footer.innerText.replace(/\s+/g, " "),
      };
    });

    expect(state.navs, `${item.path} renders footer nav lists`).toBeGreaterThan(
      0,
    );
    expect(
      state.navDisplays.every((display) => display === "none"),
      `${item.path} hides every footer nav list in print`,
    ).toBe(true);
    expect(
      state.footerDisplay,
      `${item.path} still renders the footer itself`,
    ).not.toBe("none");
    expect(state.footerText, `${item.path} footer base line`).toContain(
      "Based in Seneca, South Carolina",
    );
    expect(state.footerText, `${item.path} footer copyright`).toContain(
      "© 2026 NextGridIT Systems LLC",
    );
    // The contact icons carry visually hidden labels, so the number and the
    // address are real footer text on paper, not just an href suffix.
    expect(state.footerText, `${item.path} footer phone`).toContain(
      "(864) 780-0202",
    );
    expect(state.footerText, `${item.path} footer email`).toContain(
      "contact@nextgridit.com",
    );
    const pdfPath = join(
      tmpdir(),
      `r678-print-${createHash("sha1").update(item.path).digest("hex")}.pdf`,
    );
    writeFileSync(
      pdfPath,
      await page.pdf({ format: "A4", printBackground: false }),
    );
    const printed = readPdf(pdfPath);
    unlinkSync(pdfPath);

    for (const banned of [
      "All services",
      "AI implementation",
      "Who we help",
      "Common questions",
      "Privacy",
      "Contact Privacy",
    ]) {
      expect(printed, `${item.path} print omits "${banned}"`).not.toContain(
        banned,
      );
    }
    expect(printed, `${item.path} print omits the theme labels`).not.toMatch(
      /\bDark\b|\bLight\b/,
    );
    expect(printed, `${item.path} print keeps the phone`).toContain(
      "(864) 780-0202",
    );
    expect(printed, `${item.path} print keeps the email`).toContain(
      "contact@nextgridit.com",
    );
    if (item.legal) {
      expect(printed, `${item.path} print keeps the legal note`).toContain(
        "not legal advice",
      );
    }

    await client.send("Emulation.setEmulatedMedia", { media: "" });
  }
});

// R-830: every request except /api/*, /analytics.js, /media/* and the
// /aegis tree is served straight from the asset layer, where out/_headers
// applies — so a response that carries an _headers-provided header was NOT
// produced by Worker code (Cloudflare does not apply _headers to
// Worker-generated responses). That is the discriminator: during a full page
// view every response must carry the _headers HSTS rule, proving zero
// Worker-billed requests, while a known Worker response (the /aegis alias
// 308) must lack it — proving the discriminator can tell them apart.
test("a page view bills zero Worker requests (R-830)", async ({ page, request }) => {
  for (const path of ["/", "/contact/", "/services/"]) {
    const seen: Array<{ url: string; hsts: string | undefined }> = [];
    page.removeAllListeners("response");
    page.on("response", (response) => {
      seen.push({
        url: response.url(),
        hsts: response.headers()["strict-transport-security"],
      });
    });
    await page.goto(`${path}?cb=r830-${Date.now()}`, { waitUntil: "networkidle" });
    expect(seen.length, `${path} made requests`).toBeGreaterThan(4);
    for (const entry of seen) {
      expect(
        entry.hsts,
        `${path}: ${entry.url} was not served by the asset layer`,
      ).toBe("max-age=2592000");
    }
  }

  // The guard: a response the Worker generates (the legacy alias redirect)
  // carries none of the _headers rules, so the assertion above can fail.
  const redirect = await request.get("/aegis", { maxRedirects: 0 });
  expect(redirect.status()).toBe(308);
  expect(new URL(redirect.headers()["location"]!).pathname).toBe(
    "/products/aegis-waf/",
  );
  expect(redirect.headers()["strict-transport-security"]).toBeUndefined();
});

// The surfaces the Worker used to type and link now get both from _headers.
test("pages, text surfaces and prefetch payloads all carry the static headers", async ({
  request,
}) => {
  for (const path of ["/", "/about/", "/llms.txt", "/robots.txt"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers().link, path).toContain('</llms.txt>; rel="describedby"');
    expect(response.headers()["content-type"], path).toContain("charset=utf-8");
  }
});
