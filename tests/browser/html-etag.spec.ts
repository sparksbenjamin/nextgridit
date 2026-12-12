import { expect, test } from "@playwright/test";

// R-417: HTML documents were served with `public, max-age=0, must-revalidate`
// and no validator, so every navigation refetched the whole document. The
// worker now derives a strong ETag from the document body and answers a
// matching If-None-Match with 304 and no body, while hashed assets keep their
// immutable policy and everything else keeps its revalidating one.

const PAGES = ["/", "/services/", "/contact/"];

test("HTML documents carry a strong ETag and revalidate with 304", async ({
  request,
}) => {
  for (const path of PAGES) {
    const first = await request.get(`${path}?cb=r417-${Date.now()}`);
    expect(first.status(), `${path} status`).toBe(200);
    expect(first.headers()["content-type"], `${path} type`).toContain(
      "text/html",
    );

    const etag = first.headers()["etag"];
    expect(etag, `${path} ETag present`).toBeTruthy();
    // The worker derives the tag as a SHA-256 of the document body, so a
    // 64-hex strong tag proves the validator comes from the bytes rather than
    // from an edge default that can change per POP.
    expect(etag, `${path} ETag is a body digest`).toMatch(/^"[0-9a-f]{64}"$/);
    expect(first.headers()["cache-control"], `${path} policy`).toBe(
      "public, max-age=0, must-revalidate",
    );

    const conditional = await request.get(`${path}?cb=r417-${Date.now()}`, {
      headers: { "If-None-Match": etag },
    });
    expect(conditional.status(), `${path} conditional status`).toBe(304);
    expect(
      (await conditional.body()).byteLength,
      `${path} 304 has no body`,
    ).toBe(0);
    expect(
      conditional.headers()["etag"],
      `${path} 304 keeps the validator`,
    ).toBe(etag);
    expect(conditional.headers()["cache-control"], `${path} 304 policy`).toBe(
      "public, max-age=0, must-revalidate",
    );
  }
});

test("hashed assets stay immutable and non-hashed media keeps revalidating", async ({
  request,
}) => {
  const home = await request.get("/?cb=r417-assets");
  const html = await home.text();
  const asset = [...html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+)"/g)]
    .map((match) => match[1])
    .find((value) => value.endsWith(".css"));
  expect(asset, "homepage references a hashed stylesheet").toBeTruthy();

  const assetResponse = await request.get(asset!);
  const cache = assetResponse.headers()["cache-control"] ?? "";
  expect(cache, "hashed asset stays immutable").toContain("immutable");
  expect(cache).toContain("max-age=31536000");
  expect(assetResponse.headers()["etag"]).toBeTruthy();

  const llms = await request.get("/llms.txt");
  expect(llms.status(), "/llms.txt status").toBe(200);
  expect(llms.headers()["cache-control"] ?? "", "/llms.txt policy").not.toContain(
    "immutable",
  );
});
