"use client";

import { useEffect, useRef, useState } from "react";

// The "A bridge, not a terminal" cards from Ben's design. Two small
// independent engines: with raw SSH every command gets through; with
// Aegis the key stays at the gateway and a connection opens only for
// an approved command.

const MONO = "ui-monospace, Menlo, Consolas, monospace";
const AGENT = [".....a.....", ".....a.....", ".aaaaaaaaa.", ".a.......a.", "aa.aa.aa.aa", "aa.aa.aa.aa", ".a.......a.", ".a..aaa..a.", ".aaaaaaaaa."];
const HOST = ["aaaaaaaaaaa", "a.a.......a", "aaaaaaaaaaa", "...........", "aaaaaaaaaaa", "a.a.......a", "aaaaaaaaaaa"];
const KEY = [".aaa.......", "aa.aa......", "a...aaaaaaa", "aa.aa...a.a", ".aaa....a.a"];
const CMD = ["a........", ".a.......", "..a......", ".a.......", "a...aaaaa"];
const LIGHTC = ["#17633d", "#5e967d", "#a9c4b0"];

export function AegisSshMcpCards() {
  const rawRef = useRef<HTMLCanvasElement | null>(null);
  const brgRef = useRef<HTMLCanvasElement | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const onStill = () => {
      pausedRef.current = still.matches;
      queueMicrotask(() => setPaused(still.matches));
    };
    onStill();
    still.addEventListener("change", onStill);

    const s = {
      d: 1,
      seen: new Set<Element>(),
      raf: 0,
      last: 0,
      raw: { next: 0, items: [] as { x: number; bad: boolean }[] },
      brg: { p: 0, ok: true, hits: [] as number[], done: false },
      bits: [] as { x: number; y: number; vx: number; vy: number; age: number }[],
    };

    const sprite = (c: CanvasRenderingContext2D, m: string[], x: number, y: number, u: number, fill: string) => {
      c.fillStyle = fill;
      const x0 = Math.round(x - (m[0].length * u) / 2);
      const y0 = Math.round(y - (m.length * u) / 2);
      m.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) if (row[i] === "a") c.fillRect(x0 + i * u, y0 + j * u, u, u);
      });
    };
    const ease = (v: number) => {
      const q = Math.max(0, Math.min(1, v));
      return q * q * (3 - 2 * q);
    };

    const step = (dt: number) => {
      const r = s.raw;
      const W = (rawRef.current && rawRef.current.clientWidth) || 500;
      r.next -= dt;
      if (r.next <= 0) {
        r.items.push({ x: 64, bad: Math.random() < 0.45 });
        r.next = 0.55 + Math.random() * 0.4;
      }
      r.items.forEach((it) => {
        it.x += 120 * dt;
      });
      r.items = r.items.filter((it) => it.x < W - 50);
      const b = s.brg;
      const G = ((brgRef.current && brgRef.current.clientWidth) || 500) * 0.5;
      b.p += dt;
      b.hits = b.hits.map((a) => a + dt).filter((a) => a < 0.8);
      if (!b.ok && !b.done && b.p >= 1.1) {
        b.done = true;
        b.hits.push(0);
        for (let j = 0; j < 26; j++) {
          const a = Math.PI + (Math.random() - 0.5) * 2.8;
          const v = 30 + Math.random() * 110;
          s.bits.push({
            x: G - 18 + (Math.random() - 0.5) * 20,
            y: 65 + (Math.random() - 0.5) * 20,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            age: 0,
          });
        }
      }
      if (b.p > (b.ok ? 3.4 : 2.1)) {
        b.p = 0;
        b.done = false;
        b.ok = Math.random() < 0.6;
      }
      s.bits.forEach((bt) => {
        bt.age += dt;
        bt.x += bt.vx * dt;
        bt.y += bt.vy * dt;
      });
      for (let i = s.bits.length - 1; i >= 0; i--) if (s.bits[i].age > 0.6) s.bits.splice(i, 1);
    };

    const draw = (all: boolean) => {
      const ctx = (el: HTMLCanvasElement | null) => {
        if (!el || el.width === 0 || (!all && !s.seen.has(el))) return null;
        const c = el.getContext("2d");
        if (!c) return null;
        c.setTransform(s.d, 0, 0, s.d, 0, 0);
        c.clearRect(0, 0, el.clientWidth, el.clientHeight);
        return c;
      };
      { const c = ctx(rawRef.current);
      if (c) {
        const W = rawRef.current!.clientWidth;
        const y = 65;
        sprite(c, AGENT, 20, y, 3, "#14231c");
        sprite(c, KEY, 20, y + 34, 3, "#b8481f");
        c.fillStyle = "#c4532b";
        c.fillRect(48, y - 15, W - 96, 2);
        c.fillRect(48, y + 13, W - 96, 2);
        s.raw.items.forEach((it) => sprite(c, CMD, it.x, y, 3, it.bad ? "#c4532b" : "#14231c"));
        sprite(c, HOST, W - 20, y, 3, "#14231c");
      } }
      { const c = ctx(brgRef.current);
      if (c) {
        const W = brgRef.current!.clientWidth;
        const g = W * 0.5;
        const y = 65;
        const m = s.brg;
        sprite(c, AGENT, 20, y, 3, "#14231c");
        sprite(c, HOST, W - 20, y, 3, "#14231c");
        sprite(c, KEY, g, y + 52, 3, "#17633d");
        c.fillStyle = "#a3b8a2";
        for (let x = 48; x < W - 46; x += 11) if (Math.abs(x - g) > 18) c.fillRect(x, y - 1, 3, 3);
        const go = m.p < 1.1 ? 48 + (g - 74) * (m.p / 1.1) : g - 26 + (W - 60 - g + 26) * Math.min(1, (m.p - 1.1) / 1.3);
        const open = m.ok ? ease((m.p - 1.1) / 0.3) * (1 - ease((m.p - 2.6) / 0.3)) : 0;
        if (open > 0) {
          c.globalAlpha = open;
          c.fillStyle = "#17633d";
          c.fillRect(g + 18, y - 15, W - 66 - g, 2);
          c.fillRect(g + 18, y + 13, W - 66 - g, 2);
          c.globalAlpha = 1;
        }
        // the gate wall
        for (let r = 0; r < 11; r++)
          for (let k = -1; k <= 1; k++) {
            const dy = (r - 5) * 7.5;
            const gap = m.ok
              ? 18 * Math.max(0, Math.min(1, 1.8 * (1 - Math.abs(go - g) / 58)))
              : 0;
            if (Math.abs(dy) < gap) continue;
            let f = 0;
            m.hits.forEach((h) => {
              const w = 14 + 80 * h;
              if (Math.abs(dy) < w) f = Math.max(f, (1 - (Math.abs(dy) / w) * 0.5) * (1 - h / 0.8));
            });
            const z = 5 + f * 1.5;
            c.fillStyle = LIGHTC[k + 1];
            c.fillRect(g + k * 7.5 - z / 2, y + dy - z / 2, z, z);
            if (f > 0.03) {
              c.fillStyle = `rgba(255,146,106,${f})`;
              c.fillRect(g + k * 7.5 - z / 2, y + dy - z / 2, z, z);
            }
          }
        if (m.p < 1.1 || (m.ok && m.p < 2.4)) sprite(c, CMD, go, y, 3, m.ok ? "#17633d" : "#c4532b");
        s.bits.forEach((bt) => {
          c.fillStyle = `rgba(196,83,43,${1 - bt.age / 0.6})`;
          c.fillRect(bt.x, bt.y, 4, 4);
        });
      } }
    };

    const tick = (n: number) => {
      s.raf = 0;
      if (pausedRef.current || document.hidden || !s.seen.size) return;
      if (s.last) step(Math.min((n - s.last) / 1000, 0.05));
      s.last = n;
      draw(false);
      s.raf = requestAnimationFrame(tick);
    };
    const go = () => {
      if (!s.raf && !pausedRef.current && !document.hidden && s.seen.size) {
        s.last = 0;
        s.raf = requestAnimationFrame(tick);
      }
    };
    resumeRef.current = go;

    const onVis = () => go();
    document.addEventListener("visibilitychange", onVis);
    const fit = () => {
      s.d = Math.min(window.devicePixelRatio || 1, 2);
      for (const el of [rawRef.current, brgRef.current]) {
        if (!el) continue;
        const w = Math.round(el.clientWidth * s.d);
        const h = Math.round(el.clientHeight * s.d);
        if (el.width !== w || el.height !== h) {
          el.width = w;
          el.height = h;
        }
      }
    };
    fit();
    for (let k = 0; k < 1530; k++) step(0.03);
    const ro = new ResizeObserver(() => {
      fit();
      draw(true);
    });
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? s.seen.add(e.target) : s.seen.delete(e.target)));
      go();
    });
    for (const el of [rawRef.current, brgRef.current]) {
      if (el) {
        ro.observe(el);
        io.observe(el);
      }
    }
    draw(true);
    return () => {
      cancelAnimationFrame(s.raf);
      ro.disconnect();
      io.disconnect();
      still.removeEventListener("change", onStill);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const resumeRef = useRef<null | (() => void)>(null);
  useEffect(() => {
    pausedRef.current = paused;
    resumeRef.current?.();
  }, [paused]);

  return (
    <section className="sshmcp-cards-section">
      <div className="sshmcp-section-inner">
        <div className="sshmcp-bridge-head">
          <h2>
            A bridge,{" "}
            <br /> not a terminal
          </h2>
          <p>
            You could give the agent SSH access and hope it behaves. Or you could give it one narrow tool that only runs what you&rsquo;ve approved.
          </p>
        </div>
        <div className="sshmcp-cards">
          <div className="sshmcp-card sshmcp-card-raw">
            <h3>Hand over SSH</h3>
            <canvas
              ref={rawRef}
              role="img"
              aria-label="With raw SSH: an agent holding a key, with an always-open connection to the host. Every command gets through."
              style={{ display: "block", width: "100%", height: 130, marginTop: 12 }}
            />
            <p>The agent holds the key. The session stays open, and everything it types gets through.</p>
          </div>
          <div className="sshmcp-card sshmcp-card-brg">
            <div className="sshmcp-card-top">
              <h3>Use Aegis</h3>
              <button
                type="button"
                className="sshmcp-pause"
                aria-label={paused ? "Play animation" : "Pause animation"}
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? "Play" : "Pause"}
              </button>
            </div>
            <canvas
              ref={brgRef}
              role="img"
              aria-label="With Aegis: the key stays with the gateway. A connection to the host opens only for each approved command, then closes. Refused commands break up at the gate."
              style={{ display: "block", width: "100%", height: 130, marginTop: 12, fontFamily: `${MONO}` }}
            />
            <p>Aegis holds the key. A session opens for one approved command, then closes.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
