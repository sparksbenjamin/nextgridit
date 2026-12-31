"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

// Products page redesign (2026-12-30), ported from Ben's approved design
// (brand/mockups/products-page-2026-12-30.dc.html — a design-tool file, not
// shipped) with Content's changes 1-8 applied:
//   1. fourth map lane is Aegis DNS (in development, never DNS Blocking)
//   2. agent section: WAF available today + Aegis DNS in development
//   3. present-tense agent claim covers the WAF only
//   4. DNS Blocking is a plain free-tool card — no agent anywhere
//   5. Exploit Detections is off the page (one line to /labs/)
//   6. hero second button "Have us set it up" → /contact/#brief
//   7. a pause control is reachable near every animated group
//   8. Aegis DNS appears in map, agent section and "Still in development"
// One shared pause state; reduced motion starts still; drawings stop
// offscreen and in hidden tabs; every canvas carries a text alternative.

type Lane = {
  tool: string;
  role: string;
  dest: string;
  dev?: boolean;
  gate: string;
  agent: string;
  rule: string;
  log: string;
  link: string;
  href: string;
};

const LANES: Lane[] = [
  {
    tool: "Aegis WAF",
    role: "What gets in",
    dest: "Your application",
    gate: "Aegis WAF",
    agent: "An AI agent can run this gate, within limits the tool enforces.",
    rule: "the Core Rule Set and each app’s policy",
    log: "request disposition per application",
    link: "Explore Aegis WAF",
    href: "/products/aegis-waf/",
  },
  {
    tool: "Aegis SSH-MCP",
    role: "Limits the agent",
    dest: "Your Linux host",
    gate: "Aegis SSH-MCP",
    agent: "Keeps the AI agent to a fixed set of commands.",
    rule: "the host’s rule profile",
    log: "structured audit log line",
    link: "Explore Aegis SSH-MCP",
    href: "/products/aegis-ssh-mcp/",
  },
  {
    tool: "Aegis API-MCP",
    role: "Limits the agent",
    dest: "The upstream API",
    gate: "Aegis API-MCP",
    agent: "Keeps the AI agent to the endpoints you pick.",
    rule: "configured routes and methods",
    log: "request record on the server",
    link: "Explore Aegis API-MCP",
    href: "/products/aegis-api-mcp/",
  },
  {
    tool: "Aegis DNS",
    role: "What queries out",
    dest: "Your resolver",
    dev: true,
    gate: "Aegis DNS (in development)",
    agent:
      "An AI agent can drive its REST API and MCP server, inside scoped credentials — in development, with no supported release yet.",
    rule: "policy snapshots, scoped to a client or the source network",
    log: "a verifiable audit chain",
    link: "See development status",
    href: "/products/aegis-dns/",
  },
];

const BUG = [
  "a.......a",
  ".a.aaa.a.",
  "..aaaaa..",
  "aa.aaa.aa",
  "..aaaaa..",
  "aaaaaaaaa",
  "..aaaaa..",
  ".a.a.a.a.",
];
const PAGE = [
  "aaaaaaaaa",
  "a.a.....a",
  "aaaaaaaaa",
  "a.......a",
  "a.aaaaa.a",
  "a.......a",
  "aaaaaaaaa",
];
const CMD = ["a........", ".a.......", "..a......", ".a.......", "a...aaaaa"];
const GLOBE = [
  "..aaaaa..",
  ".a..a..a.",
  "aaaaaaaaa",
  "a...a...a",
  "aaaaaaaaa",
  ".a..a..a.",
  "..aaaaa..",
];
const GOOD = [
  PAGE,
  CMD,
  [
    "..aa.aa..",
    ".a.....a.",
    ".a.....a.",
    "a.......a",
    ".a.....a.",
    ".a.....a.",
    "..aa.aa..",
  ],
  GLOBE,
];
const AGENT = [
  ".....a.....",
  ".....a.....",
  ".aaaaaaaaa.",
  ".a.......a.",
  "aa.aa.aa.aa",
  "aa.aa.aa.aa",
  ".a.......a.",
  ".a..aaa..a.",
  ".aaaaaaaaa.",
];
const PERSON = [
  "....aaa....",
  "...aaaaa...",
  "...aaaaa...",
  "....aaa....",
  "...........",
  "..aaaaaaa..",
  ".aaaaaaaaa.",
  ".aaaaaaaaa.",
];
const LAPTOP = [
  ".aaaaaaaaa.",
  ".a.......a.",
  ".a.......a.",
  ".a.......a.",
  ".aaaaaaaaa.",
  "...........",
  "aaaaaaaaaaa",
];
const APP = [
  "aaaaaaaaaaa",
  "a.........a",
  "aaaaaaaaaaa",
  "a.........a",
  "a.aaa.aaa.a",
  "a.aaa.aaa.a",
  "a.........a",
  "aaaaaaaaaaa",
];
const END = [
  APP,
  [
    "aaaaaaaaaaa",
    "a.a.......a",
    "aaaaaaaaaaa",
    "...........",
    "aaaaaaaaaaa",
    "a.a.......a",
    "aaaaaaaaaaa",
  ],
  [
    "aaa.....aaa",
    "a.a.....a.a",
    "aaaaaaaaaaa",
    ".....a.....",
    "....aaa....",
    "....a.a....",
    "....aaa....",
  ],
  [
    ".........aa",
    "........aa.",
    ".......aa..",
    "aa....aa...",
    ".aa..aa....",
    "..aaaa.....",
    "...aa......",
  ],
];
const LIGHT = ["#17633d", "#5e967d", "#a9c4b0"];

type Item = { x: number; ok: boolean; dead?: boolean };
type Bits = { x: number; y: number; vx: number; vy: number; age: number };

