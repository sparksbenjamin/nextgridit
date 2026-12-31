"use client";

import { useEffect, useRef, useState } from "react";

// One drawing engine for the service-page families (site-alignment copy
// §4, drawing families). The insurance page's verification drawing is the
// worked example; every family uses the same row engine — labels are real
// HTML text, the gate wall runs through all rows, the Pause is outlined,
// reduced motion shows the finished result. Each drawing shows only what
// the service does: no outcome numbers, no client marks.

export type FamilySpec = {
  rows: Array<[string, boolean]>;
  gate: string;
  left: string;
  right: string;
};

export const FAMILIES = {
  // Rollout item 4: this is NOT the insurance drawing (questionnaire lines
  // through an evidence check) — the verification family for the other
  // assessment services shows controls checked against the standard.
  verification: {
    rows: [
      ["Access control", true],
      ["Audit logging", true],
      ["Encryption at rest", false],
      ["Incident plan", true],
      ["Vendor access", false],
      ["Backups", true],
      ["Retention", false],
    ],
    gate: "the standard",
    left: "controls",
    right: "result",
  },
  transition: {
    rows: [
      ["Systems", true],
      ["Credentials", true],
      ["Documentation", false],
      ["Vendor access", false],
      ["Admin accounts", true],
      ["Backups", true],
      ["Records", false],
    ],
    gate: "the handover",
    left: "provider",
    right: "yours",
  },
  cleanup: {
    rows: [
      ["MFA enforcement", true],
      ["Account hygiene", true],
      ["Endpoint policy", false],
      ["Backup config", true],
      ["Logging", false],
      ["Access reviews", true],
      ["Baseline docs", false],
    ],
    gate: "the fix list",
    left: "findings",
    right: "fixed",
  },
  network: {
    rows: [
      ["Coverage", true],
      ["Cabling", true],
      ["Wireless", false],
      ["Segmentation", true],
      ["Monitoring", false],
      ["Documentation", true],
      ["Handover", false],
    ],
    gate: "the survey",
    left: "the site",
    right: "coverage",
  },
  ai: {
    rows: [
      ["Prompts", true],
      ["Tools", true],
      ["Data paths", false],
      ["Scopes", true],
      ["Audit log", true],
      ["Access keys", false],
      ["Reviews", true],
    ],
    gate: "the tool",
    left: "requests",
    right: "in limits",
  },
  response: {
    rows: [
      ["Isolation", true],
      ["Backups", true],
      ["Accounts", false],
      ["Evidence", true],
      ["Rebuild order", true],
      ["Comms", false],
      ["Retest", true],
    ],
    gate: "the plan",
    left: "first steps",
    right: "path back",
  },
  leadership: {
    rows: [
      ["Priorities", true],
      ["Policies", true],
      ["Training", false],
      ["Vendors", true],
      ["Budget", true],
      ["Reporting", false],
      ["Reviews", true],
    ],
    gate: "the plan",
    left: "questions",
    right: "a plan",
  },
  briefing: {
    rows: [
      ["Phishing", true],
      ["Passwords", true],
      ["Devices", true],
      ["Reporting", false],
      ["Wifi", true],
      ["Handlers", false],
      ["Practice", true],
    ],
    gate: "the briefing",
    left: "your staff",
    right: "usable",
  },
  build: {
    rows: [
      ["The task", true],
      ["The inputs", true],
      ["The rules", false],
      ["The checks", true],
      ["The output", true],
      ["The handover", false],
      ["The docs", true],
    ],
    gate: "the build",
    left: "manual task",
    right: "a script",
  },
} as const;

// Round 2 item 2: vulnerability-assessment uses its own row names from
// the record (external exposure, patch level, remote access, firewall
// rules, accounts, backups, web services) — not the HIPAA control list.
const VULNERABILITY_ROWS: Array<[string, boolean]> = [
  ["External exposure", true],
  ["Patch level", false],
  ["Remote access", true],
  ["Firewall rules", true],
  ["Accounts", false],
  ["Backups", true],
  ["Web services", true],
];

