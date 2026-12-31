"use client";

import { useEffect, useRef, useState } from "react";

// The insurance drawing, round 2 (insurance-page-visual-fixes items 2-4):
// every label is real HTML text in the site font at 14px or more, and the
// track never crosses its label — each row is label, then track, then the
// result square. The moving dot-matrix line travels the track only. On a
// phone at most four rows are shown, stacked. The reduced-motion still is
// the finished result: every row showing its square. Nothing here
// suggests approval or a premium change — the only outcomes are proven
// and on-the-fix-list.

const QUESTIONS: Array<[string, boolean]> = [
  ["MFA on email", true],
  ["Endpoint detection", true],
  ["Backup restored", false],
  ["Response plan", true],
  ["Training records", false],
  ["Remote access MFA", true],
  ["Admin accounts", false],
];

export function InsuranceDrawing() {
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
        proven: QUESTIONS[n]?.[1] ?? true,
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

      // The gate itself is a DOM wall through every row (.idw-gate-wall);
      // the canvas draws only the travelling pixels, 6px. The wall's CSS
      // position (55% desktop, 40% phone) decides where the dots resolve.
      const wall = root.querySelector(".idw-gate-wall");
      const gate = wall
        ? wall.getBoundingClientRect().left - canvas.getBoundingClientRect().left
        : W * 0.55;
      const midY = H / 2;

      // The travelling dot-matrix line: the questionnaire question in
      // motion. Three dots; colour carries the outcome once resolved.
      ctx.fillStyle =
        row.phase === 1 && row.p >= 1
          ? row.proven
            ? "#9fd489"
            : "#f0b37a"
          : "#e8f0e2";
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
      // The reduced-motion still: the finished result — every row shows
      // its square, with the resolved dots at the end of the track.
      rows.forEach((row) => {
        row.phase = 1;
        row.p = 1;
        row.row.dataset.done = "true";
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
            row.row.dataset.done = "true";
          }
        } else {
          row.p += dt * 0.3;
          if (row.p >= 1.6) {
            // Hold the finished row briefly, then run the row again.
            row.phase = 0;
            row.p = 0;
            row.row.dataset.done = "false";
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
  }, []);

  return (
    <div className="style-band-drawing" ref={rootRef}>
      <div className="style-drawing-tags" aria-hidden="true">
        <span className="style-drawing-tag">questionnaire</span>
        <span className="style-drawing-tag">evidence</span>
        <span className="style-drawing-tag">result</span>
      </div>
      <p className="style-drawing-alt">
        Questionnaire lines pass through an evidence check and come out
        either proven or on the fix list. Illustration, not a live review.
      </p>
      <div className="idw-rows">
        <span className="idw-gate-wall" aria-hidden="true" />
        {QUESTIONS.map(([question, proven]) => (
          <div className={`idw-row${proven ? "" : " idw-row-fix"}`} key={question}>
            <span className="idw-label">{question}</span>
            <span className="idw-track">
              <canvas aria-hidden="true" />
            </span>
            <span
              className={`idw-mark${proven ? " idw-mark-proven" : " idw-mark-fix"}`}
              title={proven ? "Proven" : "On the fix list"}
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
          Filled: proven. Hollow: on the fix list. Illustration, not a live
          review.
        </span>
      </div>
    </div>
  );
}
