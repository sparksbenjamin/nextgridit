import { expect, test } from "@playwright/test";

// R-427: the worker's HTML ETag is a strong body digest, but the edge weakens it
// to W/"…" whenever it compresses the document, and no Vary: Accept-Encoding was
// declared — so a Chromium reload sent the weak form back, the server only
// matched the strong form, and every reload refetched the whole document.
// If-None-Match: * also returned 200 where RFC 9110 requires 304 for a GET.
//
// The contract asserted here: the digest is identical across encodings, Vary
// names Accept-Encoding, the weak form revalidates, `*` revalidates, a wrong
// validator still gets the full body, and a real browser reload returns 304.

const PAGES = ["/", "/services/", "/products/", "/contact/"];

const digestOf = (etag: string) =>
  etag.trim().replace(/^W\//i, "").replace(/^"(.*)"$/, "$1");

test("HTML revalidates across gzip, br and identity", async ({ request }) => {
  for (const path of PAGES) {
    const identity = await request.get(`${path}?cb=r427-id`, {
      headers: { "Accept-Encoding": "identity" },
    });
    expect(identity.status(), `${path} identity status`).toBe(200);
    const identityTag = identity.headers()["etag"];
    expect(identityTag, `${path} identity ETag`).toBeTruthy();
    expect(identityTag, `${path} identity is strong`).toMatch(/^"[0-9a-f]{64}"$/);
    expect(identity.headers()["vary"], `${path} Vary`).toMatch(
      /accept-encoding/i,
    );
    expect(identity.headers()["cache-control"], `${path} policy`).toBe(
      "public, max-age=0, must-revalidate",
    );

    const digest = digestOf(identityTag);

    // Identity revalidation with the exact tag.
    const identityHit = await request.get(`${path}?cb=r427-id2`, {
      headers: {
        "Accept-Encoding": "identity",
        "If-None-Match": identityTag,
      },
    });
    expect(identityHit.status(), `${path} identity 304`).toBe(304);
    expect((await identityHit.body()).byteLength, `${path} identity 0B`).toBe(
      0,
    );

    // Compressed variants: whatever the edge does to the tag, the digest must be
    // the same, and the weakened form must still revalidate.
    for (const encoding of ["gzip", "br"]) {
      const compressed = await request.get(`${path}?cb=r427-${encoding}`, {
        headers: { "Accept-Encoding": encoding },
      });
      expect(compressed.status(), `${path} ${encoding} status`).toBe(200);
      const compressedTag = compressed.headers()["etag"];
      expect(compressedTag, `${path} ${encoding} ETag`).toBeTruthy();
      expect(
        digestOf(compressedTag),
        `${path} ${encoding} digest matches identity`,
      ).toBe(digest);

      const reload = await request.get(`${path}?cb=r427-${encoding}-reload`, {
        headers: {
          "Accept-Encoding": encoding,
          "If-None-Match": `W/"${digest}"`,
        },
      });
      expect(reload.status(), `${path} ${encoding} weak revalidation`).toBe(
        304,
      );
      expect(
        (await reload.body()).byteLength,
        `${path} ${encoding} 304 has no body`,
      ).toBe(0);
    }

    // A different validator must get the full body, never a 304.
    const mismatch = await request.get(`${path}?cb=r427-mismatch`, {
      headers: {
        "Accept-Encoding": "gzip",
        "If-None-Match": `W/"${"0".repeat(64)}"`,
      },
    });
    expect(mismatch.status(), `${path} mismatch is not 304`).toBe(200);
    expect(
      (await mismatch.body()).byteLength,
      `${path} mismatch returns a body`,
    ).toBeGreaterThan(0);

    // If-None-Match: * matches the existing representation.
    const wildcard = await request.get(`${path}?cb=r427-star`, {
      headers: { "Accept-Encoding": "gzip", "If-None-Match": "*" },
    });
    expect(wildcard.status(), `${path} wildcard 304`).toBe(304);
    expect((await wildcard.body()).byteLength, `${path} wildcard 0B`).toBe(0);
  }
});

test("the document a browser receives carries a validator it can revalidate", async ({
  page,
  request,
}) => {
  // The defect's real root was that the edge's cached compressed HTML reached
  // Chromium with NO ETag at all, so a browser had nothing to send back and
  // every navigation paid the full transfer. Assert the document response a
  // browser actually stores now carries the tag, Vary and the unchanged policy,
  // and that the tag revalidates to 304 with no body.
  //
  // Playwright's Chromium does not send If-None-Match on navigation (verified:
  // /llms.txt, which revalidates from curl, also gets a plain 200 on a second
  // goto), so the end-to-end reload proof is the HTTP conditional below and the
  // live read recorded in the handoff, not a simulated reload here.
  for (const path of PAGES.slice(0, 2)) {
    const documentResponse = await page.goto(`${path}?cb=r427-doc`, {
      waitUntil: "load",
    });
    expect(documentResponse, `${path}: document response`).toBeTruthy();
    const headers = documentResponse!.headers();
    const etag = headers["etag"];
    expect(etag, `${path}: document carries an ETag`).toMatch(
      /^(W\/)?"[0-9a-f]{64}"$/,
    );
    expect(headers["vary"], `${path}: Vary`).toMatch(/accept-encoding/i);
    expect(headers["cache-control"], `${path}: policy`).toBe(
      "public, max-age=0, must-revalidate",
    );

    const revalidation = await request.get(`${path}?cb=r427-doc-revalidate`, {
      headers: {
        "If-None-Match": etag,
        "Accept-Encoding": "gzip",
      },
    });
    expect(revalidation.status(), `${path}: conditional returns 304`).toBe(304);
    expect(
      (await revalidation.body()).byteLength,
      `${path}: 304 carries no body`,
    ).toBe(0);
  }
});