export function ServiceDrawing({
  family,
  slug,
}: {
  family: keyof typeof FAMILIES;
  slug?: string;
}) {
  const spec =
    slug === "vulnerability-assessment"
      ? {
          ...FAMILIES[family],
          rows: VULNERABILITY_ROWS,
        }
      : FAMILIES[family];
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let last = 0;
    let visible = false;
    const d = Math.min(window.devicePixelRatio || 1, 2);

    const rows = [...root.querySelectorAll<HTMLElement>(".idw-row")].map(
      (row, n) => ({
        row,
        canvas: row.querySelector("canvas") as HTMLCanvasElement | null,
        good: spec.rows[n]?.[1] ?? true,
        p: 0.08 + n * 0.09,
        phase: 0,
      }),
    );

    const paint = (row: (typeof rows)[number]) => {
      const canvas = row.canvas;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const W = canvas.clientWidth;
      const H = canvas.clientHeight;
      if (W < 2 || H < 2) return;
      if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) {
        canvas.width = Math.round(W * d);
        canvas.height = Math.round(H * d);
      }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const gate = W * 0.55;
      const midY = H / 2;
      ctx.fillStyle =
        row.phase === 1 && row.p >= 1 ? (row.good ? "#9fd489" : "#f0b37a") : "#e8f0e2";
      const travel = (x: number) => {
        for (let i = 0; i < 3; i++) {
          ctx.fillRect(Math.round(x + i * 9), Math.round(midY - 3), 6, 6);
        }
      };
      if (row.phase === 0) {
        travel(6 + (gate - 20) * row.p);
      } else {
        const from = gate + 14;
        const to = W - 22;
        travel(from + (to - from) * Math.min(row.p, 1));
      }
    };

    const finished = () => {
      rows.forEach((row) => {
        row.phase = 1;
        row.p = 1;
        paint(row);
      });
    };

    const step = (dt: number) => {
      rows.forEach((row, n) => {
        if (row.phase === 0) {
          row.p += dt * (0.22 + n * 0.02);
          if (row.p >= 1) {
            row.phase = 1;
            row.p = 0;
          }
        } else {
          row.p += dt * 0.3;
          if (row.p >= 1.6) {
            row.phase = 0;
            row.p = 0;
          }
        }
        paint(row);
      });
    };

    const loop = (time: number) => {
      raf = 0;
      if (!visible || pausedRef.current || still.matches) return;
      if (time - last >= 1000 / 30) {
        const dt = Math.min(0.05, (time - last) / 1000 || 0.016);
        last = time;
        step(dt);
      }
      raf = requestAnimationFrame(loop);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false;
        if (visible && !still.matches && !pausedRef.current && !raf) {
          raf = requestAnimationFrame(loop);
        }
      },
      { rootMargin: "120px" },
    );
    observer.observe(root);
    const onStill = () => {
      if (still.matches) finished();
      else if (!raf) raf = requestAnimationFrame(loop);
    };
    still.addEventListener("change", onStill);
    if (still.matches) finished();
    return () => {
      observer.disconnect();
      still.removeEventListener("change", onStill);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [spec]);

  return (
    <div className="style-band-drawing" ref={rootRef}>
      <div className="style-drawing-tags" aria-hidden="true">
        <span className="style-drawing-tag">{spec.left}</span>
        <span className="style-drawing-tag">{spec.gate}</span>
        <span className="style-drawing-tag">{spec.right}</span>
      </div>
      <p className="style-drawing-alt">
        {spec.left} pass through {spec.gate} and come out {spec.right}.
        Filled: in place. Hollow: on the fix list. Illustration, not a
        live engagement.
      </p>
      <div className="idw-rows">
        <span className="idw-gate-wall" aria-hidden="true" />
        {spec.rows.map(([label, good]) => (
          <div className={`idw-row${good ? "" : " idw-row-fix"}`} key={label}>
            <span className="idw-label">{label}</span>
            <span className="idw-track">
              <canvas aria-hidden="true" />
            </span>
            <span
              className={`idw-mark${good ? " idw-mark-proven" : " idw-mark-fix"}`}
              title={good ? "Done" : "On the list"}
            />
          </div>
        ))}
      </div>
      <div className="style-drawing-bar">
        <button
          type="button"
          className="style-drawing-pause"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? "Play animation" : "Pause animation"}
        </button>
        <span className="style-drawing-caption">
          Filled: in place. Hollow: on the fix list. Illustration, not a
          live engagement.
        </span>
      </div>
    </div>
  );
}
