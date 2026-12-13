"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { IconArrowUpRight } from "@tabler/icons-react";

// R-447: without JavaScript the tabs cannot switch, so present every screenshot
// statically instead of one panel with two unreachable captions.
const noScriptShowcaseStyle =
  "<style>@layer base{.aegis-showcase .aegis-screen-tabs{display:none !important}.aegis-showcase [role=tabpanel][hidden]{display:block !important}}</style>";

const repository = "https://github.com/nextgridit-team/Aegis-WAF";
const screens = [
  {
    id: "traffic",
    label: "Traffic visibility",
    image: "live-traffic-map",
    title: "See the traffic reaching your applications.",
    description:
      "Follow recorded requests, distinguish allowed and blocked traffic, and investigate individual events.",
    alt: "Aegis WAF live traffic map and request log from the repository's isolated test deployment",
    height: 1000,
  },
  {
    id: "policies",
    label: "Policy control",
    image: "curated-set-builder",
    title: "Choose the detections your application needs.",
    description:
      "Build reusable, pinned signature sets from installed CRS rules, then tune sensitivity and exclusions in a policy.",
    alt: "Aegis WAF curated signature set builder with synthetic policy configuration",
    height: 1000,
  },
  {
    id: "certificates",
    label: "TLS certificates",
    image: "certificates-current",
    title: "Manage certificates alongside protection.",
    description:
      "Request and renew ACME certificates, including Cloudflare DNS-01 wildcards, or upload your existing PEM certificate and key.",
    alt: "Aegis WAF certificate inventory showing automatic ACME and manually uploaded example certificates",
    height: 1000,
  },
] as const;

export function AegisShowcase() {
  const [selected, setSelected] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % screens.length;
    else if (event.key === "ArrowLeft")
      next = (index + screens.length - 1) % screens.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = screens.length - 1;
    else return;
    event.preventDefault();
    setSelected(next);
    buttons.current[next]?.focus();
  }
  return (
    <section
      className="aegis-showcase"
      aria-label="Explore the Aegis WAF interface"
    >
      <noscript
        dangerouslySetInnerHTML={{ __html: noScriptShowcaseStyle }}
      />
      <div
        className="aegis-screen-tabs"
        role="tablist"
        aria-label="Product screenshots"
      >
        {screens.map((item, index) => (
          <button
            key={item.id}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`aegis-tab-${item.id}`}
            aria-controls={`aegis-panel-${item.id}`}
            aria-selected={selected === index}
            tabIndex={selected === index ? 0 : -1}
            onClick={() => setSelected(index)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {item.label}
            <span aria-hidden="true">0{index + 1}</span>
          </button>
        ))}
      </div>
      {/* R-447: one panel per screenshot, so every tab's aria-controls resolves.
          Without JavaScript the tab set disappears and all three panels show. */}
      {screens.map((item, index) => (
        <div
          key={item.id}
          role="tabpanel"
          className="aegis-screen-panel"
          id={`aegis-panel-${item.id}`}
          aria-labelledby={`aegis-tab-${item.id}`}
          hidden={selected !== index}
          tabIndex={0}
        >
          <div className="aegis-screen-frame">
            {/* Repository screenshots are displayed as images, not a simulated working dashboard. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/aegis/${item.image}.webp`}
              srcSet={`/aegis/${item.image}-small.webp 720w, /aegis/${item.image}.webp 1440w`}
              sizes={`(min-width: 1376px) 1280px, calc(100vw - 3rem)`}
              width="1440"
              height={item.height}
              alt={item.alt}
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
            />
          </div>
          <div className="aegis-screen-description">
            <div>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
            </div>
            <a
              href={`${repository}/blob/main/docs/screenshots/${item.image}.png`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open full-size screenshot
              <IconArrowUpRight size={17} aria-hidden="true" />
            </a>
          </div>
        </div>
      ))}
      <p className="aegis-provenance">
        Actual application screenshots from isolated test deployments, using
        example domains and synthetic data.{" "}
        <a href={`${repository}/blob/main/docs/screenshots/README.md`}>
          Capture notes
        </a>
      </p>
    </section>
  );
}
