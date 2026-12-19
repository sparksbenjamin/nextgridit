import assert from "node:assert/strict";
import { test } from "node:test";
import { createMetadata } from "../src/lib/seo";
import { siteConfig } from "../src/lib/site-data";

test("page titles include the business identity independently of layout inheritance", () => {
  for (const path of ["/", "/services/", "/services/msp-transition/"]) {
    const metadata = createMetadata({
      title: "A page",
      description: "A useful summary",
      path,
    });
    assert.deepEqual(metadata.title, {
      absolute: `A page | ${siteConfig.name}`,
    });
    assert.equal(metadata.alternates?.canonical, path);
    assert.equal(metadata.openGraph?.url, `${siteConfig.url}${path}`);
  }
});

test("article previews retain publication facts while service pages remain websites", () => {
  const article = {
    publishedTime: "2026-03-30",
    modifiedTime: "2026-06-07",
    tags: ["Networking"],
  };
  const metadata = createMetadata({
    title: "A guide",
    description: "Guide summary",
    path: "/guides/example/",
    article,
  });
  assert(
    metadata.openGraph &&
      "type" in metadata.openGraph &&
      metadata.openGraph.type === "article",
  );
  assert.equal(metadata.openGraph.publishedTime, article.publishedTime);
  assert.equal(metadata.openGraph.modifiedTime, article.modifiedTime);
  assert.deepEqual(metadata.openGraph.tags, article.tags);
  const service = createMetadata({
    title: "Service",
    description: "Service summary",
    path: "/services/example/",
  });
  assert(
    service.openGraph &&
      "type" in service.openGraph &&
      service.openGraph.type === "website",
  );
  assert.equal("publishedTime" in service.openGraph, false);
});

test("homepage title is the R-831 revenue-launch title, brand-suffixed and ≤ 60 chars", () => {
  const metadata = createMetadata({
    title: "Cybersecurity & IT Consulting in Upstate SC",
    description: "Home description",
    path: "/",
  });
  const title = metadata.title;
  assert.equal(typeof title, "object");
  const rendered =
    typeof title === "object" && title !== null && "absolute" in title
      ? String(title.absolute)
      : "";
  assert.equal(rendered, "Cybersecurity & IT Consulting in Upstate SC | NextGridIT");
  assert.equal(metadata.openGraph?.title, rendered);
  assert.ok(
    rendered.length <= 60,
    `rendered homepage title is ${rendered.length} chars: ${rendered}`,
  );
});

test("absolute titles render exactly as given, without the brand suffix", () => {
  const metadata = createMetadata({
    title:
      "NextGridIT | Absolute Title Probe",
    description: "Home description",
    path: "/",
    absoluteTitle: true,
  });
  assert.deepEqual(metadata.title, {
    absolute:
      "NextGridIT | Absolute Title Probe",
  });
  assert.equal(
    metadata.openGraph?.title,
    "NextGridIT | Absolute Title Probe",
  );
});
