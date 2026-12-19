import { expect, test } from "@playwright/test";

// R-417/R-427 gave HTML documents a Worker-derived strong ETag so navigations
// revalidated with 304. R-830 moved HTML off the Worker onto the asset layer,
// which supplies its own validator — so HTML still revalidates, but with the
// asset layer's tag (a 32-hex asset digest), not the Worker's 64-hex body
// digest. That swap is the recorded R-830 trade-off; hashed assets keep their
// immutable policy and their validators.

const PAGES = ["/", "/services/", "/contact/"];

test("HTML documents revalidate on the asset layer's own ETag", async ({
  request,
}) => {
  for (const path of PAGES) {
    const first = await request.get(`${path}?cb=r830-${Date.now()}`);
    expect(first.status(), `${path} status`).toBe(200);
    expect(first.headers()["content-type"], `${path} type`).toBe(
      "text/html; charset=utf-8",
    );
    const etag = first.headers()["etag"];
    expect(etag, `${path} asset-layer ETag present`).toBeTruthy();
    // Not the Worker's 64-hex body digest — the asset layer owns the tag now.
    expect(etag, `${path} tag is not the Worker digest`).not.toMatch(
      /^"[0-9a-f]{64}"$/,
    );
    expect(first.headers()["cache-control"], `${path} policy`).toBe(
      "public, max-age=0, must-revalidate",
    );

    const conditional = await request.get(`${path}?cb=r830-${Date.now()}`, {
      headers: { "If-None-Match": etag! },
    });
    expect(conditional.status(), `${path} conditional status`).toBe(304);
    expect((await conditional.body()).byteLength, `${path} 304 has no body`).toBe(
      0,
    );
    expect(conditional.headers()["etag"], `${path} 304 keeps the validator`).toBe(
      etag,
    );
  }
});

test("hashed assets stay immutable and non-hashed media keeps revalidating", async ({
  request,
}) => {
  const home = await request.get("/?cb=r830-assets");
  const html = await home.text();
  const asset = [...html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+)"/g)]
    .map((match) => match[1])
    .find((value) => value.endsWith(".css"));
  expect(asset, "homepage references a hashed stylesheet").toBeTruthy();

  const assetResponse = await request.get(asset!);
  const cache = assetResponse.headers()["cache-control"] ?? "";
  expect(cache, "hashed asset stays immutable").toContain("immutable");
  expect(cache).toContain("max-age=31536000");

  const llms = await request.get("/llms.txt");
  expect(llms.status(), "/llms.txt status").toBe(200);
  expect(llms.headers()["cache-control"] ?? "", "/llms.txt policy").not.toContain(
    "immutable",
  );
});