export function ProductsRedesign() {
  const [lane, setLane] = useState(0);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const laneRef = useRef(0);
  const cv = useRef<Record<string, HTMLCanvasElement | null>>({});

  const register = useCallback((k: string) => {
    return (el: HTMLCanvasElement | null) => {
      cv.current[k] = el;
    };
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    laneRef.current = lane;
  }, [lane]);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const onStill = () => setPaused(still.matches);
    still.addEventListener("change", onStill);

    const w = (k: string) =>
      (cv.current[k] && cv.current[k]!.clientWidth) || 500;

    let t = 0;
    const lanes = [0, 1, 2, 3].map(() => ({
      next: 0,
      items: [] as Item[],
      hits: [] as number[],
      glow: 0,
      log: [] as boolean[],
    }));
    const waf = {
      next: 0,
      items: [] as { x: number; stop: number; app: number; dead?: boolean }[],
      hits: [[], [], [], []] as number[][],
      glow: [0, 0, 0],
    };
    const ssh = {
      p: 0,
      ok: true,
      lines: [] as { ok: boolean; bars: number[]; age: number }[],
      hits: [] as number[],
      done: false,
    };
    const dns = { next: 0, items: [] as Item[], hits: [] as number[] };
    const bits: Record<string, Bits[]> = { map: [], waf: [], ssh: [], dns: [] };
    const seen = new Set<Element>();
    let d = Math.min(window.devicePixelRatio || 1, 2);
    let raf = 0;
    let last = 0;

    const ease = (v: number) => {
      const q = Math.max(0, Math.min(1, v));
      return q * q * (3 - 2 * q);
    };
    const mapY = (n: number, x: number) => {
      const row = n * 118 + 70;
      return n === 1 || n === 2
        ? 247 + (row - 247) * ease((x / w("map") - 0.15) / 0.17)
        : row;
    };
    const wafY = (app: number, x: number) =>
      110 + (app - 1) * 62 * ease((x / w("waf") - 0.4) / 0.18);
    const burst = (k: string, x: number, y: number) => {
      for (let j = 0; j < 14; j++) {
        const a = Math.PI + (Math.random() - 0.5) * 2.6;
        const v = 25 + Math.random() * 75;
        bits[k].push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          age: 0,
        });
      }
    };
    const step = (dt: number) => {
      t += dt;
      const old = (list: number[], max: number) =>
        list.map((a) => a + dt).filter((a) => a < max);
      Object.keys(bits).forEach((k) => {
        bits[k].forEach((b) => {
          b.age += dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        });
        bits[k] = bits[k].filter((b) => b.age < 0.6);
      });
      const W = w("map");
      const gx = W * (W < 480 ? 0.76 : 0.64);
      lanes.forEach((l, n) => {
        l.next -= dt;
        if (l.next <= 0) {
          l.items.push({ x: 40, ok: Math.random() < 0.62 });
          l.next = 1.8 + Math.random() * 1.5;
        }
        l.items.forEach((s) => {
          const was = s.x;
          s.x += Math.max(66, W * 0.15) * dt;
          if (!s.ok && was < gx - 26 && s.x >= gx - 26) {
            s.dead = true;
            l.hits.push(0);
            l.log.push(false);
            burst("map", gx - 18, mapY(n, gx));
          }
          if (s.ok && was < gx && s.x >= gx) l.log.push(true);
          if (s.x > W - 54) {
            s.dead = true;
            l.glow = 1;
          }
        });
        l.items = l.items.filter((s) => !s.dead);
        l.hits = old(l.hits, 0.8);
        l.glow = Math.max(0, l.glow - dt * 1.4);
        if (l.log.length > 60) l.log.shift();
      });
      const f = waf;
      const V = w("waf");
      const g1 = V * 0.34;
      const g2 = V * 0.68;
      f.next -= dt;
      if (f.next <= 0) {
        const u = Math.random();
        f.items.push({
          x: -14,
          app: Math.floor(Math.random() * 3),
          stop: u < 0.3 ? 1 : u < 0.45 ? 2 : 0,
        });
        f.next = 0.8 + Math.random() * 0.5;
      }
      f.items.forEach((s) => {
        const was = s.x;
        const at = s.stop === 1 ? g1 - 24 : g2 - 24;
        s.x += Math.max(70, V * 0.15) * dt;
        if (s.stop && was < at && s.x >= at) {
          s.dead = true;
          f.hits[s.stop === 1 ? 0 : s.app + 1].push(0);
          burst("waf", at + 8, wafY(s.app, at));
        }
        if (s.x > V - 52) {
          s.dead = true;
          f.glow[s.app] = 1;
        }
      });
      f.items = f.items.filter((s) => !s.dead);
      f.hits = f.hits.map((h) => old(h, 0.8));
      f.glow = f.glow.map((g) => Math.max(0, g - dt * 1.4));
      const h = ssh;
      h.p += dt;
      h.hits = old(h.hits, 0.8);
      if (!h.done && h.p >= 1.3) {
        h.done = true;
        h.lines.unshift({
          ok: h.ok,
          bars: [
            26 + Math.random() * 24,
            50 + Math.random() * 80,
            24 + Math.random() * 40,
          ],
          age: 0,
        });
        h.lines.length = Math.min(h.lines.length, 4);
        if (!h.ok) {
          h.hits.push(0);
          burst("ssh", w("ssh") * 0.44 - 18, 60);
        }
      }
      h.lines.forEach((l) => {
        l.age += dt;
      });
      if (h.p > (h.ok ? 4.4 : 2.4)) {
        h.p = 0;
        h.done = false;
        h.ok = Math.random() < 0.68;
      }
      const q = dns;
      const D = w("dns");
      const dx = D * 0.5 - 30;
      q.next -= dt;
      if (q.next <= 0) {
        q.items.push({ x: -12, ok: Math.random() < 0.6 });
        q.next = 1.5 + Math.random() * 0.9;
      }
      q.items.forEach((s) => {
        const was = s.x;
        s.x += Math.max(60, D * 0.2) * dt;
        if (!s.ok && was < dx - 12 && s.x >= dx - 12) {
          s.dead = true;
          q.hits.push(0);
          burst("dns", dx - 6, 112);
        }
        if (s.x > D + 14) s.dead = true;
      });
      q.items = q.items.filter((s) => !s.dead);
      q.hits = old(q.hits, 0.8);
    };

    const ctx = (k: string, all: boolean) => {
      const el = cv.current[k];
      if (!el || !el.width || (!all && !seen.has(el))) return null;
      const c = el.getContext("2d");
      if (!c) return null;
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, el.clientWidth, el.clientHeight);
      return c;
    };
    const sprite = (
      c: CanvasRenderingContext2D,
      m: string[],
      x: number,
      y: number,
      u: number,
      fill: string,
    ) => {
      c.fillStyle = fill;
      const x0 = Math.round(x - (m[0].length * u) / 2);
      const y0 = Math.round(y - (m.length * u) / 2);
      m.forEach((row, j) => {
        for (let i = 0; i < row.length; i++)
          if (row[i] === "a") c.fillRect(x0 + i * u, y0 + j * u, u, u);
      });
    };
    const gate = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      rows: number,
      passing: { x: number }[],
      hits: number[],
      cols: string[],
      flash: string,
    ) => {
      let open = 0;
      passing.forEach((s) => {
        open = Math.max(open, 1 - Math.abs(s.x - x) / 58);
      });
      open = Math.min(1, open * 1.8);
      for (let r = 0; r < rows; r++)
        for (let k = -1; k <= 1; k++) {
          const dy = (r - (rows - 1) / 2) * 7.5;
          if (Math.abs(dy) < 18 * open) continue;
          let fl = 0;
          hits.forEach((hh) => {
            const wd = 14 + 70 * hh;
            if (Math.abs(dy) < wd)
              fl = Math.max(
                fl,
                (1 - (Math.abs(dy) / wd) * 0.5) * (1 - hh / 0.8),
              );
          });
          const z = 5 + fl * 1.5;
          c.fillStyle = cols[k + 1];
          c.fillRect(x + k * 7.5 - z / 2, y + dy - z / 2, z, z);
          if (fl > 0.03) {
            c.fillStyle = `rgba(${flash},${fl})`;
            c.fillRect(x + k * 7.5 - z / 2, y + dy - z / 2, z, z);
          }
        }
    };
    const control = (
      c: CanvasRenderingContext2D,
      pts: number[][],
      shift: number,
      rgb: string,
    ) => {
      const p = (t / 4 + shift) % 1;
      const seg: number[] = [];
      let len = 0;
      for (let i = 1; i < pts.length; i++) {
        const dd = Math.hypot(
          pts[i][0] - pts[i - 1][0],
          pts[i][1] - pts[i - 1][1],
        );
        seg.push(dd);
        len += dd;
      }
      c.strokeStyle = `rgb(${rgb})`;
      c.lineWidth = 2;
      c.lineJoin = "round";
      c.beginPath();
      pts.forEach((qq, i) =>
        i ? c.lineTo(qq[0], qq[1]) : c.moveTo(qq[0], qq[1]),
      );
      c.stroke();
      if (p < 0.7) {
        let left = (p / 0.7) * len;
        let i = 0;
        while (i < seg.length - 1 && left > seg[i]) left -= seg[i++];
        const fr = seg[i] ? left / seg[i] : 0;
        const a = pts[i];
        const b = pts[i + 1];
        c.fillStyle = `rgb(${rgb})`;
        c.fillRect(
          a[0] + (b[0] - a[0]) * fr - 5,
          a[1] + (b[1] - a[1]) * fr - 5,
          10,
          10,
        );
      }
    };
    const lit = (shift: number) => {
      const p = (t / 4 + shift) % 1;
      return p > 0.7 && p < 0.9;
    };
    const debris = (
      c: CanvasRenderingContext2D,
      k: string,
      rgb: string,
    ) => {
      bits[k].forEach((b) => {
        c.fillStyle = `rgba(${rgb},${1 - b.age / 0.6})`;
        c.fillRect(b.x, b.y, 4, 4);
      });
    };

    const draw = (all: boolean) => {
      if (!d) return;
      {
      const c = ctx("map", all);
      if (c) {
        const W = w("map");
        const gx = W * (W < 480 ? 0.76 : 0.64);
        const sx = 22;
        (
          [
            [0, 111, 101],
            [3, 347, 394],
          ] as [number, number, number][]
        ).forEach(([n, y, end]) => {
          const pts: number[][] = [];
          for (let k = 0; k <= 16; k++) {
            const x = sx + 26 + (W * 0.3 - sx - 26) * (k / 16);
            pts.push([x, 247 + (y - 247) * ease(k / 16)]);
          }
          pts.push([gx, y], [gx, end]);
          control(c, pts, n ? 0.5 : 0, "201,223,156");
        });
        lanes.forEach((l, n) => {
          const a = n === laneRef.current ? 1 : 0.8;
          c.fillStyle = `rgba(166,207,181,${0.42 * a})`;
          for (let x = sx + 34; x < W - 56; x += 11)
            if (Math.abs(x - gx) > 20)
              c.fillRect(x, mapY(n, x) - 1, 3, 3);
          gate(
            c,
            gx,
            mapY(n, gx),
            8,
            l.items.filter((s) => s.ok),
            l.hits,
            (n === 0 && lit(0)) || (n === 3 && lit(0.5))
              ? ["#f4fbe0", "#f4fbe0", "#f4fbe0"]
              : [
                  `rgba(201,223,156,${a})`,
                  `rgba(150,200,165,${a})`,
                  `rgba(94,150,125,${a})`,
                ],
            "255,236,214",
          );
          sprite(
            c,
            END[n],
            W - 32,
            mapY(n, W),
            3,
            l.glow > 0.02 ? "#e1f2ba" : "#96bea5",
          );
          l.items.forEach((s) => {
            const f = Math.max(
              0,
              Math.min(1, (s.x - sx - 14) / 26, (W - 50 - s.x) / 26),
            );
            sprite(
              c,
              !s.ok && (n === 0 || n === 3) ? BUG : GOOD[n],
              s.x,
              mapY(n, s.x),
              3,
              s.ok ? `rgba(220,235,182,${f})` : `rgba(255,146,106,${f})`,
            );
          });
        });
        sprite(c, PERSON, sx, 70, 3, "#c1d1c8");
        sprite(c, AGENT, sx, 247, 4, "#f1f6ec");
        sprite(c, LAPTOP, sx, 424, 3, "#c1d1c8");
        debris(c, "map", "255,178,140");
      }
      }
      {
      const c = ctx("log", all);
      if (c) {
        lanes[laneRef.current].log
          .slice(-Math.floor(w("log") / 18))
          .forEach((ok, k) => {
            if (ok) {
              c.fillStyle = "#c9df9c";
              c.fillRect(k * 18, 1, 11, 11);
            } else {
              c.strokeStyle = "#ff926a";
              c.lineWidth = 2;
              c.strokeRect(k * 18 + 1, 2, 9, 9);
            }
          });
      }
      }
      {
      const c = ctx("waf", all);
      if (c) {
        const W = w("waf");
        const g1 = W * 0.34;
        const g2 = W * 0.68;
        const f = waf;
        c.fillStyle = "#a3b8a2";
        for (let p = 0; p < 3; p++)
          for (let x = 0; x < W - 54; x += 11) {
            if (p !== 1 && x < W * 0.41) continue;
            if (Math.abs(x - g1) > 18 && Math.abs(x - g2) > 18)
              c.fillRect(x, wafY(p, x) - 1, 3, 3);
          }
        gate(
          c,
          g1,
          110,
          23,
          f.items.filter((s) => s.stop !== 1),
          f.hits[0],
          LIGHT,
          "255,146,106",
        );
        sprite(c, AGENT, 18, 238, 3, "#14231c");
        control(c, [[42, 238], [g2, 238], [g2, 200]], 0.25, "23,99,61");
        for (let p = 0; p < 3; p++) {
          const y = wafY(p, W);
          gate(
            c,
            g2,
            y,
            6,
            f.items.filter((s) => s.app === p && !s.stop),
            f.hits[p + 1],
            lit(0.25) ? ["#2fa566", "#2fa566", "#2fa566"] : LIGHT,
            "255,146,106",
          );
          sprite(
            c,
            APP,
            W - 24,
            y,
            3,
            f.glow[p] > 0.02 ? "#2f9a62" : "#17633d",
          );
        }
        f.items.forEach((s) => {
          c.globalAlpha = Math.max(
            0,
            Math.min(1, (W - 48 - s.x) / 26),
          );
          sprite(
            c,
            s.stop === 1 ? BUG : PAGE,
            s.x,
            wafY(s.app, s.x),
            3,
            s.stop === 1 || (s.stop && s.x > g2 - 64) ? "#c4532b" : "#17633d",
          );
        });
        c.globalAlpha = 1;
        debris(c, "waf", "196,83,43");
      }
      }
      {
      const c = ctx("ssh", all);
      if (c) {
        const W = w("ssh");
        const h = ssh;
        const g = W * 0.44;
        const bw = Math.min(120, W * 0.3);
        const bx = W - bw;
        const y = 60;
        sprite(c, AGENT, 20, y, 3, "#14231c");
        c.fillStyle = "#a3b8a2";
        for (let x = 48; x < bx - 10; x += 11)
          if (Math.abs(x - g) > 18) c.fillRect(x, y - 1, 3, 3);
        const x =
          h.p < 1.3
            ? 48 + (g - 24 - 48) * (h.p / 1.3)
            : g - 24 + (bx + 24 - g) * Math.min(1, (h.p - 1.3) / 0.7);
        const live = h.ok && h.p > 1.3;
        gate(
          c,
          g,
          y,
          9,
          live ? [{ x }] : [],
          h.hits,
          LIGHT,
          "255,146,106",
        );
        const size =
          live
            ? ease((h.p - 1.4) / 0.4) * (1 - ease((h.p - 3.7) / 0.4))
            : 0;
        if (size > 0.02) {
          const bh = 64 * size;
          c.fillStyle = "#12281f";
          c.fillRect(bx, y - bh / 2, bw, bh);
          if (size > 0.95)
            [0.75, 0.5, 0.62].forEach((v, k) => {
              c.fillStyle = "#c9df9c";
              c.fillRect(
                bx + 12,
                y - 18 + k * 15,
                (bw - 24) *
                  v *
                  Math.max(0, Math.min(1, (h.p - 2.1 - k * 0.4) / 0.35)),
                5,
              );
            });
        } else {
          c.strokeStyle = "#a3b8a2";
          c.lineWidth = 2;
          c.setLineDash([4, 5]);
          c.strokeRect(bx + 1, y - 31, bw - 2, 62);
          c.setLineDash([]);
        }
        if (h.p < 1.3 || (live && h.p < 2))
          sprite(c, CMD, x, y, 3, h.ok ? "#17633d" : "#c4532b");
        const slide = h.lines[0]
          ? Math.max(0, 1 - h.lines[0].age / 0.35)
          : 0;
        h.lines.forEach((l, k) => {
          const ly = 116 + (k - slide) * 20;
          c.globalAlpha = k === 0 ? 1 - slide : 1 - k * 0.2;
          if (l.ok) {
            c.fillStyle = "#17633d";
            c.fillRect(0, ly, 12, 12);
          } else {
            c.strokeStyle = "#c4532b";
            c.lineWidth = 2;
            c.strokeRect(1, ly + 1, 10, 10);
          }
          let lx = 26;
          c.fillStyle = l.ok ? "#8fb59d" : "#dfa58f";
          l.bars.forEach((b) => {
            c.fillRect(lx, ly + 3, Math.round(b), 6);
            lx += Math.round(b) + 10;
          });
        });
        c.globalAlpha = 1;
        debris(c, "ssh", "196,83,43");
      }
      }
      {
      const c = ctx("api", all);
      if (c) {
        const cols = Math.max(6, Math.floor((w("api") - 72) / 24));
        const x0 = 76;
        const litCells: [number, number][] = [
          [0.12, 1],
          [0.35, 5],
          [0.55, 2],
          [0.78, 0],
          [0.88, 6],
        ].map((p) => [Math.floor(p[0] * cols), p[1]]);
        const now = Math.floor(t / 1.5) % litCells.length;
        const p = (t / 1.5) % 1;
        const y0 = 22;
        sprite(c, AGENT, 20, 100, 3, "#14231c");
        for (let r = 0; r < 7; r++)
          for (let q = 0; q < cols; q++) {
            c.fillStyle = litCells.some((l) => l[0] === q && l[1] === r)
              ? "#17633d"
              : "#e1e7dc";
            c.fillRect(x0 + q * 24, y0 + r * 24, 12, 12);
          }
        const tx = x0 + litCells[now][0] * 24 + 6;
        const ty = y0 + litCells[now][1] * 24 + 6;
        const go = ease(p / 0.45);
        const back = ease((p - 0.6) / 0.35);
        const m = go * (1 - back);
        c.fillStyle = back > 0 ? "#2f9a62" : "#14231c";
        for (let k = 0; k < 7; k++) {
          const e = Math.max(0, m - k * 0.035);
          c.globalAlpha = 1 - k * 0.13;
          c.fillRect(
            44 + (tx - 44) * e - 3,
            100 + (ty - 100) * e - 3,
            6,
            6,
          );
        }
        c.globalAlpha = 1;
        if (p > 0.4) {
          const g = 3 + (p - 0.4) * 6;
          c.strokeStyle = `rgba(23,99,61,${1 - (p - 0.4) / 0.6})`;
          c.lineWidth = 2;
          c.strokeRect(tx - 6 - g, ty - 6 - g, 12 + g * 2, 12 + g * 2);
        }
      }
      }
      {
      const c = ctx("dns", all);
      if (c) {
        const W = w("dns");
        const q = dns;
        const m = W / 2;
        const hot = q.hits.length ? 1 - q.hits[0] / 0.8 : 0;
        c.save();
        c.beginPath();
        c.rect(m - 40, 0, 80, 84);
        c.clip();
        for (let k = 0; k < 7; k++) {
          const y = ((k * 14 + t * 16) % 98) - 10;
          c.fillStyle = `rgba(23,99,61,${0.25 + 0.6 * Math.max(0, y / 84)})`;
          c.fillRect(m - 26, y, [52, 38, 46, 30, 50, 42, 34][k], 6);
        }
        c.restore();
        c.fillStyle = "#a3b8a2";
        for (let x = 0; x < W; x += 11)
          if (Math.abs(x - m) > 36) c.fillRect(x, 111, 3, 3);
        q.items.forEach((s) =>
          sprite(
            c,
            s.ok ? GLOBE : BUG,
            s.x,
            112,
            3,
            s.ok ? "#17633d" : "#c4532b",
          ),
        );
        c.fillStyle = lit(0.6) ? "#17633d" : "#12281f";
        c.fillRect(m - 30, 88, 60, 48);
        c.fillStyle = hot > 0 ? "#ff926a" : "#c9df9c";
        for (let k = 0; k < 3; k++) c.fillRect(m - 18, 99 + k * 10, 36, 4);
        debris(c, "dns", "196,83,43");
      }
      }
    };

    const go = () => {
      if (
        !raf &&
        !pausedRef.current &&
        !document.hidden &&
        seen.size
      ) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    const tick = (n: number) => {
      raf = 0;
      if (pausedRef.current || document.hidden || !seen.size) return;
      if (last) step(Math.min((n - last) / 1000, 0.05));
      last = n;
      draw(false);
      raf = requestAnimationFrame(tick);
    };
    const onVis = () => go();
    document.addEventListener("visibilitychange", onVis);

    const fit = () => {
      d = Math.min(window.devicePixelRatio || 1, 2);
      Object.values(cv.current).forEach((el) => {
        if (!el) return;
        const cw = Math.round(el.clientWidth * d);
        const ch = Math.round(el.clientHeight * d);
        if (el.width !== cw || el.height !== ch) {
          el.width = cw;
          el.height = ch;
        }
      });
    };

    const ro = new ResizeObserver(() => {
      fit();
      draw(true);
    });
    const io = new IntersectionObserver((es) => {
      es.forEach((e) =>
        e.isIntersecting ? seen.add(e.target) : seen.delete(e.target),
      );
      go();
    });
    Object.values(cv.current).forEach((el) => {
      if (el) {
        ro.observe(el);
        io.observe(el);
      }
    });
    fit();
    for (let k = 0; k < 1530; k++) step(0.03);
    draw(true);
    if (still.matches) {
      // The engine must start still this tick; the visible label follows a
      // microtask later so the effect does not call setState synchronously.
      pausedRef.current = true;
      queueMicrotask(() => setPaused(true));
    }
    go();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      still.removeEventListener("change", onStill);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const cur = LANES[lane];

  const pauseButton = (key: string) => (
    <button
      type="button"
      key={key}
      onClick={() => setPaused(!paused)}
      aria-label={paused ? "Play animation" : "Pause animation"}
      style={{
        font: "inherit",
        minHeight: 44,
        minWidth: 88,
        border: "1px solid #6d816c",
        borderRadius: 8,
        background: "transparent",
        color: "#f1f6ec",
        cursor: "pointer",
      }}
    >
      {paused ? "Play" : "Pause"}
    </button>
  );

  const lightPause = (key: string) => (
    <button
      type="button"
      key={key}
      onClick={() => setPaused(!paused)}
      aria-label={paused ? "Play animation" : "Pause animation"}
      style={{
        font: "inherit",
        minHeight: 44,
        minWidth: 88,
        border: "1px solid #6d816c",
        borderRadius: 8,
        background: "transparent",
        color: "#14231c",
        cursor: "pointer",
      }}
    >
      {paused ? "Play" : "Pause"}
    </button>
  );

  return (
    <div className="prodred">
      {/* The design's own responsive rules (mockup <style>, max-width 700px):
          collapse the development rows to one column, drop the wide-only
          labels, and trim the card padding so nothing overflows a phone. */}
      <style>{`
@media (max-width: 700px) {
  .prodred .wide-only { display: none !important; }
  .prodred .devrow { grid-template-columns: minmax(0, 1fr) !important; }
  .prodred .pad { padding: 28px 24px !important; }
}
/* Visual follow-up 4 (2026-12-30): the FAQ marker uses --accent, which is
   pale in the dark theme; this page keeps light surfaces in both themes,
   so the marker is pinned to its light-theme green. */
.prodred .faq-list summary::after { color: #17633d; }
      `}</style>
      {/* Visual fixes (2026-12-30): every section pins both its surface and
          its text colour, so the page keeps Ben's design in BOTH site themes
          — the dark theme must not flip text colours under light surfaces. */}
      <section style={{ background: "#0b211d", color: "#f1f6ec" }}>
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "64px 24px 72px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "48px 56px",
          }}
        >
          <div
            style={{
              flex: "1 1 400px",
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 24,
            }}
          >
            <h1
              style={{
                margin: 0,
                color: "#f1f6ec",
                fontSize: "clamp(42px, 5vw, 70px)",
                lineHeight: 1.02,
                letterSpacing: "-0.045em",
                fontWeight: 600,
                textWrap: "balance",
              }}
            >
              You decide{" "}
              <span style={{ color: "#c9df9c" }}>what reaches your systems.</span>
            </h1>
            <p
              style={{
                margin: 0,
                fontSize: 20,
                color: "#c1d1c8",
                maxWidth: 500,
              }}
            >
              Free, open-source security tools you host yourself. An AI agent
              can run the Aegis WAF — inside limits the tool itself enforces.
              Aegis DNS, in development, will extend the same idea to what
              queries out. Run one tool, or all of them.
            </p>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px 24px",
                alignItems: "center",
              }}
            >
              <a
                href="#available"
                style={{
                  background: "#c9df9c",
                  color: "#112d24",
                  textDecoration: "none",
                  padding: "15px 24px",
                  borderRadius: 8,
                  fontWeight: 600,
                }}
              >
                See what’s available
              </a>
              <Link
                href="/contact/#brief"
                style={{
                  background: "#17633d",
                  color: "#ffffff",
                  textDecoration: "none",
                  padding: "15px 24px",
                  borderRadius: 8,
                  fontWeight: 600,
                }}
              >
                Have us set it up
              </Link>
            </div>
          </div>

          <div style={{ flex: "1 1 560px", minWidth: 0 }}>
            <div
              role="group"
              aria-label="Choose a tool"
              style={{
                position: "relative",
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              {LANES.map((g, n) => (
                <button
                  type="button"
                  key={g.tool}
                  onClick={() => setLane(n)}
                  aria-pressed={n === lane}
                  style={{
                    font: "inherit",
                    height: 104,
                    marginLeft: "30%",
                    padding: "12px 14px",
                    boxSizing: "border-box",
                    // --border-strong: a >=3:1 boundary on the dark hero
                    // (R-194/R-226 contract, measured by site.spec).
                    border: "1px solid #6d816c",
                    borderRadius: 12,
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 8,
                    textAlign: "left",
                    background: n === lane ? "#1a4a3d" : "#102f29",
                    color: n === lane ? "#f1f6ec" : "#c1d1c8",
                  }}
                >
                  <span style={{ display: "flex", flexDirection: "column" }}>
                    <span
                      style={{
                        fontSize: 17,
                        lineHeight: 1.3,
                        fontWeight: 600,
                      }}
                    >
                      {g.tool}
                    </span>
                    <span
                      style={{
                        fontSize: 14,
                        lineHeight: 1.35,
                        color: "#c9df9c",
                      }}
                    >
                      {g.role}
                    </span>
                  </span>
                  <span
                    className="wide-only"
                    style={{ fontSize: 15, lineHeight: 1.4 }}
                  >
                    {g.dest}
                  </span>
                </button>
              ))}
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 12,
                  fontSize: 15,
                  lineHeight: 1.4,
                  color: "#c1d1c8",
                }}
              >
                Web visitors
              </div>
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 188,
                  fontSize: 15,
                  lineHeight: 1.4,
                  fontWeight: 600,
                }}
              >
                AI agent
              </div>
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 366,
                  fontSize: 15,
                  lineHeight: 1.4,
                  color: "#c1d1c8",
                }}
              >
                Your devices
              </div>
              <canvas
                ref={register("map")}
                role="img"
                aria-label="Map of all four tools side by side. Web visitors reach your application through Aegis WAF. An AI agent reaches a Linux host through Aegis SSH-MCP and an upstream API through Aegis API-MCP. Your devices' DNS lookups pass through Aegis DNS, in development. Solid lines show the agent also managing Aegis WAF and Aegis DNS."
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  pointerEvents: "none",
                }}
              />
            </div>
            {/* Visual follow-up 3: the Aegis DNS tag sits below the lane
                picker, clear of the traffic lines at every width. */}
            <div
              style={{
                marginLeft: "30%",
                marginTop: 4,
                display: "flex",
              }}
            >
              <span
                className="lane-picker-tag"
                style={{
                  fontSize: 12,
                  lineHeight: 1.2,
                  fontWeight: 600,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                  color: "#e8b7a0",
                  border: "1px solid #7a5c4d",
                  borderRadius: 6,
                  padding: "3px 8px",
                  width: "fit-content",
                }}
              >
                In development
              </span>
            </div>
            <div
              style={{
                marginTop: 16,
                display: "flex",
                flexWrap: "wrap",
                gap: "6px 28px",
                fontSize: 15,
                color: "#c1d1c8",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  aria-hidden="true"
                  style={{ width: 30, borderTop: "3px solid #c9df9c" }}
                />
                Agent manages the gate
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  aria-hidden="true"
                  style={{ width: 30, borderTop: "3px dotted #8fb09b" }}
                />
                Traffic the gate checks
              </span>
            </div>
            <div
              aria-live="polite"
              className="lane-panel"
              style={{
                minHeight: 112,
                marginTop: 20,
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "10px 28px",
              }}
            >
              <div style={{ flex: "1 1 280px", minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 26,
                    lineHeight: 1.25,
                    fontWeight: 600,
                    letterSpacing: "-0.02em",
                    color: "#c9df9c",
                  }}
                >
                  {cur.gate}
                </div>
                <div>{cur.agent}</div>
                <div style={{ color: "#c1d1c8", fontSize: 16 }}>
                  Checks against {cur.rule}
                </div>
                <div style={{ color: "#c1d1c8", fontSize: 16 }}>
                  Evidence: {cur.log}
                </div>
              </div>
              <Link
                href={cur.href}
                style={{
                  color: "#f1f6ec",
                  fontWeight: 600,
                  padding: "6px 0",
                  textDecoration: "underline",
                  textUnderlineOffset: 5,
                }}
              >
                {cur.link}
              </Link>
            </div>
            <canvas
              ref={register("log")}
              role="img"
              aria-label="Recent decisions at this gate, solid squares for allowed and hollow squares for stopped"
              style={{
                display: "block",
                width: "100%",
                height: 14,
                margin: "16px 0 0",
              }}
            />
            <div
              style={{
                marginTop: 12,
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px 20px",
                fontSize: 15,
                color: "#a9beb2",
              }}
            >
              <span>
                Filled squares passed, hollow ones were stopped. Illustration,
                not live traffic.
              </span>
              {pauseButton("hero")}
            </div>
          </div>
        </div>
      </section>

      <section
        id="available"
        style={{
          background: "#ffffff",
          color: "#14231c",
          borderTop: "1px solid #dbe0d8",
          borderBottom: "1px solid #dbe0d8",
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "clamp(56px, 7vw, 88px) 24px",
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: "16px 48px",
              marginBottom: 16,
            }}
          >
            <h2
              style={{
                flex: "1 1 420px",
                margin: 0,
                color: "#14231c",
                maxWidth: 600,
                fontSize: "clamp(32px, 3.6vw, 46px)",
                lineHeight: 1.1,
                letterSpacing: "-0.03em",
                fontWeight: 600,
                textWrap: "balance",
              }}
            >
              Let your agent run the gates
            </h2>
            <p
              style={{
                flex: "1 1 380px",
                margin: 0,
                maxWidth: 500,
                color: "#46554d",
                fontSize: 18,
              }}
            >
              Aegis WAF controls what gets in — available today, and an AI
              agent can run it inside limits the tool enforces. Aegis DNS, in
              development, will control what queries out the same way: an
              agent can change policy through its MCP server, but a permanent
              block it creates waits for a second, distinct admin to approve.
            </p>
          </div>
          <article
            className="pad"
            style={{
              background: "#e8eedf",
              borderRadius: 16,
              padding: 44,
              display: "flex",
              flexWrap: "wrap",
              gap: "36px 64px",
            }}
          >
            <div
              style={{ position: "relative", flex: "1 1 100%", minWidth: 0 }}
            >
              <div
                style={{
                  position: "relative",
                  height: 24,
                  fontSize: 15,
                  lineHeight: 1.4,
                  color: "#46554d",
                }}
              >
                <span
                  className="wide-only"
                  style={{ position: "absolute", left: 0 }}
                >
                  Requests
                </span>
                <span
                  style={{
                    position: "absolute",
                    left: "34%",
                    transform: "translateX(-50%)",
                    whiteSpace: "nowrap",
                  }}
                >
                  Core rules
                </span>
                <span
                  style={{
                    position: "absolute",
                    left: "68%",
                    transform: "translateX(-50%)",
                    whiteSpace: "nowrap",
                  }}
                >
                  App policy
                </span>
                <span style={{ position: "absolute", right: 0 }}>Apps</span>
              </div>
              <canvas
                ref={register("waf")}
                role="img"
                aria-label="Requests meet the Core Rule Set first, then a separate policy for each application. Harmful ones are stopped at either point. An AI agent manages the app policies."
                style={{
                  display: "block",
                  width: "100%",
                  height: 256,
                }}
              />
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "8px 20px",
                  marginTop: 6,
                }}
              >
                <span
                  style={{
                    fontSize: 15,
                    lineHeight: 1.4,
                    color: "#46554d",
                  }}
                >
                  Agent sets policy
                </span>
                {lightPause("waf")}
              </div>
            </div>
            <div
              style={{
                flex: "1 1 420px",
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 16,
              }}
            >
              <h3
                style={{
                  margin: 0,
                  color: "#14231c",
                  fontSize: 38,
                  lineHeight: 1.1,
                  letterSpacing: "-0.03em",
                  fontWeight: 600,
                }}
              >
                Aegis WAF
              </h3>
              <p
                style={{
                  margin: 0,
                  color: "#14231c",
                  fontSize: 19,
                  maxWidth: 540,
                  textWrap: "pretty",
                }}
              >
                A web application firewall and reverse proxy that checks
                requests before they reach your application. Let an agent
                operate it if you want: the tool holds the limits, not the
                prompt.
              </p>
              <Link
                href="/products/aegis-waf/"
                style={{
                  marginTop: 8,
                  background: "#17633d",
                  color: "#ffffff",
                  textDecoration: "none",
                  padding: "14px 22px",
                  borderRadius: 8,
                  fontWeight: 600,
                }}
              >
                Explore Aegis WAF
              </Link>
            </div>
            <dl
              style={{
                flex: "1 1 380px",
                minWidth: 0,
                margin: 0,
                display: "grid",
                gridTemplateColumns: "minmax(0, 2fr) minmax(0, 3fr)",
                alignContent: "center",
              }}
            >
              {[
                ["Rules", "OWASP Core Rule Set"],
                ["Policies", "Set per application"],
                ["HTTPS", "Automatic"],
                ["Cost", "Free, no paid tier"],
                ["Release", "v1.0.1, AGPL-3.0"],
              ].map(([k, v], idx, arr) => {
                const border =
                  idx === arr.length - 1 ? "none" : "1px solid #c3cfb8";
                return (
                  <div key={k} style={{ display: "contents" }}>
                    <dt
                      style={{
                        padding: "11px 0",
                        borderBottom: border,
                        color: "#46554d",
                      }}
                    >
                      {k}
                    </dt>
                    <dd
                      style={{
                        margin: 0,
                        padding: "11px 0",
                        borderBottom: border,
                        color: "#14231c",
                        fontWeight: 500,
                      }}
                    >
                      {v}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </article>

          <article
            className="pad"
            style={{
              border: "1px solid #cdd5ca",
              borderRadius: 16,
              padding: 36,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "24px 64px",
              background: "#ffffff",
              color: "#14231c",
            }}
          >
            <div
              style={{
                flex: "1 1 340px",
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 12,
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 14,
                }}
              >
                <h3
                  style={{
                    margin: 0,
                    color: "#14231c",
                    fontSize: 30,
                    lineHeight: 1.15,
                    letterSpacing: "-0.02em",
                    fontWeight: 600,
                  }}
                >
                  Aegis DNS
                </h3>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: "#8a6a3a",
                    border: "1px solid #d8c9a8",
                    borderRadius: 6,
                    padding: "3px 8px",
                  }}
                >
                  In development
                </span>
              </div>
              <p style={{ margin: 0, color: "#14231c", fontSize: 18 }}>
                A self-hosted DNS firewall: a resolver that answers permitted
                names and refuses blocked ones, with policy an agent can
                change through its REST API or MCP server. Scoped
                credentials, reversible policies, a verifiable audit chain —
                and a permanent block created by an agent cannot be activated
                without a second, distinct admin.
              </p>
            </div>
            <div
              style={{
                flex: "0 1 300px",
                minWidth: 220,
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 10,
              }}
            >
              <p style={{ margin: 0, color: "#46554d", fontSize: 16 }}>
                Source public; no version tag and no supported release yet.
              </p>
              <Link
                href="/products/aegis-dns/"
                style={{
                  color: "#17633d",
                  textDecoration: "underline",
                  fontWeight: 600,
                  textUnderlineOffset: 5,
                }}
              >
                See development status
              </Link>
            </div>
          </article>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: "16px 48px",
              marginTop: "clamp(48px, 7vw, 88px)",
              marginBottom: 16,
            }}
          >
            <h2
              style={{
                flex: "1 1 420px",
                margin: 0,
                color: "#14231c",
                maxWidth: 600,
                fontSize: "clamp(32px, 3.6vw, 46px)",
                lineHeight: 1.1,
                letterSpacing: "-0.03em",
                fontWeight: 600,
                textWrap: "balance",
              }}
            >
              Then put limits on the agent
            </h2>
            <p
              style={{
                flex: "1 1 380px",
                margin: 0,
                maxWidth: 500,
                color: "#46554d",
                fontSize: 18,
              }}
            >
              A prompt asks an agent to behave. These tools enforce the limit
              themselves, whatever the prompt says.
            </p>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 380px), 1fr))",
              gap: 24,
            }}
          >
            <article
              className="pad"
              style={{
                border: "1px solid #cdd5ca",
                borderRadius: 16,
                padding: "36px 44px",
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 14,
              }}
            >
              <div style={{ width: "100%", marginBottom: 10 }}>
                <div
                  style={{
                    position: "relative",
                    height: 24,
                    fontSize: 15,
                    lineHeight: 1.4,
                    color: "#46554d",
                  }}
                >
                  <span style={{ position: "absolute", left: 0 }}>Agent</span>
                  <span
                    style={{
                      position: "absolute",
                      left: "44%",
                      transform: "translateX(-50%)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Host rules
                  </span>
                  <span style={{ position: "absolute", right: 0 }}>
                    Fresh session
                  </span>
                </div>
                <canvas
                  ref={register("ssh")}
                  role="img"
                  aria-label="An agent sends a command to the host rules. If allowed, a session opens, runs it and closes. Every request adds a log line."
                  style={{ display: "block", width: "100%", height: 196 }}
                />
              </div>
              <h3
                style={{
                  margin: 0,
                  color: "#14231c",
                  fontSize: 28,
                  lineHeight: 1.15,
                  letterSpacing: "-0.02em",
                  fontWeight: 600,
                }}
              >
                Aegis SSH-MCP
              </h3>
              <p style={{ margin: 0, color: "#14231c", fontSize: 18 }}>
                <strong style={{ fontWeight: 600 }}>
                  The agent never gets a shell or your keys.
                </strong>{" "}
                It gets a fixed set of SSH commands. Each request is checked
                against the host’s rules, run in a fresh session and logged.
              </p>
              <p style={{ margin: 0, color: "#46554d", fontSize: 16 }}>
                1.00, free and open source, MIT
              </p>
              <Link
                href="/products/aegis-ssh-mcp/"
                style={{
                  marginTop: "auto",
                  padding: "10px 0",
                  color: "#17633d",
                  textDecoration: "underline",
                  fontWeight: 600,
                  textUnderlineOffset: 5,
                }}
              >
                Explore Aegis SSH-MCP
              </Link>
            </article>
            <article
              className="pad"
              style={{
                border: "1px solid #cdd5ca",
                borderRadius: 16,
                padding: "36px 44px",
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 14,
              }}
            >
              <div style={{ width: "100%", marginBottom: 10 }}>
                <div
                  style={{
                    position: "relative",
                    height: 24,
                    fontSize: 15,
                    lineHeight: 1.4,
                    color: "#46554d",
                  }}
                >
                  <span style={{ position: "absolute", left: 0 }}>Agent</span>
                  <span style={{ position: "absolute", right: 0 }}>
                    Endpoints on the API
                  </span>
                </div>
                <canvas
                  ref={register("api")}
                  role="img"
                  aria-label="An agent calls the few highlighted endpoints in a large grid. The rest stay out of reach."
                  style={{ display: "block", width: "100%", height: 196 }}
                />
              </div>
              <h3
                style={{
                  margin: 0,
                  color: "#14231c",
                  fontSize: 28,
                  lineHeight: 1.15,
                  letterSpacing: "-0.02em",
                  fontWeight: 600,
                }}
              >
                Aegis API-MCP
              </h3>
              <p style={{ margin: 0, color: "#14231c", fontSize: 18 }}>
                <strong style={{ fontWeight: 600 }}>
                  The agent sees only the endpoints you pick.
                </strong>{" "}
                One JSON file per upstream API, each with its own bearer
                token. Upstream credentials stay on the server.
              </p>
              <p style={{ margin: 0, color: "#46554d", fontSize: 16 }}>
                1.0, free and open source, MIT
              </p>
              <Link
                href="/products/aegis-api-mcp/"
                style={{
                  marginTop: "auto",
                  padding: "10px 0",
                  color: "#17633d",
                  textDecoration: "underline",
                  fontWeight: 600,
                  textUnderlineOffset: 5,
                }}
              >
                Explore Aegis API-MCP
              </Link>
            </article>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            {lightPause("limits")}
          </div>

          <article
            className="pad"
            style={{
              marginTop: 24,
              border: "1px solid #cdd5ca",
              borderRadius: 16,
              padding: 36,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "32px 64px",
            }}
          >
            <div style={{ flex: "1 1 420px", minWidth: 0 }}>
              <div
                style={{
                  position: "relative",
                  height: 24,
                  fontSize: 15,
                  lineHeight: 1.4,
                  color: "#46554d",
                }}
              >
                <span style={{ position: "absolute", left: 0 }}>Lookups</span>
                <span
                  style={{
                    position: "absolute",
                    left: "50%",
                    transform: "translateX(-50%)",
                    whiteSpace: "nowrap",
                  }}
                >
                  Feed
                </span>
                <span style={{ position: "absolute", right: 0 }}>
                  Allowed through
                </span>
              </div>
              <canvas
                ref={register("dns")}
                role="img"
                aria-label="Feed entries flow into your resolver, which lets some lookups through and stops others."
                style={{
                  display: "block",
                  width: "100%",
                  height: 144,
                  marginTop: 8,
                }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                {lightPause("dns")}
              </div>
            </div>
            <div
              style={{
                flex: "1 1 420px",
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 14,
              }}
            >
              <h3
                style={{
                  margin: 0,
                  color: "#14231c",
                  fontSize: 30,
                  lineHeight: 1.15,
                  letterSpacing: "-0.02em",
                  fontWeight: 600,
                }}
              >
                DNS Blocking
              </h3>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#17633d",
                  border: "1px solid #b9cfb2",
                  borderRadius: 6,
                  padding: "3px 8px",
                }}
              >
                Free, works today
              </span>
              <p
                style={{
                  margin: 0,
                  color: "#14231c",
                  fontSize: 19,
                  maxWidth: 540,
                  textWrap: "pretty",
                }}
              >
                Blocklist feeds for the resolver you already run: Pi-hole,
                AdGuard Home, Unbound or NextDNS. Rebuilt daily, with
                published URLs that keep serving the last build. Bad lookups
                stop at the resolver.
              </p>
              <p style={{ margin: 0, color: "#46554d", fontSize: 16 }}>
                Hosts, exact-host security and RPZ feeds. Free and open
                source, MIT
              </p>
              <Link
                href="/products/dns-blocking/"
                style={{
                  marginTop: 8,
                  background: "#17633d",
                  color: "#ffffff",
                  textDecoration: "none",
                  padding: "14px 22px",
                  borderRadius: 8,
                  fontWeight: 600,
                }}
              >
                Explore DNS Blocking
              </Link>
            </div>
          </article>

          <p
            style={{
              margin: "40px 0 0",
              color: "#46554d",
              fontSize: 16,
              maxWidth: 760,
            }}
          >
            Our published security research lives in{" "}
            <Link
              href="/labs/"
              style={{
                color: "#17633d",
                textDecoration: "underline",
                fontWeight: 600,
                textUnderlineOffset: 5,
              }}
            >
              NextGrid Labs
            </Link>
            .
          </p>
        </div>
      </section>

      <section
        style={{
          background: "#ffffff",
          color: "#14231c",
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "clamp(56px, 7vw, 88px) 24px",
          }}
        >
        <h2
          style={{
            margin: 0,
            color: "#14231c",
            fontSize: "clamp(30px, 3.2vw, 40px)",
            lineHeight: 1.1,
            letterSpacing: "-0.03em",
            fontWeight: 600,
          }}
        >
          Still in development
        </h2>
        <p style={{ margin: "12px 0 32px", color: "#46554d", fontSize: 18 }}>
          Previews and early work. Here’s where each one stands.
        </p>
        <div
          className="devrow"
          style={{
            display: "grid",
            gridTemplateColumns: "260px minmax(0, 1fr) 230px",
            gap: "8px 40px",
            padding: "26px 0",
            borderTop: "1px solid #c4ccc1",
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                color: "#14231c",
                fontSize: 22,
                lineHeight: 1.25,
                fontWeight: 600,
              }}
            >
              Aegis DNS
            </h3>
            <div style={{ color: "#46554d", fontSize: 16 }}>
              Source is public
            </div>
          </div>
          <p style={{ margin: 0, color: "#14231c" }}>
            The DNS firewall from the map above. No supported release yet.
          </p>
          <Link
            href="/products/aegis-dns/"
            style={{
                color: "#17633d",
                textDecoration: "underline",
                fontWeight: 600,
                textUnderlineOffset: 5,
              }}
          >
            See development status
          </Link>
        </div>
        <div
          className="devrow"
          style={{
            display: "grid",
            gridTemplateColumns: "260px minmax(0, 1fr) 230px",
            gap: "8px 40px",
            padding: "26px 0",
            borderTop: "1px solid #c4ccc1",
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                color: "#14231c",
                fontSize: 22,
                lineHeight: 1.25,
                fontWeight: 600,
              }}
            >
              Aegis AI DLP
            </h3>
            <div style={{ color: "#46554d", fontSize: 16 }}>
              Private preview
            </div>
          </div>
          <p style={{ margin: 0, color: "#14231c" }}>
            A self-hosted service aimed at stopping AI-assisted workflows
            from leaking data before submission. There’s no public install.
          </p>
          <Link
            href="/products/aegis-ai-dlp/"
            style={{
                color: "#17633d",
                textDecoration: "underline",
                fontWeight: 600,
                textUnderlineOffset: 5,
              }}
          >
            Ask about the roadmap
          </Link>
        </div>
        <div
          className="devrow"
          style={{
            display: "grid",
            gridTemplateColumns: "260px minmax(0, 1fr) 230px",
            gap: "8px 40px",
            padding: "26px 0",
            borderTop: "1px solid #c4ccc1",
            borderBottom: "1px solid #c4ccc1",
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                color: "#14231c",
                fontSize: 22,
                lineHeight: 1.25,
                fontWeight: 600,
              }}
            >
              Exposure Intelligence
            </h3>
            <div style={{ color: "#46554d", fontSize: 16 }}>
              Not available today
            </div>
          </div>
          <p style={{ margin: 0, color: "#14231c" }}>
            A separate hosted SaaS. It isn’t open source, and no features,
            pricing or dates have been announced.
          </p>
          <Link
            href="/products/exposure-intelligence/"
            style={{
                color: "#17633d",
                textDecoration: "underline",
                fontWeight: 600,
                textUnderlineOffset: 5,
              }}
          >
            What we can say so far
          </Link>
        </div>
        <p
          style={{
            margin: "20px 0 0",
            color: "#46554d",
            fontSize: 15,
            maxWidth: 760,
          }}
        >
          Where a product page shows an outcome, it comes from a synthetic
          or sanitized fixture, at the exact revision stated, with the
          observed outcome recorded.
        </p>
        </div>
      </section>

      <section style={{ background: "#12281f", color: "#f2f5ee" }}>

        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "80px 24px",
            display: "flex",
            flexWrap: "wrap",
            gap: "48px 72px",
          }}
        >
          <div
            style={{
              flex: "1 1 400px",
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 14,
            }}
          >
            <h2
              style={{
                margin: 0,
                color: "#f2f5ee",
                fontSize: 34,
                lineHeight: 1.15,
                letterSpacing: "-0.03em",
                fontWeight: 600,
              }}
            >
              Run it yourself
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 18,
                color: "#d3ddd4",
                maxWidth: 480,
              }}
            >
              The Aegis tools are free. You host them on your own
              infrastructure, and you operate them.
            </p>
            <a
              href="https://github.com/nextgridit-team"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                marginTop: 10,
                padding: "13px 22px",
                border: "1px solid #8aa392",
                borderRadius: 8,
                color: "#f2f5ee",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              View on GitHub
            </a>
          </div>
          <div
            style={{
              flex: "1 1 400px",
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 14,
            }}
          >
            <h2
              style={{
                margin: 0,
                color: "#f2f5ee",
                fontSize: 34,
                lineHeight: 1.15,
                letterSpacing: "-0.03em",
                fontWeight: 600,
              }}
            >
              Or have us set it up
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 18,
                color: "#d3ddd4",
                maxWidth: 520,
              }}
            >
              We deploy, configure and support tools like Aegis in your
              environment as a paid engagement. Send a project brief and
              you’ll hear back within one business week.
            </p>
            <div
              className="setup-actions"
              style={{
                marginTop: 10,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "12px 24px",
              }}
            >
              <Link
                href="/contact/#brief"
                style={{
                  background: "#c9de98",
                  color: "#12281f",
                  textDecoration: "none",
                  padding: "14px 22px",
                  borderRadius: 8,
                  fontWeight: 600,
                }}
              >
                Send a project brief
              </Link>
              <a
                href="tel:+18647700202"
                style={{
                  color: "#f2f5ee",
                  fontWeight: 600,
                  padding: "10px 0",
                  textDecoration: "underline",
                  textUnderlineOffset: 5,
                }}
              >
                Call (864) 780-0202
              </a>
            </div>
            <Link
              href="/project-fit/"
              style={{
                color: "#d3ddd4",
                padding: "8px 0",
                textDecoration: "underline",
                textUnderlineOffset: 5,
              }}
            >
              Is this a fit for us?
            </Link>
          </div>
        </div>
      </section>

      <section
        style={{
          background: "#ffffff",
          color: "#14231c",
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "clamp(56px, 7vw, 88px) 24px",
            display: "flex",
            flexWrap: "wrap",
            gap: "32px 64px",
          }}
        >
        <h2
          style={{
            flex: "1 1 260px",
            margin: 0,
            color: "#14231c",
            fontSize: "clamp(30px, 3.2vw, 40px)",
            lineHeight: 1.1,
            letterSpacing: "-0.03em",
            fontWeight: 600,
          }}
        >
          Product questions
        </h2>
        <div
          className="faq-list"
          style={{ flex: "3 1 560px", minWidth: 0, borderBottom: "1px solid #c4ccc1" }}
        >
          {FAQ.map((item) => (
            <details
              key={item.q}
              style={{ borderTop: "1px solid #c4ccc1" }}
            >
              <summary
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 24,
                  padding: "20px 0",
                  color: "#14231c",
                  fontSize: 19,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {item.q}
              </summary>
              <p
                style={{
                  margin: 0,
                  padding: "0 48px 24px 0",
                  color: "#46554d",
                }}
              >
                {item.a}
              </p>
            </details>
          ))}
        </div>
        </div>
      </section>
    </div>
  );
}

