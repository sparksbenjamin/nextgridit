"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// The insurance drawing (insurance-page-visual-fixes 2026-12-31, item 2),
// drawn with the pixel shapes and engine used on the products and Aegis WAF
// pages: questionnaire lines enter left, pass the evidence gate, and leave
// right as a filled square (proven) or a hollow square (fix list). Several
// lines are in motion at once. Labels are real HTML text, 14px or more.
// On a phone it runs top to bottom like the Aegis WAF checks. The reduced
// motion still is the finished result, not an empty box. Nothing here
// suggests approval or a premium change — the only outcomes are proven
// and on-the-fix-list.

const INK = "#e8f0e2";
const PROVEN = "#9fd489";
const FIX = "#f0b37a";
const FAINT = "#6d816c";

// Dot-matrix line sprite (the questionnaire question), 9x3.
const LINE = [
  "aaa.aaaa.",
  ".........",
  "aa..aaa..",
];

type Line = {
  p: number; // 0..1 progress to the gate
  question: string;
  proven: boolean;
  out: number; // 0..1 progress from gate to the right edge
  done: boolean;
};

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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const tallRef = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const paint = useCallback((lines: Line[], t: number, W: number, H: number, tall: boolean) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);

    const dot = (x: number, y: number, color: string, size = 4) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), size, size);
    };

    // The evidence gate: a vertical dashed wall with a lens at centre.
    const gateX = tall ? W * 0.5 : W * 0.44;
    const gateY = tall ? H * 0.5 : H * 0.5;
    ctx.strokeStyle = FAINT;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    if (tall) {
      ctx.moveTo(gateX, 16);
      ctx.lineTo(gateX, H - 16);
    } else {
      ctx.moveTo(16, gateY);
      ctx.lineTo(W - 16, gateY);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    // Lens: ring + handle, breathing slowly.
    const pulse = 1 + 0.05 * Math.sin(t / 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gateX, gateY, 22 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gateX + 15, gateY + 15);
    ctx.lineTo(gateX + 26, gateY + 26);
    ctx.stroke();

    // Track rows.
    const rows = QUESTIONS.length;
    const span = tall ? W : H;
    const track = (n: number) => (tall ? 40 + (n * (span - 80)) / (rows - 1) : 34 + (n * (span - 68)) / (rows - 1));

    // Track guides, faint.
    ctx.strokeStyle = "rgba(109,129,108,0.35)";
    ctx.lineWidth = 1;
    for (let n = 0; n < rows; n++) {
      ctx.beginPath();
      if (tall) {
        ctx.moveTo(track(n), 14);
        ctx.lineTo(track(n), H - 14);
      } else {
        ctx.moveTo(14, track(n));
        ctx.lineTo(W - 14, track(n));
      }
      ctx.stroke();
    }

    lines.forEach((line, n) => {
      const y = tall ? track(n) : track(n);
      const start = tall ? 18 : 18;
      const gateAt = tall ? gateY : gateX;

      if (!line.done) {
        // Travelling to the gate as a dot-matrix question line.
        const pos = start + (gateAt - start) * line.p;
        const px = tall ? y : pos;
        const py = tall ? pos : y;
        LINE.forEach((row, ry) => {
          row.split("").forEach((c, rx) => {
            if (c === "a")
              dot(px + rx * 5 - 10, py + ry * 5 - 5, line.p > 0.85 ? (line.proven ? PROVEN : FIX) : INK);
          });
        });
      } else {
        // Past the gate: the question re-forms with its square beside it.
        const from = tall ? gateY + 40 : gateX + 40;
        const to = tall ? H - 60 : W - 60;
        const pos = from + (to - from) * line.out;
        const px = tall ? y : pos;
        const py = tall ? pos : y;
        ctx.font = "600 13px ui-monospace, monospace";
        ctx.textBaseline = "middle";
        ctx.fillStyle = line.proven ? PROVEN : FIX;
        if (tall) {
          ctx.fillText(line.question, px + 16, py);
          const w = ctx.measureText(line.question).width;
          if (line.proven) {
            ctx.fillStyle = PROVEN;
            ctx.fillRect(px - 8, py - 6, 12, 12);
          } else {
            ctx.strokeStyle = FIX;
            ctx.lineWidth = 2;
            ctx.strokeRect(px - 8, py - 6, 12, 12);
          }
          void w;
        } else {
          const w = ctx.measureText(line.question).width;
          ctx.fillText(line.question, px - w - 26, py);
          if (line.proven) {
            ctx.fillStyle = PROVEN;
            ctx.fillRect(px - 14, py - 6, 12, 12);
          } else {
            ctx.strokeStyle = FIX;
            ctx.lineWidth = 2;
            ctx.strokeRect(px - 14, py - 6, 12, 12);
          }
        }
      }
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let last = 0;
    let t = 0;
    const d = Math.min(window.devicePixelRatio || 1, 2);
    let visible = false;

    const size = () => {
      const r = root.getBoundingClientRect();
      const tall = r.width < 520;
      tallRef.current = tall;
      const W = Math.max(1, Math.round(r.width));
      const H = Math.max(1, Math.round(tall ? 560 : Math.min(380, r.width * 0.62)));
      canvas.width = W * d;
      canvas.height = H * d;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      return { W, H, tall };
    };

    let lines: Line[] = [];
    const reset = () => {
      lines = QUESTIONS.map(([question, proven], n) => ({
        question,
        proven,
        p: Math.min(0.95, 0.15 + n * 0.1),
        out: 0,
        done: false,
      }));
    };
    reset();

    const finished = () => {
      // The reduced-motion still: every question past the gate with its
      // square — the finished result, not an empty box.
      const { W, H, tall } = size();
      lines = QUESTIONS.map(([question, proven], n) => ({
        question,
        proven,
        p: 1,
        out: 0.25 + n * 0.1,
        done: true,
      }));
      paint(lines, 0, W, H, tall);
    };

    const step = (dt: number) => {
      t += dt;
      lines.forEach((line, n) => {
        if (!line.done) {
          line.p += dt * (0.34 + n * 0.015);
          if (line.p >= 1) {
            line.done = true;
            line.out = 0;
          }
        } else {
          line.out += dt * 0.3;
        }
      });
      // Keep several lines in motion: when the last one leaves, restart.
      if (lines.every((line) => line.out > 1.05)) reset();
    };

    const loop = (time: number) => {
      raf = 0;
      if (!visible || pausedRef.current || still.matches) return;
      if (time - last >= 1000 / 30) {
        const dt = Math.min(0.05, (time - last) / 1000 || 0.016);
        last = time;
        step(dt);
        const { W, H, tall } = size();
        paint(lines, t, W, H, tall);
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
  }, [paint]);

  return (
    <div className="style-band-drawing" ref={rootRef}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Questionnaire lines pass through an evidence check and come out either proven or on the fix list. Illustration, not a live review."
        title="The readiness review, drawn"
      />
      {/* Real HTML labels — 14px or more, on the dark band in both themes. */}
      <span className="style-drawing-tag style-drawing-tag-in">questionnaire</span>
      <span className="style-drawing-tag style-drawing-tag-gate">evidence</span>
      <span className="style-drawing-tag style-drawing-tag-out">
        proven / fix list
      </span>
      <figcaption className="style-drawing-bar">
        <button
          type="button"
          className="style-drawing-pause"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? "Play animation" : "Pause animation"}
        </button>
        <span className="style-drawing-caption">
          Illustration, not a live review.
        </span>
      </figcaption>
    </div>
  );
}
