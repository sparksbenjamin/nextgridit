"use client";

import { useEffect, useRef, useState } from "react";
import { drawings, type PixelDrawingSpec } from "./drawings";

// Shared style, part 3 (site-alignment 2026-12-30): the small pixel drawing
// with a Pause control, from the products/WAF pages. One engine, one
// draw callback per drawing; the insurance drawing (questionnaire lines in,
// evidence check, proven or fix-list out) is the first.
//
// Behaviour the site's checks require: loads late (only draws when near the
// viewport), stops off screen, stays still for reduced motion, carries a
// real alt text and a visible caption, and the Pause sits within reach.

export type PixelDraw = (
  ctx: CanvasRenderingContext2D,
  frame: number,
  width: number,
  height: number,
) => void;

export function PixelDrawing({
  variant,
  title,
  width = 640,
  height = 360,
  className,
}: {
  variant: string;
  title?: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  // Server components cannot pass a draw function across the client
  // boundary, so the drawing is selected by name inside the client.
  const spec: PixelDrawingSpec | undefined = drawings[variant];
  if (!spec) {
    throw new Error(`unknown PixelDrawing variant: ${variant}`);
  }
  const { draw, alt, caption, frameCount } = spec;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const stillFrameRef = useRef(0);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = stillFrameRef.current;
    let visible = false;
    let raf = 0;
    let last = 0;

    const paint = () => {
      draw(context, frame, canvas.width, canvas.height);
    };

    const loop = (time: number) => {
      raf = 0;
      if (!visible || pausedRef.current || media.matches) return;
      if (time - last >= 1000 / 30) {
        last = time;
        frame = (frame + 1) % frameCount;
        stillFrameRef.current = frame;
        paint();
      }
      raf = requestAnimationFrame(loop);
    };

    const onMotionPreference = () => {
      if (media.matches) {
        // Reduced motion: draw one still frame and stop.
        paint();
      } else if (!raf) {
        raf = requestAnimationFrame(loop);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false;
        if (visible) {
          paint();
          if (!media.matches && !pausedRef.current && !raf) {
            raf = requestAnimationFrame(loop);
          }
        }
      },
      { rootMargin: "120px" },
    );
    observer.observe(canvas);

    if (media.addEventListener) {
      media.addEventListener("change", onMotionPreference);
    }
    if (media.matches) {
      paint();
    }

    return () => {
      observer.disconnect();
      if (media.removeEventListener) {
        media.removeEventListener("change", onMotionPreference);
      }
      if (raf) cancelAnimationFrame(raf);
    };
  }, [draw, frameCount]);

  return (
    <figure className={`style-drawing ${className ?? ""}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={alt}
        width={width}
        height={height}
        title={title}
      />
      <figcaption>
        <button
          type="button"
          className="style-drawing-pause"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? "Play animation" : "Pause animation"}
        </button>
        <span className="style-drawing-caption">{caption}</span>
      </figcaption>
    </figure>
  );
}
