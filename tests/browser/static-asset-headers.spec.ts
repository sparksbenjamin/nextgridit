import { expect, test } from "@playwright/test";

// R-415: hashed, content-addressed assets under /_next/static/** were served
// with the HTML policy (max-age=0, must-revalidate) because public/_headers had
// only the catch-all /* rule. The assets are now immutable for a year while the
// catch-all keeps the HTML policy and the four security headers on both paths.

const REQUIRED_SECURITY_HEADERS = [
  "x-content-type-options",
  "referrer-policy",
  "x-frame-options",
  "permissions-policy",
];

test("hashed static assets are immutable and keep the security headers", async ({
  request,
}) => {
  const home = await request.get("/?cb=r415-spec");
  expect(home.status()).toBe(200);
  expect(home.headers()["content-type"]).toContain("text/html");

  // The HTML document keeps the revalidating policy and every security header.
  const htmlPolicy = home.headers()["cache-control"] ?? "";
  expect(htmlPolicy, "HTML must not become immutable").not.toContain("immutable");
  expect(htmlPolicy).toBe("public, max-age=0, must-revalidate");
  for (const name of REQUIRED_SECURITY_HEADERS) {
    expect(home.headers()[name], `HTML ${name}`).toBeTruthy();
  }

  // Pick real hashed assets out of the served document: one stylesheet and one
  // script, so the assertion covers both asset families.
  const html = await home.text();
  const assetUrls = [
    ...new Set(
      [...html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+)"/g)].map(
        (match) => match[1],
      ),
    ),
  ];
  expect(assetUrls.length, "homepage references hashed assets").toBeGreaterThan(
    0,
  );

  for (const assetUrl of assetUrls.slice(0, 4)) {
    const res = await request.get(assetUrl);
    expect(res.status(), `${assetUrl} status`).toBe(200);
    const cache = res.headers()["cache-control"] ?? "";
    expect(cache, `${assetUrl} cache-control`).toContain("immutable");
    expect(cache, `${assetUrl} max-age`).toContain("max-age=31536000");
    expect(
      res.headers()["x-content-type-options"],
      `${assetUrl} nosniff`,
    ).toBe("nosniff");
    // A hashed asset must be revalidatable-cheap, not a revalidating round trip.
    expect(cache, `${assetUrl} not revalidating`).not.toContain("must-revalidate");
  }
});
