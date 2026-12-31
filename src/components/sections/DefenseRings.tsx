"use client";

import { useEffect, useRef, useState } from "react";

// Homepage defense rings (2026-12-30): Ben's approved design
// (brand/mockups/defense-rings-v2-pixel-2026-12-30.html) ported to React,
// replacing NetworkGlobe. Four rotating dot-matrix rings — Perimeter,
// Identity, Devices, Data — around a pixel padlock; pixel attackers drift
// in and break up against a ring. The engine only spawns attackers whose
// straight inward path meets ring material: an attacker never lands in an
// opening and never reaches the lock. The design's Spin and Attacks sliders
// are dropped (mockup-only); Pause stays. Attackers draw larger on small
// screens so they stay legible on a phone. A static SVG fallback shows
// without JavaScript and for reduced motion; the animation stops offscreen
// and in hidden tabs; the canvas is square and sized before draw so nothing
// shifts.

const TAU = Math.PI * 2;
const D = TAU / 360;

type Ring = {
  n: string;
  r: number;
  w: number;
  g: number;
  a: number;
  rgb: string;
  dots: [number, number, number][];
};

const RINGS: Ring[] = [
  { n: "Perimeter", r: 0.8, w: 0.14, g: 46 * D, a: -0.9, rgb: "94,150,125", dots: [] },
  { n: "Identity", r: 0.635, w: -0.19, g: 58 * D, a: 2.3, rgb: "127,186,157", dots: [] },
  { n: "Devices", r: 0.47, w: 0.25, g: 72 * D, a: 0.7, rgb: "166,210,182", dots: [] },
  { n: "Data", r: 0.31, w: -0.32, g: 96 * D, a: 4.1, rgb: "201,223,156", dots: [] },
];

const FOES = [
  [
    "a.......a",
    ".a.aaa.a.",
    "..aaaaa..",
    "aa.aaa.aa",
    "..aaaaa..",
    "aaaaaaaaa",
    "..aaaaa..",
    ".a.a.a.a.",
  ],
  [
    "....a....",
    ".a.aaa.a.",
    "..aaaaa..",
    ".aa.a.aa.",
    "aaaaaaaaa",
    ".aaaaaaa.",
    "..aaaaa..",
    ".a.aaa.a.",
    "....a....",
  ],
  [
    "aaaaaaaaaaa",
    "a.aaaaaaa.a",
    "aa.aaaaa.aa",
    "aaa.aaa.aaa",
    "aaaa...aaaa",
    "aaaaaaaaaaa",
    "aaaaaaaaaaa",
  ],
];

const LOCK = [
  "...aaaaa...",
  "..aa...aa..",
  "..a.....a..",
  "..a.....a..",
  "aaaaaaaaaaa",
  "aaaaaaaaaaa",
  "aaaa...aaaa",
  "aaaa...aaaa",
  "aaaaa.aaaaa",
  "aaaaa.aaaaa",
  "aaaaaaaaaaa",
  "aaaaaaaaaaa",
];

const T = 0.066;
const FAR = 1.5;
const REACH = 0.045;
const STEP = 0.0245;

// Each ring is three rows of square dots, in blocks of six.
for (const r of RINGS) {
  const n = Math.round((TAU * r.r) / STEP / 7) * 7;
  for (let i = 0; i < n; i++) {
    if (i % 7 === 6) continue;
    const a = ((i + 0.5) * TAU) / n;
    if (a < r.g / 2 || a > TAU - r.g / 2) continue;
    for (const row of [1, 0, -1]) r.dots.push([a, r.r + row * STEP, row]);
  }
}

type Shot = {
  sx: number;
  sy: number;
  vx: number;
  vy: number;
  x: number;
  y: number;
  dt: number;
  i: number;
  age: number;
  out: boolean;
  k: number;
  life: number;
};

