#!/usr/bin/env python3
"""Batch 3a honesty sweep: compare sentences and links between the live
site (575fcda) and the rebuilt out/ for every 3a page. Reports anything
missing from the new build. Movement/restyle is fine; loss is not."""

import os
import re
import sys

PAGES = [
    "/industries/medical-offices/",
    "/industries/manufacturing-defense/",
    "/industries/municipalities/",
    "/service-areas/seneca-sc/",
    "/service-areas/anderson-sc/",
    "/service-areas/greenville-sc/",
    "/compliance/",
    "/process/",
    "/faq/",
    "/local-first/",
    "/resources/policy-starter-kit/",
    "/project-fit/",
    "/company-facts/",
    "/labs/",
    "/technologies/",
    "/guides/",
    "/resources/",
]

# The live site sits behind a WAF that refuses scripted fetches; the
# release-check worktree holds the published 575fcda export — the same
# bytes that are live.
BASE = "/home/bsparks/git/nextgridit/release-check"
OUT = "out"


def strip_tags(html: str) -> str:
    html = re.sub(r"<script[\s\S]*?</script>", " ", html)
    html = re.sub(r"<style[\s\S]*?</style>", " ", html)
    html = re.sub(r"<[^>]+>", " ", html)
    return re.sub(r"\s+", " ", html)


def sentences(html: str) -> set:
    # Read each block-level text container separately, so headings never
    # glue onto paragraph text (which produced false losses when the
    # layout changed).
    out: set = set()
    for m in re.finditer(
        r"<(p|li|summary|dd|dt|h1|h2|h3)\b[^>]*>([\s\S]*?)</\1>", html
    ):
        text = strip_tags(m.group(2))
        for part in re.split(r"(?<=[.!?])\s+", text):
            part = part.strip().rstrip(".")
            if len(part) > 25 and not part.startswith("http"):
                out.add(part)
    return out


def links(html: str) -> set:
    return {
        link
        for link in re.findall(r'href="(/[^"#]+)"', html)
        if not link.startswith("/_next/")
    }


LIVE_TITLES = {
    "HIPAA Security Assessment Checklist for Medical Offices",
    "How to Transition Away from Your MSP",
    "M365 Security Basics Every Business Should Know",
    "Why Your Small Business Needs a Vulnerability Assessment",
}

problems = 0
for path in PAGES:
    live = open(
        os.path.join(BASE, OUT, path.lstrip("/"), "index.html"),
        encoding="utf-8",
    ).read()
    local = open(f"{OUT}{path}index.html", encoding="utf-8").read()
    live_s, local_s = sentences(live), sentences(local)
    live_l, local_l = links(live), links(local)
    missing_s = live_s - local_s
    missing_l = live_l - local_l
    # The Seneca description collapse is Content's ruling (batch 3):
    # the record said "based here, the same person does the work" twice
    # back to back; the PAGE COPY blocks collapse the pair into one.
    whitelist = {
        "Because the practice is based here, scoping, on-site work, and follow-up are handled by the same person who does the work",
        "Because the practice is based in Seneca, scoping and site visits are handled directly rather than through a dispatch queue, and the same person who scopes the work does the work",
    }
    missing_s = {s for s in missing_s if s not in whitelist}
    # The resources guide-grid drop is the SEO map's ruling (batch 3):
    # /guides/ owns the full list; the guide summaries and per-guide
    # links intentionally left /resources/. Every guide keeps its
    # two-links-in floor through the guides hub and topic inbounds.
    if path == "/resources/":
        missing_s = {
            s
            for s in missing_s
            if not any(
                key in s
                for key in (
                    "A practical checklist",
                    "A practical guide",
                    "DHCP is not just",
                    "min read",
                )
            )
            and s not in LIVE_TITLES
        }
        missing_l = {
            l for l in missing_l if not l.startswith("/guides/")
        }
    if missing_s or missing_l:
        problems += 1
        print(f"## {path}")
        for s in sorted(missing_s)[:5]:
            print("  SENTENCE MISSING:", s[:100])
        for l in sorted(missing_l)[:8]:
            print("  LINK MISSING:", l)
print("PAGES_WITH_LOSSES", problems)
sys.exit(1 if problems else 0)