const FAQ = [
  {
    q: "Is Aegis WAF free?",
    a: "Yes. Every feature is included under AGPL-3.0, for as many applications as you like, and there is no paid tier. You supply and operate the hosting. Dependencies keep their own licenses.",
  },
  {
    q: "Are all NextGridIT products free and open source?",
    a: "Not all. Aegis WAF (AGPL-3.0), Aegis SSH-MCP, Aegis API-MCP and DNS Blocking (all MIT) are. Aegis DNS and Aegis AI DLP are development previews. NextGridIT's published security research lives in NextGrid Labs. Exposure Intelligence will be a separate hosted SaaS, with pricing not yet announced.",
  },
  {
    q: "Do the Aegis tools share a control plane?",
    a: "No. Each tool enforces its own boundary and keeps its own log, so you can adopt one or none. DNS Blocking feeds an existing resolver rather than running a boundary of its own.",
  },
  {
    q: "How do products differ from services?",
    a: "Products are tooling NextGridIT builds. Services are engagements: assessments, transitions and hardening. You can hire NextGridIT separately to plan and configure an Aegis WAF deployment.",
  },
  {
    q: "What is Exposure Intelligence?",
    a: "A separate hosted SaaS in development. It is not open source and not available today, and no features, pricing or dates are being announced.",
  },
];