export function DefenseRings() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [focus, setFocus] = useState(-1);
  const pausedRef = useRef(false);
  const focusRef = useRef(-1);
  const resumeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    focusRef.current = focus;
  }, [focus]);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const onStill = () => setReduced(still.matches);
    onStill();
    still.addEventListener("change", onStill);
    return () => still.removeEventListener("change", onStill);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const c = cv.getContext("2d");
    if (!c) return;

    const mod = (x: number) => ((x % TAU) + TAU) % TAU;
    const off = (x: number, y: number) =>
      Math.abs((((x - y) % TAU) + TAU * 1.5) % TAU - Math.PI);

    let t = 0;
    let next = 0.2;
    let W = 0;
    let last = 0;
    let raf = 0;
    let seen = true;
    let shots: Shot[] = [];
    let hits: { i: number; a: number; age: number }[] = [];
    let bits: { x: number; y: number; vx: number; vy: number; age: number }[] = [];
    const spin = 1;
    const rate = 1;

    // Follow a straight path inward and find which ring it will really
    // meet. Returns null unless the path hits ring material — an attacker
    // never lands in an opening and never reaches the lock.
    const plan = () => {
      const V = 0.34 + Math.random() * 0.26;
      const wait = Math.random() * 5;
      const q = Math.random() * TAU;
      const b = (Math.random() - 0.5) * 0.34;
      const sx = Math.cos(q) * FAR - Math.sin(q) * b;
      const sy = Math.sin(q) * FAR + Math.cos(q) * b;
      const vx = -Math.cos(q) * V;
      const vy = -Math.sin(q) * V;
      for (let i = 0; i < RINGS.length; i++) {
        const e = RINGS[i].r + T / 2 + REACH;
        const dt = (FAR - Math.sqrt(Math.max(0, e * e - b * b))) / V;
        const x = sx + vx * dt;
        const y = sy + vy * dt;
        const m = off(Math.atan2(y, x), RINGS[i].a + RINGS[i].w * spin * (dt + wait));
        const h = RINGS[i].g / 2;
        if (m > h + 0.1) return { sx, sy, vx, vy, x, y, dt, i, age: -wait };
        if (m > h - 0.08 / RINGS[i].r) return null;
      }
      return null;
    };

    const spawn = () => {
      const u = Math.random();
      const want = u < 0.4 ? 0 : u < 0.7 ? 1 : u < 0.88 ? 2 : 3;
      let best: ReturnType<typeof plan> = null;
      let bestI = -1;
      for (let k = 0; k < 4000; k++) {
        const p = plan();
        if (!p) continue;
        if (p.i === want) {
          best = p;
          bestI = p.i;
          break;
        }
        if (!best || (p.i < want && p.i > bestI)) {
          best = p;
          bestI = p.i;
        }
      }
      if (best)
        shots.push({ ...best, out: false, k: Math.floor(Math.random() * FOES.length), life: 0.3 });
    };

    const step = (dt: number) => {
      t += dt;
      for (const r of RINGS) r.a += r.w * spin * dt;
      next -= dt * rate;
      if (next <= 0) {
        spawn();
        next = 0.6 + Math.random() * 0.5;
      }
      for (const s of shots) {
        s.age += dt;
        if (!s.out && s.age >= s.dt) {
          const L = Math.hypot(s.x, s.y);
          const nx = s.x / L;
          const ny = s.y / L;
          const d = s.vx * nx + s.vy * ny;
          const k = (Math.random() - 0.5) * 0.4;
          const vx = s.vx - 2 * d * nx - ny * k;
          const vy = s.vy - 2 * d * ny + nx * k;
          const z = Math.hypot(vx, vy);
          s.life = 0.3;
          const v = (s.i ? 0.05 : 0.16) / s.life;
          s.out = true;
          s.vx = (vx / z) * v;
          s.vy = (vy / z) * v;
          s.age -= s.dt;
          const a = Math.atan2(s.y, s.x);
          hits.push({ i: s.i, a: a - RINGS[s.i].a, age: 0 });
          for (let j = 0; j < 9; j++) {
            const f = a + (Math.random() - 0.5) * 2.6;
            const q = 0.12 + Math.random() * 0.36;
            bits.push({ x: s.x, y: s.y, vx: Math.cos(f) * q, vy: Math.sin(f) * q, age: -Math.random() * 0.1 });
          }
        }
      }
      shots = shots.filter((s) => !s.out || s.age < s.life);
      for (const h of hits) h.age += dt;
      hits = hits.filter((h) => h.age < 0.8);
      for (const b of bits) {
        b.age += dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      bits = bits.filter((b) => b.age < 0.55);
    };

    const sprite = (m: string[], x: number, y: number, u: number, f: string) => {
      // Whole-pixel cells keep the edges crisp.
      c.fillStyle = f;
      const x0 = Math.round(x - (m[0].length * u) / 2);
      const y0 = Math.round(y - (m.length * u) / 2);
      m.forEach((l, j) => {
        for (let i = 0; i < l.length; i++)
          if (l[i] === "a") c.fillRect(x0 + i * u, y0 + j * u, u, u);
      });
    };

    const draw = () => {
      if (!W) return;
      const N = cv.width;
      const k = N / 2;
      const s = 0.0155 * k;
      c.clearRect(0, 0, N, N);
      const g = c.createRadialGradient(k * 0.8, k * 0.72, 0, k, k, k * 0.96);
      g.addColorStop(0, "#1a4a3d");
      g.addColorStop(0.6, "#12342c");
      g.addColorStop(1, "#0c241f");
      c.fillStyle = g;
      c.beginPath();
      c.arc(k, k, k * 0.94, 0, TAU);
      c.fill();
      c.strokeStyle = "rgba(166,207,181,.26)";
      c.lineWidth = Math.max(1, k * 0.003);
      c.stroke();
      RINGS.forEach((r, i) => {
        const al = focusRef.current < 0 || focusRef.current === i ? 1 : 0.28;
        const hot = hits.filter((h) => h.i === i);
        const lv = [0.42, 0.68, 0.98].map((v) => `rgba(${r.rgb},${v * al})`);
        for (const [a, d, row] of r.dots) {
          let f = 0;
          for (const h of hot) {
            const w = 0.1 + 0.55 * h.age;
            const q = off(a, h.a);
            if (q < w) f = Math.max(f, (1 - (q / w) * 0.5) * (1 - h.age / 0.8));
          }
          const x = k + Math.cos(a + r.a) * d * k;
          const y = k + Math.sin(a + r.a) * d * k;
          const z = s * (1 + f * 0.35);
          c.fillStyle = lv[row + 1];
          c.fillRect(x - z / 2, y - z / 2, z, z);
          if (f > 0.03) {
            c.fillStyle = `rgba(240,250,214,${f})`;
            c.fillRect(x - z / 2, y - z / 2, z, z);
          }
        }
      });
      const p = (t * 0.45) % 1;
      c.strokeStyle = `rgba(201,223,156,${0.45 * (1 - p)})`;
      c.beginPath();
      c.arc(k, k, k * (0.13 + 0.09 * p), 0, TAU);
      c.stroke();
      sprite(LOCK, k, k, Math.max(1, Math.round(k * 0.0145)), "#dcebb6");
      // Attackers draw larger on small screens so they stay legible on a
      // phone (brief change, 2026-12-30).
      const u = Math.max(1, Math.round(k * (W < 480 ? 0.0125 : 0.0085)));
      for (const o of shots) {
        if (o.age < 0) continue;
        const x = (o.out ? o.x : o.sx) + o.vx * o.age;
        const y = (o.out ? o.y : o.sy) + o.vy * o.age;
        const al = o.out
          ? 1 - o.age / o.life
          : Math.min(1, Math.max(0, (1 - Math.max(Math.abs(x), Math.abs(y))) * 7));
        if (al > 0)
          sprite(FOES[o.k], k + x * k, k + y * k, u, `rgba(255,146,106,${al})`);
      }
      for (const b of bits)
        if (b.age > 0) {
          c.fillStyle = `rgba(255,178,140,${1 - b.age / 0.55})`;
          c.fillRect(k + b.x * k, k + b.y * k, u * 1.3, u * 1.3);
        }
      cv.dataset.ready = "true";
    };

    const tick = (n: number) => {
      raf = 0;
      if (pausedRef.current || !seen || document.hidden) {
        last = 0;
        return;
      }
      if (last) step(Math.min((n - last) / 1000, 0.05));
      last = n;
      draw();
      raf = requestAnimationFrame(tick);
    };
    const go = () => {
      if (!raf && !pausedRef.current && !document.hidden && seen)
        raf = requestAnimationFrame(tick);
    };
    resumeRef.current = go;
    const onVis = () => go();
    document.addEventListener("visibilitychange", onVis);

    const ro = new ResizeObserver(() => {
      W = cv.clientWidth;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * ratio);
      cv.height = Math.round(W * ratio);
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    });
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) go();
    });
    io.observe(cv);
    for (let i = 0; i < 300; i++) step(0.03);
    draw();
    go();

    return () => {
      resumeRef.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reduced]);

  // Unpausing (or returning from reduced motion) must restart the loop —
  // nothing else calls go() on a state change.
  useEffect(() => {
    if (!paused && !reduced) resumeRef.current?.();
  }, [paused, reduced]);

  return (
    <div className="defense-rings" data-motion={reduced || paused ? "static" : "playing"}>
      <div className="defense-rings-scene">
        {!reduced && (
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="Four rotating rings of dots around a padlock. Small pixel attackers break up against different rings."
          />
        )}
        {/* A complete static rings image is present before JavaScript and
            for reduced motion. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/defense-rings.svg"
          width="800"
          height="800"
          alt="Four concentric rings of dots around a padlock, each ring with its own opening. Perimeter, Identity, Devices, Data."
        />
      </div>
      <ul className="defense-rings-layers" aria-label="Defense layers">
        {RINGS.map((r, i) => (
          <li key={r.n}>
            <button
              type="button"
              onPointerEnter={() => setFocus(i)}
              onPointerLeave={() => setFocus(-1)}
              onFocus={() => setFocus(i)}
              onBlur={() => setFocus(-1)}
              style={{ ["--c" as string]: `rgb(${r.rgb})` }}
            >
              <i aria-hidden="true" />
              {r.n}
            </button>
          </li>
        ))}
      </ul>
      <div className="defense-rings-caption">
        <p>
          If one layer misses, the next one is already there.
          <small>Illustration, not live attack data</small>
        </p>
        <button
          type="button"
          className="defense-rings-pause"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? "Play animation" : "Pause animation"}
        >
          {paused ? "Play" : "Pause"}
        </button>
      </div>
    </div>
  );
}
