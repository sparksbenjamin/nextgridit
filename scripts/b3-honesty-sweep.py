#!/usr/bin/env python3
"""Batch 3a honesty sweep: compare sentences and links between the live
site (575fcda) and the rebuilt out/ for every 3a page. Reports anything
missing from the new build. Movement/restyle is fine; loss is not."""

import os
import re
import sys

PAGES = [
    # Batch 3b pages (band ports; copy unchanged)
    "/technologies/",
    "/technologies/active-directory/",
    "/technologies/microsoft-365/",
    "/resources/",
    "/guides/",
    "/fix-list/",
    "/case-studies/vendor-lockout-recovery/",
    "/resources/policy-starter-kit/ai-acceptable-use-policy/",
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
    # The Anderson/Greenville price-row splits are Content's round-2
    # ruling (anderson-greenville-price-rows-2026-12-31.md): the price
    # region renders as one row per package, so the live run-on
    # sentences do not appear verbatim. Every word, price and limit is
    # preserved across the rows; the round-2 spec's price test checks
    # the amounts on the page.
    # Batch 3b (WIP 1): /resources/ no longer duplicates the guide
    # cards — the guide library on /guides/ is the single index; each
    # guide keeps its summary and reading time there. These summaries
    # are therefore no longer on /resources/ by design.
    whitelist = {
        "Because the practice is based here, scoping, on-site work, and follow-up are handled by the same person who does the work",
        "Because the practice is based in Seneca, scoping and site visits are handled directly rather than through a dispatch queue, and the same person who scopes the work does the work",
        "Greenville engagements start where the money questions are concrete: a HIPAA Security Risk Assessment at $3,000 fixed for one location, up to 15 workstations ($750 per additional location; larger practices quoted inside the published $3,000-$7,000 range), or the assessment refresh at $1,750 when a risk analysis from the last 24 months exists",
        "The Cyber Insurance Readiness Review is NextGridIT&#x27;s lead offer for Anderson businesses with a policy: $1,500 fixed to walk your carrier&#x27;s application or renewal questionnaire line by line, verify each control answer against real evidence — multi-factor authentication on email and remote access, endpoint detection coverage, backups that have actually been restored, a written incident response plan, staff training — and deliver an underwriter-ready evidence pack, a prioritized fix list, and a one-hour walkthrough",
        "The fixed prices run the same way across the rest of the work: a Microsoft 365 Security Review at $1,250 (read-only, up to 50 users), an External Vulnerability Assessment at $2,500 (one primary domain, up to 32 public IPs), a HIPAA Security Risk Assessment at $3,000 for one location with up to 15 workstations ($750 per additional location) and the assessment refresh at $1,750 when a risk analysis from the last 24 months exists, and ad hoc work at $125/hour with a one-hour remote minimum",
        # Round 3 rulings (batch3a-round3-fix-2026-12-31.md): the
        # evidence item gets a capital M like its neighbours, and the
        # Greenville rows take the name — price one-line shape (the
        # "A ... is" sentence openers become the row names).
        "multi-factor authentication on email and remote access",
        "A Microsoft 365 Security Review is $1,250 fixed — read-only, up to 50 users, with a prioritized fix list and a one-hour walkthrough",
        "An External Vulnerability Assessment is $2,500 fixed for one primary domain, up to 32 public IPs",
        "The lead offer for Greenville businesses with a cyber policy is the Cyber Insurance Readiness Review: $1,500 fixed to walk your carrier&#x27;s renewal questionnaire line by line and verify every control answer against real evidence",
    }
    # Batch 3b (WIP 1): /resources/ no longer duplicates the guide
    # cards — the guide library on /guides/ is the single index; each
    # guide keeps its summary and reading time there. Those summaries
    # are no longer on /resources/ by design.
    if path == "/resources/":
        # any sentence that still lives on the /guides/ hub is not
        # lost; compare against the hub's whole tag-stripped text so
        # titles glued into card blocks still match.
        guides_html = open(
            f"{OUT}/guides/index.html", encoding="utf-8"
        ).read()
        guides_text = re.sub(
            r"\s+", " ", strip_tags(guides_html)
        )
        whitelist.update(
            s
            for s in missing_s
            if re.sub(r"\s+", " ", s) in guides_text
        )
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
