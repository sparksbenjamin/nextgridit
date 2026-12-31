"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import results from "../../../content/waf-results.json";

// Aegis WAF page redesign (2026-12-30): Ben's approved design
// (brand/mockups/aegis-waf-page-2026-12-30.dc.html) ported to React with
// Content's changes 1-8. One data file (content/waf-results.json) feeds the
// visible numbers, the chart alt text and the tests. The whole body reads
// without JavaScript — every canvas has a text alternative and the results
// are plain HTML. Reduced motion starts still; the send buttons then land
// on the outcome directly. Drawings stop offscreen and in hidden tabs.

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
const NET = [
  "..aaaaa..",
  ".a..a..a.",
  "aaaaaaaaa",
  "a...a...a",
  "aaaaaaaaa",
  ".a..a..a.",
  "..aaaaa..",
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
const DARK = ["rgb(201,223,156)", "rgb(150,200,165)", "rgb(94,150,125)"];
const LIGHT = ["#17633d", "#5e967d", "#a9c4b0"];

const NAMES = ["Valid request", "Allowed in", "Request rate", "Known attacks", "Your rules"];
const AT = [0.19, 0.325, 0.46, 0.595, 0.73];
const CHECK_TEXT = [
  "Aegis first asks whether this is a proper web request at all.",
  "You decide who gets in, by country or address, or by putting a sign-in gate in front.",
  "Floods and bots that ask too much, too fast are slowed down.",
  "The well-known OWASP attack rules look for the patterns attackers use.",
  "Add rules of your own for anything specific to your apps.",
];
const KINDS = [
  { name: "A visitor", stop: -1, done: "Your visitor reached the app." },
  { name: "Broken request", stop: 0, done: "Stopped. It wasn’t a valid request." },
  { name: "Blocked country", stop: 1, done: "Stopped. That country isn’t allowed in." },
  { name: "Flood", stop: 2, done: "Stopped. Too many requests, too fast." },
  { name: "SQL injection", stop: 3, done: "Stopped. It matched a known attack." },
];

const num = (v: number) => v.toLocaleString("en-US");
const score = (v: (typeof results.protection)["attacksStopped"], what: string) => ({
  pct: v.percent.toFixed(1) + "%",
  line: `${num(v.count)} of ${num(v.total)}. Goal: ${v.goal}% or ${v.goalDirection}`,
  goal: v.goalMet ? "Goal met" : "Goal not met yet",
  color: v.goalMet ? "#17633d" : "#a33f1c",
  alt: `${num(v.count)} of ${num(v.total)} ${what}`,
});
const pr = results.protection;
const sp = results.speed;
const topMs = Math.max(sp.direct.ms, sp.noRules.ms, sp.withRules.ms);
const bar = (v: { ms: number }) => ({
  ms: v.ms.toFixed(2) + " ms",
  width: ((v.ms / topMs) * 100).toFixed(1) + "%",
});
const RES = {
  date: pr.tested,
  attack: score(pr.attacksStopped, "attacks stopped"),
  harmless: score(pr.harmlessStopped, "harmless tests stopped by mistake"),
  everyday: score(pr.everydayStopped, "everyday requests stopped by mistake"),
  speedDate: sp.tested,
  direct: bar(sp.direct),
  noRules: bar(sp.noRules),
  withRules: bar(sp.withRules),
};

const INSTALL_CMD =
  "curl -fsSL https://raw.githubusercontent.com/nextgridit-team/Aegis-WAF/main/install.sh | sh";
const STABLE_CMD =
  "curl -fsSL https://raw.githubusercontent.com/nextgridit-team/Aegis-WAF/main/install.sh | sh -s -- --version stable --local-only";

export function AegisWafBody() {
  const [check, setCheck] = useState(3);
  const [mode, setMode] = useState(0);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("Pick a request and watch where it goes.");
  const [bad, setBad] = useState(false);
  const pausedRef = useRef(false);
  const checkRef = useRef(3);
  const modeRef = useRef(0);
  const cv = useRef<Record<string, HTMLCanvasElement | null>>({});
  const sendRef = useRef<((k: (typeof KINDS)[number]) => void) | null>(null);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    checkRef.current = check;
  }, [check]);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const onStill = () => setPaused(still.matches);
    still.addEventListener("change", onStill);

    const w = (k: string) =>
      (cv.current[k] && cv.current[k]!.clientWidth) || 500;

    let t = 0;
    let d = Math.min(window.devicePixelRatio || 1, 2);
    let tall = false;
    let raf = 0;
    let last = 0;
    const seen = new Set<Element>();
    const flow = {
      next: 0,
      items: [] as {
        a: number;
        app: number;
        stop: number;
        mine?: boolean;
        kind?: (typeof KINDS)[number];
        dead?: boolean;
      }[],
      hits: [[], [], [], [], []] as number[][],
      glow: [0, 0, 0],
    };
    const sim = { p: 0, tested: true, hit: 9, ok: 9, done: false };
    const md = {
      next: 0,
      items: [] as { x: number; bad: boolean; mark?: boolean; dead?: boolean }[],
      hits: [] as number[],
    };
    const rev = { r1: 0, r2: 0, r3: 0 };
    const bits: Record<string, { x: number; y: number; vx: number; vy: number; age: number }[]> = {
      flow: [],
      sim: [],
      mode: [],
    };

    const ease = (v: number) => {
      const q = Math.max(0, Math.min(1, v));
      return q * q * (3 - 2 * q);
    };
    const land = (k: (typeof KINDS)[number]) => {
      if (k.stop < 0) {
        setNote(k.done);
        setBad(false);
      } else {
        setNote(k.done);
        setBad(true);
        setCheck(k.stop);
      }
    };
    // Sends the visitor's own request. When motion is off, it goes straight
    // to the outcome.
    const send = (k: (typeof KINDS)[number]) => {
      if (pausedRef.current) {
        land(k);
        return;
      }
      const n = k.name === "Flood" ? 8 : 1;
      for (let j = 0; j < n; j++)
        flow.items.push({
          a: 44 - j * 34,
          app: 1,
          stop: k.stop,
          mine: true,
          kind: j ? undefined : k,
        });
      setNote(k.name + " on its way…");
      setBad(false);
    };
    sendRef.current = send;

    const axis = () => {
      const el = cv.current.flow;
      const wd = (el && el.clientWidth) || 1200;
      const h = (el && el.clientHeight) || 300;
      return tall ? { L: h, mid: wd * 0.74 } : { L: wd, mid: 180 };
    };
    const pt = (a: number, b: number): [number, number] =>
      tall ? [b, a] : [a, b];
    const side = (app: number, a: number) => {
      const x = axis();
      return x.mid + (app - 1) * 58 * ease((a / x.L - 0.77) / 0.12);
    };
    const burst = (k: string, x: number, y: number, down: boolean) => {
      for (let j = 0; j < 16; j++) {
        const a = (down ? -Math.PI / 2 : Math.PI) + (Math.random() - 0.5) * 2.6;
        const v = 25 + Math.random() * 80;
        bits[k].push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 });
      }
    };

    const step = (dt: number) => {
      t += dt;
      const old = (l: number[]) => l.map((a) => a + dt).filter((a) => a < 0.8);
      Object.keys(bits).forEach((k) => {
        bits[k].forEach((b) => {
          b.age += dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        });
        bits[k] = bits[k].filter((b) => b.age < 0.6);
      });
      const f = flow;
      const { L } = axis();
      f.next -= dt;
      if (f.next <= 0) {
        const isBad = Math.random() < 0.5;
        const u = Math.random();
        f.items.push({
          a: 44,
          app: Math.floor(Math.random() * 3),
          stop: isBad
            ? u < 0.15
              ? 0
              : u < 0.35
                ? 1
                : u < 0.55
                  ? 2
                  : u < 0.88
                    ? 3
                    : 4
            : -1,
        });
        f.next = 0.95 + Math.random() * 0.5;
      }
      f.items.forEach((s) => {
        const was = s.a;
        s.a += Math.max(78, L * 0.105) * (s.mine ? 2.3 : 1) * dt;
        if (s.stop >= 0) {
          const g = AT[s.stop] * L - 26;
          if (was < g && s.a >= g) {
            s.dead = true;
            f.hits[s.stop].push(0);
            const p = pt(g + 8, axis().mid);
            burst("flow", p[0], p[1], tall);
            if (s.kind) land(s.kind);
          }
        }
        if (s.a > L - 54) {
          s.dead = true;
          f.glow[s.app] = 1;
          if (s.kind) land(s.kind);
        }
      });
      f.items = f.items.filter((s) => !s.dead);
      f.hits = f.hits.map(old);
      f.glow = f.glow.map((g) => Math.max(0, g - dt * 1.4));
      const m = sim;
      const W = w("sim");
      m.p += dt;
      m.hit += dt;
      m.ok += dt;
      if (!m.tested && !m.done && m.p > 2.6) {
        m.done = true;
        m.hit = 0;
        burst("sim", W - 58, 196, false);
      }
      if (m.tested && !m.done && m.p > 7.4) {
        m.done = true;
        m.ok = 0;
      }
      if (m.p > (m.tested ? 9 : 4)) {
        m.p = 0;
        m.tested = !m.tested;
        m.done = false;
      }
      const q = md;
      const gx = w("mode") * 0.5;
      q.next -= dt;
      if (q.next <= 0) {
        q.items.push({ x: -14, bad: Math.random() < 0.45 });
        q.next = 1.3 + Math.random() * 0.6;
      }
      q.items.forEach((s) => {
        const was = s.x;
        s.x += 82 * dt;
        if (s.bad && was < gx - 26 && s.x >= gx - 26) {
          if (modeRef.current) {
            s.dead = true;
            q.hits.push(0);
            burst("mode", gx - 18, 65, false);
          } else s.mark = true;
        }
        if (s.x > gx * 2 + 24) s.dead = true;
      });
      q.items = q.items.filter((s) => !s.dead);
      q.hits = old(q.hits);
      (["r1", "r2", "r3"] as const).forEach((k) => {
        if (seen.has(cv.current[k]!)) rev[k] = Math.min(1, rev[k] + dt / 1.4);
      });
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
    const debris = (c: CanvasRenderingContext2D, k: string, rgb: string) => {
      bits[k].forEach((b) => {
        c.fillStyle = `rgba(${rgb},${1 - b.age / 0.6})`;
        c.fillRect(b.x, b.y, 4, 4);
      });
    };
    const opening = (a: number, list: number[]) =>
      Math.min(1, 1.8 * list.reduce((mx, x) => Math.max(mx, 1 - Math.abs(x - a) / 58), 0));
    const gate = (
      c: CanvasRenderingContext2D,
      a: number,
      mid: number,
      rows: number,
      open: number,
      hits: number[],
      cols: string[],
      flash: string,
    ) => {
      for (let r = 0; r < rows; r++)
        for (let k = -1; k <= 1; k++) {
          const dy = (r - (rows - 1) / 2) * 7.5;
          if (Math.abs(dy) < 18 * open) continue;
          let fl = 0;
          hits.forEach((h) => {
            const wd = 14 + 70 * h;
            if (Math.abs(dy) < wd)
              fl = Math.max(fl, (1 - (Math.abs(dy) / wd) * 0.5) * (1 - h / 0.8));
          });
          const p = pt(a + k * 7.5, mid + dy);
          const z = 5 + fl * 1.5;
          c.fillStyle = cols[k + 1];
          c.fillRect(p[0] - z / 2, p[1] - z / 2, z, z);
          if (fl > 0.03) {
            c.fillStyle = `rgba(${flash},${fl})`;
            c.fillRect(p[0] - z / 2, p[1] - z / 2, z, z);
          }
        }
    };

    const draw = (all: boolean) => {
      if (!d) return;
      {
      const c = ctx("flow", all);
      if (c) {
        const { L, mid } = axis();
        const f = flow;
        c.fillStyle = "rgba(166,207,181,.42)";
        for (let p = 0; p < 3; p++)
          for (let a = 48; a < L - 52; a += 11) {
            if (p !== 1 && a < L * 0.78) continue;
            if (AT.some((v) => Math.abs(v * L - a) < 19)) continue;
            const q = pt(a, side(p, a));
            c.fillRect(q[0] - 1, q[1] - 1, 3, 3);
          }
        AT.forEach((v, n) => {
          const a = v * L;
          const passing = f.items
            .filter((s) => s.stop < 0 || s.stop > n)
            .map((s) => s.a);
          gate(
            c,
            a,
            mid,
            17,
            opening(a, passing),
            f.hits[n],
            n === checkRef.current ? ["#f4fbe0", "#dcebb6", "#a6cf9f"] : DARK,
            "255,146,106",
          );
        });
        let q = pt(22, mid);
        sprite(c, NET, q[0], q[1], 4, "#c1d1c8");
        for (let p = 0; p < 3; p++) {
          q = pt(L - 24, side(p, L));
          sprite(c, APP, q[0], q[1], 3, f.glow[p] > 0.02 ? "#e1f2ba" : "#96bea5");
        }
        f.items.forEach((s) => {
          const o = Math.max(0, Math.min(1, (s.a - 40) / 22, (L - 48 - s.a) / 24));
          const z = pt(s.a, side(s.app, s.a));
          sprite(
            c,
            s.stop < 0 ? PAGE : BUG,
            z[0],
            z[1],
            3,
            s.stop < 0 ? `rgba(220,235,182,${o})` : `rgba(255,146,106,${o})`,
          );
          if (s.mine) {
            c.fillStyle = `rgba(255,255,255,${o})`;
            [-1, 1].forEach((i) =>
              [-1, 1].forEach((j) => {
                c.fillRect(i < 0 ? z[0] - 23 : z[0] + 13, z[1] + j * 20 - 1, 10, 3);
                c.fillRect(z[0] + i * 22 - 1, j < 0 ? z[1] - 21 : z[1] + 12, 3, 10);
              }),
            );
          }
        });
        debris(c, "flow", "255,178,140");
      }
      }
      {
      const c = ctx("sim", all);
      if (c) {
        const W = w("sim");
        const m = sim;
        const y = 84;
        const by = 196;
        const sx = W * 0.36;
        const rx = W * 0.66;
        const gx = W - 40;
        const cell = W < 480 ? 9 : 14;
        const cols = W < 480 ? 9 : 14;
        const sw = cols * cell;
        const left = sx - sw / 2;
        const right = sx + sw / 2;
        c.fillStyle = "#a3b8a2";
        const dots = (x1: number, x2: number, yy: number) => {
          for (let x = x1; x < x2; x += 11) c.fillRect(x, yy - 1, 3, 3);
        };
        dots(50, left - 10, y);
        dots(right + 12, rx - 28, y);
        dots(rx + 30, gx - 18, y);
        dots(20, gx - 18, by);
        for (let yy = y + 32; yy < by; yy += 11) c.fillRect(20, yy, 3, 3);
        sprite(c, AGENT, 20, y, 3, "#14231c");
        const good = m.tested;
        const p = m.p;
        const lerp = (a: number, b: number, v: number) => a + (b - a) * ease(v);
        const scan = good ? Math.max(0, Math.min(1, (p - 1.3) / 2.3)) : 0;
        const on = good && p > 1.2;
        for (let r = 0; r < 7; r++)
          for (let q = 0; q < cols; q++) {
            const x = left + q * cell;
            const yy = y + (r - 3.5) * cell;
            const z = cell * 0.55;
            const done = on && q / cols < scan;
            const flip = (q * 7 + r * 5) % 23 === 3;
            if (done && flip) {
              c.strokeStyle = "#c4532b";
              c.lineWidth = 1.6;
              c.strokeRect(x + 0.8, yy + 0.8, z - 1.6, z - 1.6);
            } else {
              c.fillStyle = done ? "#17633d" : "#bccbb8";
              c.fillRect(x, yy, z, z);
            }
          }
        if (on && scan < 1) {
          c.fillStyle = "#17633d";
          c.fillRect(left + scan * sw - 3, y - 4 * cell, 2, cell * 8);
        }
        const have = good && p > 3.8 && p < 7.4;
        const rec = (x: number, yy: number, left2: number) => {
          c.fillStyle = "#ffffff";
          c.fillRect(x - 18, yy - 25, 36, 50);
          c.strokeStyle = "#17633d";
          c.lineWidth = 2;
          c.strokeRect(x - 18, yy - 25, 36, 50);
          c.fillStyle = "#8fb59d";
          c.fillRect(x - 11, yy - 16, 22, 4);
          c.fillRect(x - 11, yy - 8, 15, 4);
          c.fillStyle = "#17633d";
          c.fillRect(x - 11, yy + 10, 22 * left2, 6);
        };
        c.strokeStyle = "#a3b8a2";
        c.lineWidth = 2;
        c.setLineDash([4, 5]);
        c.strokeRect(rx - 18, y - 25, 36, 50);
        c.setLineDash([]);
        const mark = (x: number, yy: number, col: string) => {
          c.fillStyle = col;
          c.fillRect(x - 7, yy - 7, 14, 14);
          c.fillStyle = "#e8eedf";
          c.fillRect(x - 5, yy - 1, 10, 2);
          c.fillRect(x - 1, yy - 5, 2, 10);
        };
        const flash = m.ok < 1.1;
        const near = good && p > 6 && p < 7.6 ? lerp(rx, gx, (p - 6) / 1.4) : -99;
        for (let r = 0; r < 25; r++)
          for (let k = -1; k <= 1; k++) {
            const yy = 28 + r * 7.5;
            const open = opening(gx, [near]);
            if (Math.abs(yy - y) < 28 * open) continue;
            const wd = 14 + 70 * m.hit;
            const hit = m.hit < 0.8 && Math.abs(yy - by) < wd ? 1 - m.hit / 0.8 : 0;
            c.fillStyle = flash ? "#2fa566" : LIGHT[k + 1];
            c.fillRect(gx + k * 7.5 - 2.5, yy - 2.5, 5, 5);
            if (hit) {
              c.fillStyle = `rgba(255,146,106,${hit})`;
              c.fillRect(gx + k * 7.5 - 3, yy - 3, 6, 6);
            }
          }
        if (good && p < 1.3) mark(lerp(46, left - 14, p / 1.2), y, "#17633d");
        if (have) {
          const x =
            p < 4.7
              ? lerp(right, rx, (p - 3.8) / 0.9)
              : p < 6
                ? rx
                : lerp(rx, gx - 6, (p - 6) / 1.4);
          rec(x, y, 1 - (p - 3.8) / 9);
        }
        if (!good && p < 2.6) {
          if (p < 0.7) mark(21, lerp(y + 30, by, p / 0.7), "#c4532b");
          else
            mark(21 + (gx - 24 - 21) * ((p - 0.7) / 1.9), by, "#c4532b");
        }
        debris(c, "sim", "196,83,43");
      }
      }
      {
      const c = ctx("mode", all);
      if (c) {
        const W = w("mode");
        const gx = W * 0.5;
        const q = md;
        const y = 65;
        const block = modeRef.current;
        c.fillStyle = "rgba(166,207,181,.42)";
        for (let x = 0; x < W; x += 11)
          if (Math.abs(x - gx) > 19) c.fillRect(x, y - 1, 3, 3);
        gate(
          c,
          gx,
          y,
          14,
          opening(gx, q.items.filter((s) => !s.bad || !block).map((s) => s.x)),
          q.hits,
          block
            ? DARK
            : ["rgba(201,223,156,.45)", "rgba(150,200,165,.4)", "rgba(94,150,125,.4)"],
          "255,146,106",
        );
        q.items.forEach((s) => {
          sprite(c, s.bad ? BUG : PAGE, s.x, y, 3, s.bad ? "#ff926a" : "#dcebb6");
          if (s.mark) {
            c.fillStyle = "#ffd9a8";
            [-1, 1].forEach((i) =>
              [-1, 1].forEach((j) => {
                c.fillRect(i < 0 ? s.x - 23 : s.x + 13, y + j * 20 - 1, 10, 3);
                c.fillRect(s.x + i * 22 - 1, j < 0 ? y - 21 : y + 12, 3, 10);
              }),
            );
          }
        });
        debris(c, "mode", "255,178,140");
      }
      }
      const chart = (k: "r1" | "r2" | "r3", n: number, wrong: number) => {
        const g = ctx(k, all);
        if (!g) return;
        const W = w(k);
        const u = W < 500 ? 9 : 12;
        const z = u - 3;
        const cols = Math.floor(W / u);
        const show =
          pausedRef.current || matchMedia("(prefers-reduced-motion: reduce)").matches
            ? n
            : Math.ceil(n * ease(rev[k]));
        for (let i = 0; i < n; i++) {
          const x = (i % cols) * u;
          const y = Math.floor(i / cols) * u;
          if (i >= show) {
            g.fillStyle = "#e1e7dc";
            g.fillRect(x, y, z, z);
          } else if (i < n - wrong) {
            g.fillStyle = "#0f6a3a";
            g.fillRect(x, y, z, z);
          } else {
            g.strokeStyle = "#dd6530";
            g.lineWidth = 2;
            g.strokeRect(x + 1, y + 1, z - 2, z - 2);
          }
        }
      };
      chart("r1", pr.attacksStopped.total, pr.attacksStopped.total - pr.attacksStopped.count);
      chart("r2", pr.harmlessStopped.total, pr.harmlessStopped.count);
      chart("r3", pr.everydayStopped.total, pr.everydayStopped.count);
    };

    const tick = (n: number) => {
      raf = 0;
      if (pausedRef.current || document.hidden || !seen.size) return;
      if (last) step(Math.min((n - last) / 1000, 0.05));
      last = n;
      draw(false);
      raf = requestAnimationFrame(tick);
    };
    const go = () => {
      if (!raf && !pausedRef.current && !document.hidden && seen.size)
        raf = requestAnimationFrame(tick);
    };
    const onVis = () => go();
    document.addEventListener("visibilitychange", onVis);

    const fit = () => {
      d = Math.min(window.devicePixelRatio || 1, 2);
      tall = window.matchMedia("(max-width:700px)").matches;
      ([
        ["r1", pr.attacksStopped.total],
        ["r2", pr.harmlessStopped.total],
        ["r3", pr.everydayStopped.total],
      ] as const).forEach(([k, n]) => {
        const el = cv.current[k];
        if (!el || !el.clientWidth) return;
        const g = el.clientWidth < 500 ? 9 : 12;
        const h = Math.ceil(n / Math.floor(el.clientWidth / g)) * g + "px";
        if (el.style.height !== h) el.style.height = h;
      });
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
      pausedRef.current = true;
      queueMicrotask(() => setPaused(true));
    }
    go();

    return () => {
      sendRef.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      still.removeEventListener("change", onStill);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_CMD);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard not available */
    }
  };

  const pauseButton = (key: string) => (
    <button
      type="button"
      key={key}
      onClick={() => setPaused(!paused)}
      aria-label={paused ? "Play animation" : "Pause animation"}
      style={{
        font: "inherit",
        fontSize: 15,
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
        fontSize: 15,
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

  const resultRow = (
    key: "r1" | "r2" | "r3",
    s: { pct: string; line: string; goal: string; color: string; alt: string },
    label: string,
  ) => (
    <div
      style={{
        padding: "28px 0",
        borderTop: "1px solid #c4ccc1",
        display: "flex",
        flexWrap: "wrap",
        gap: "20px 56px",
      }}
    >
      <div style={{ flex: "1 1 280px", minWidth: 0 }}>
        <div
          style={{
            fontSize: 44,
            lineHeight: 1.1,
            letterSpacing: "-0.03em",
            fontWeight: 600,
            color: "#14231c",
          }}
        >
          {s.pct}
        </div>
        <div style={{ fontSize: 18, fontWeight: 500, color: "#14231c" }}>{label}</div>
        <div style={{ color: "#46554d", fontSize: 16 }}>{s.line}</div>
        <div style={{ marginTop: 6, fontWeight: 600, color: s.color }}>{s.goal}</div>
      </div>
      <div style={{ flex: "3 1 560px", minWidth: 0 }}>
        <canvas
          ref={register(key)}
          role="img"
          aria-label={s.alt}
          style={{ display: "block", width: "100%" }}
        />
      </div>
    </div>
  );

  function register(k: string) {
    return (el: HTMLCanvasElement | null) => {
      cv.current[k] = el;
    };
  }

  return (
    <div className="wafred">
      <style>{`
@media (max-width: 700px) {
  .wafred .wide-only { display: none !important; }
  .wafred .pad { padding: 28px 24px !important; }
  /* Phone: the checks stack down the left, each level with its gate. The
     !important is required — the base positions are inline styles. */
  .wafred .chk {
    left: 0 !important;
    top: auto !important;
    width: 44% !important;
    transform: translateY(-50%) !important;
    text-align: left;
  }
  .wafred .chk0 { top: 19% !important; }
  .wafred .chk1 { top: 32.5% !important; }
  .wafred .chk2 { top: 46% !important; }
  .wafred .chk3 { top: 59.5% !important; }
  .wafred .chk4 { top: 73% !important; }
  /* The flow's base height is an inline style, so this needs !important
     too — without it the gates stay packed in a 300px box. */
  .wafred .flow { height: 640px !important; }
  /* Compact phone hero: at 200% text zoom the Have-us-set-it-up button
     must stay clear of the mobile contact bar (R-621 bar-hides rule —
     a CTA under the bar band disables the bar's hit area). */
  .wafred .hero-band { padding-top: 24px !important; }
  .wafred .hero-title { font-size: clamp(34px, 9vw, 44px) !important; }
  .wafred .hero-desc { font-size: 15px !important; }
  .wafred .hero-actions { margin-top: 14px !important; }
}
@media (max-width: 360px) {
  /* 320-wide phones: the bar band starts at 513 of a 568-tall screen, so
     the hero must give back enough height that the repo button clears it
     (the brief CTA below the fold cannot ask the bar to yield). */
  .wafred .hero-band { padding-top: 16px !important; }
  .wafred .hero-title { font-size: clamp(26px, 8.1vw, 34px) !important; }
  .wafred .hero-eyebrow { margin-bottom: 8px !important; }
  .wafred .hero-desc { font-size: 14px !important; }
  .wafred .hero-actions { margin-top: 12px !important; }
  .wafred .hero-btn { padding: 11px 16px !important; font-size: 15px !important; }
}
      `}</style>

      <section
        className="aegis-hero"
        style={{ background: "#0b211d", color: "#f1f6ec" }}
      >
        <div
          className="hero-band"
          style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 24px 64px" }}
        >
          <nav
            aria-label="Breadcrumb"
            className="breadcrumbs"
            style={{ display: "flex", gap: 10, fontSize: 15, color: "#a9beb2" }}
          >
            <Link
              href="/"
              style={{ color: "#c1d1c8", padding: "6px 0", textUnderlineOffset: 4 }}
            >
              Home
            </Link>
            <span aria-hidden="true" style={{ padding: "6px 0" }}>/</span>
            <Link
              href="/products/"
              style={{ color: "#c1d1c8", padding: "6px 0", textUnderlineOffset: 4 }}
            >
              Products
            </Link>
            <span aria-hidden="true" style={{ padding: "6px 0" }}>/</span>
            <span style={{ padding: "6px 0" }} aria-current="page">
              Aegis WAF
            </span>
          </nav>
          <div
            style={{
              marginTop: 32,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: "28px 64px",
            }}
          >
            <h1
              className="hero-title"
              style={{
                flex: "1 1 560px",
                minWidth: 0,
                margin: 0,
                color: "#f1f6ec",
                fontSize: "clamp(42px, 5.4vw, 76px)",
                lineHeight: 1.02,
                letterSpacing: "-0.045em",
                fontWeight: 600,
              }}
            >
              <span
                className="hero-eyebrow"
                style={{
                  display: "block",
                  fontSize: "0.42em",
                  lineHeight: 1.3,
                  letterSpacing: "-0.03em",
                  color: "#c1d1c8",
                  marginBottom: 12,
                }}
              >
                Aegis WAF — v1.0.1 · free, open source (AGPL-3.0) · released
                2026-12-30
              </span>
              Visitors get in.{" "}
              <br />
              <span style={{ color: "#c9df9c" }}>Attacks are stopped.</span>
            </h1>
            <div style={{ flex: "1 1 380px", maxWidth: 500, minWidth: 0 }}>
              <p className="hero-desc" style={{ margin: 0, fontSize: 19, color: "#c1d1c8" }}>
                Aegis stands between the internet and the websites and apps
                you run yourself. It&rsquo;s free, open source and self-hosted.
                Let an AI agent help run it, or don&rsquo;t. It works fully
                without one.
              </p>
              <div
                className="hero-actions"
                style={{
                  marginTop: 18,
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <a
                  href="https://github.com/nextgridit-team/Aegis-WAF"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-btn"
                  style={{
                    display: "inline-block",
                    padding: "13px 22px",
                    border: "1px solid #8fb09b",
                    borderRadius: 8,
                    color: "#f1f6ec",
                    textDecoration: "none",
                    fontWeight: 600,
                  }}
                >
                  View the repo on GitHub
                </a>
                <Link
                  href="/contact/#brief"
                  data-hero-cta
                  className="hero-btn"
                  style={{
                    display: "inline-block",
                    padding: "13px 22px",
                    background: "#17633d",
                    borderRadius: 8,
                    color: "#ffffff",
                    textDecoration: "none",
                    fontWeight: 600,
                  }}
                >
                  Have us set it up
                </Link>
              </div>
            </div>
          </div>

          <div id="install" style={{ marginTop: 36 }}>
            <h2
              style={{
                margin: 0,
                fontSize: 21,
                lineHeight: 1.3,
                fontWeight: 600,
                color: "#f1f6ec",
              }}
            >
              Install it with one line. You&rsquo;ll need Docker.
            </h2>
            <div
              style={{
                marginTop: 12,
                background: "#061512",
                border: "1px solid #355345",
                borderRadius: 12,
                padding: "18px 20px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "14px 24px",
              }}
            >
              <code
                style={{
                  flex: "1 1 300px",
                  minWidth: 0,
                  fontFamily: "ui-monospace, Menlo, Consolas, monospace",
                  fontSize: 16,
                  lineHeight: 1.6,
                  color: "#dcebb6",
                  overflowWrap: "anywhere",
                }}
              >
                {INSTALL_CMD}
              </code>
              <button
                type="button"
                onClick={copy}
                style={{
                  font: "inherit",
                  fontSize: 16,
                  fontWeight: 600,
                  minHeight: 46,
                  minWidth: 96,
                  border: 0,
                  borderRadius: 8,
                  background: "#c9df9c",
                  color: "#112d24",
                  cursor: "pointer",
                }}
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div
              style={{
                marginTop: 10,
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "4px 32px",
                fontSize: 16,
              }}
            >
              <span style={{ color: "#c1d1c8" }}>
                It checks your computer and ports, downloads one version,
                creates the keys and starts Aegis.
              </span>
              <span style={{ display: "flex", flexWrap: "wrap", gap: "4px 24px" }}>
                <a
                  href="https://raw.githubusercontent.com/nextgridit-team/Aegis-WAF/main/install.sh"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: "#f1f6ec",
                    fontWeight: 600,
                    padding: "8px 0",
                    textDecoration: "underline",
                    textUnderlineOffset: 5,
                  }}
                >
                  Read the script first
                </a>
                <a
                  href="#get-started"
                  style={{
                    color: "#f1f6ec",
                    fontWeight: 600,
                    padding: "8px 0",
                    textDecoration: "underline",
                    textUnderlineOffset: 5,
                  }}
                >
                  What to do next
                </a>
              </span>
            </div>
            {/* Change 1: what `latest` means, and the finished-release
                choice. Commands verified against install.sh and
                docs/getting-started.md on main. */}
            <p
              style={{
                margin: "16px 0 0",
                fontSize: 16,
                color: "#c1d1c8",
                maxWidth: 760,
              }}
            >
              This installs <code>latest</code>, the newest build — it changes
              nightly and has features that are not in the finished release.
              For the newest finished release (v1.0.1) instead:
            </p>
            <code
              style={{
                display: "block",
                marginTop: 8,
                background: "#061512",
                border: "1px solid #355345",
                borderRadius: 8,
                padding: "12px 16px",
                fontFamily: "ui-monospace, Menlo, Consolas, monospace",
                fontSize: 14,
                lineHeight: 1.6,
                color: "#dcebb6",
                overflowWrap: "anywhere",
              }}
            >
              {STABLE_CMD}
            </code>
            <p style={{ margin: "8px 0 0", fontSize: 15, color: "#a9beb2" }}>
              <code>--local-only</code> keeps the dashboard on this computer;
              the finished release does not yet support automatic management
              HTTPS, so Docker installs of it stay local. To pin an exact
              version, pass <code>--version v1.0.1 --local-only</code> — the
              v1.0.1 tag&rsquo;s own README uses exactly that.{" "}
              <a
                href="https://github.com/nextgridit-team/Aegis-WAF/blob/main/docs/getting-started.md#choose-an-image-tag-and-update"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: "#f1f6ec",
                  fontWeight: 600,
                  textDecoration: "underline",
                  textUnderlineOffset: 4,
                }}
              >
                Choose an image tag and update
              </a>
            </p>
          </div>

          <div
            style={{
              marginTop: 48,
              paddingTop: 32,
              borderTop: "1px solid #355345",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "14px 28px",
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: 26,
                lineHeight: 1.25,
                letterSpacing: "-0.02em",
                fontWeight: 600,
                color: "#f1f6ec",
              }}
            >
              Throw something at it
            </h2>
            <div
              role="group"
              aria-label="Send a request"
              style={{ display: "flex", flexWrap: "wrap", gap: 8 }}
            >
              {KINDS.map((k) => (
                <button
                  type="button"
                  key={k.name}
                  onClick={() => sendRef.current?.(k)}
                  style={{
                    font: "inherit",
                    fontSize: 16,
                    fontWeight: 600,
                    minHeight: 46,
                    padding: "0 16px",
                    borderRadius: 8,
                    border: `1px solid ${k.stop < 0 ? "#8fb09b" : "#b9674c"}`,
                    background: "transparent",
                    color: k.stop < 0 ? "#dcebb6" : "#ffb79c",
                    cursor: "pointer",
                  }}
                >
                  {k.name}
                </button>
              ))}
            </div>
          </div>
          <div className="flow" style={{ position: "relative", marginTop: 28, height: 300 }}>
            <canvas
              ref={register("flow")}
              role="img"
              aria-label="Visitors and attackers pass five checks: valid request, allowed in, request rate, known attacks and your rules. Attackers break up at different checks. Visitors reach your apps."
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
              }}
            />
            {NAMES.map((name, n) => (
              <button
                type="button"
                key={name}
                className={`chk chk${n}`}
                onClick={() => setCheck(n)}
                aria-pressed={n === check}
                style={{
                  font: "inherit",
                  fontSize: 16,
                  lineHeight: 1.25,
                  fontWeight: 600,
                  minHeight: 46,
                  padding: "8px 10px",
                  border: 0,
                  borderRadius: 8,
                  cursor: "pointer",
                  position: "absolute",
                  top: 0,
                  width: "12.8%",
                  transform: "translateX(-50%)",
                  left: `${AT[n] * 100}%`,
                  background: n === check ? "#1a4a3d" : "transparent",
                  color: n === check ? "#f1f6ec" : "#c1d1c8",
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div
            style={{
              marginTop: 18,
              paddingTop: 20,
              borderTop: "1px solid #355345",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: "14px 48px",
            }}
          >
            <div style={{ flex: "1 1 420px", minWidth: 0, minHeight: 84 }}>
              <div
                style={{
                  fontSize: 24,
                  lineHeight: 1.25,
                  fontWeight: 600,
                  letterSpacing: "-0.02em",
                  color: "#c9df9c",
                }}
              >
                {NAMES[check]}
              </div>
              <div style={{ maxWidth: 560 }}>{CHECK_TEXT[check]}</div>
            </div>
            <div
              style={{
                flex: "1 1 340px",
                minWidth: 0,
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "8px 24px",
              }}
            >
              <div style={{ fontSize: 16 }}>
                <div
                  aria-live="polite"
                  className="flow-note"
                  style={{ fontWeight: 600, color: bad ? "#ff9f7c" : "#c9df9c" }}
                >
                  {note}
                </div>
                <div style={{ color: "#a9beb2", fontSize: 15 }}>
                  Illustration, not live traffic
                </div>
              </div>
              {pauseButton("flow")}
            </div>
          </div>
        </div>
      </section>

      <section style={{ background: "#ffffff", color: "#14231c" }}>
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "clamp(56px, 7vw, 88px) 24px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "40px 64px",
          }}
        >
          <div style={{ flex: "1 1 460px", minWidth: 0 }}>
            <h2
              style={{
                margin: 0,
                color: "#14231c",
                fontSize: "clamp(32px, 3.6vw, 46px)",
                lineHeight: 1.1,
                letterSpacing: "-0.03em",
                fontWeight: 600,
              }}
            >
              A guard at the door
            </h2>
            <p
              style={{
                margin: "18px 0 0",
                fontSize: 19,
                maxWidth: 560,
                color: "#14231c",
              }}
            >
              If you run something people can open in a browser, like a photo
              library, a shop or a company tool, strangers will test it for
              weak spots. Most of them are automated programs that never stop
              trying. Aegis looks at every request before your app sees it.
            </p>
            <ul style={{ margin: "24px 0 0", padding: 0, listStyle: "none", maxWidth: 560 }}>
              {[
                "Takes care of HTTPS certificates for you",
                "Shows what happened in a live view",
                "Runs as two containers, Aegis and PostgreSQL, on your own machine",
                "Managed in your browser",
              ].map((item, i, arr) => (
                <li
                  key={item}
                  style={{
                    padding: "12px 0",
                    color: "#14231c",
                    borderTop: "1px solid #dbe0d8",
                    borderBottom: i === arr.length - 1 ? "1px solid #dbe0d8" : undefined,
                  }}
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <figure style={{ flex: "1 1 520px", minWidth: 0, margin: 0 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/aegis/waf-live-page-top.png"
              width="1200"
              height="785"
              alt="The Aegis live page: a clear message about what is happening now, a world map of where traffic comes from, and the apps it reaches."
              style={{ display: "block", width: "100%", height: "auto", borderRadius: 16 }}
            />
            <figcaption style={{ marginTop: 10, fontSize: 15, color: "#46554d" }}>
              The live page, with made-up traffic.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Change 5: "Put a login in front of your apps", from the README. */}
      <section style={{ background: "#ffffff", color: "#14231c", borderTop: "1px solid #dbe0d8" }}>
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "clamp(48px, 5vw, 72px) 24px clamp(56px, 7vw, 88px)",
            display: "flex",
            flexWrap: "wrap",
            gap: "32px 64px",
          }}
        >
          <div style={{ flex: "1 1 300px", minWidth: 0 }}>
            <h2
              style={{
                margin: 0,
                color: "#14231c",
                fontSize: "clamp(28px, 3vw, 38px)",
                lineHeight: 1.15,
                letterSpacing: "-0.02em",
                fontWeight: 600,
              }}
            >
              Put a login in front of your apps
            </h2>
          </div>
          <div style={{ flex: "3 1 560px", minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 18, color: "#14231c" }}>
              Some apps have a weak login, or none at all. Aegis can ask
              people to sign in <strong>before</strong> they reach the app.
              You don&rsquo;t have to change the app.
            </p>
            <ul style={{ margin: "20px 0 0", padding: 0, listStyle: "none" }}>
              {[
                <>
                  <strong>Use the accounts you already have:</strong> Authentik,
                  Microsoft Entra ID, Google, or any other service that
                  supports OpenID Connect (OIDC). OpenLDAP and Active
                  Directory work too.
                </>,
                <>
                  <strong>Choose who gets in</strong>, app by app: only certain
                  groups, or everyone who can sign in. With Google,
                  &ldquo;everyone&rdquo; can mean any Google account, so limit
                  it there first.
                </>,
                <>
                  <strong>Multi-factor login</strong> comes from your sign-in
                  service, if it uses OIDC. MFA and session policy stay your
                  identity provider&rsquo;s responsibility.
                </>,
                <>
                  <strong>Stay in control:</strong> see who is signed in, and
                  end a session at any time. If the sign-in service is down,
                  nobody new gets in.
                </>,
              ].map((item) => (
                <li
                  key={item?.toString()}
                  style={{ padding: "12px 0", borderTop: "1px solid #dbe0d8", color: "#14231c" }}
                >
                  {item}
                </li>
              ))}
            </ul>
            <p style={{ margin: "16px 0 0", fontSize: 16, color: "#46554d" }}>
              The app&rsquo;s public address must be HTTPS through Aegis for
              the sign-in gate to work.{" "}
              <a
                href="https://github.com/nextgridit-team/Aegis-WAF/blob/main/docs/application-access.md"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#17633d", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 5 }}
              >
                Application access documentation
              </a>
            </p>
          </div>
        </div>
      </section>

      <section style={{ background: "#ffffff", color: "#14231c", borderBottom: "1px solid #dbe0d8" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 24px clamp(56px, 7vw, 88px)" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: "16px 48px",
            }}
          >
            <h2
              style={{
                flex: "1 1 420px",
                margin: 0,
                color: "#14231c",
                fontSize: "clamp(36px, 4.4vw, 58px)",
                lineHeight: 1.05,
                letterSpacing: "-0.04em",
                fontWeight: 600,
              }}
            >
              The prompt asks.{" "}
              <br />
              Aegis refuses.
            </h2>
            <p
              style={{
                flex: "1 1 380px",
                margin: 0,
                maxWidth: 500,
                fontSize: 18,
                color: "#46554d",
              }}
            >
              An agent with a prompt is asked to behave. Aegis holds the
              limits itself. An agent can&rsquo;t change protection until it
              has tested that exact change against recorded traffic.
            </p>
          </div>
          <div
            className="pad"
            style={{
              marginTop: 36,
              background: "#e8eedf",
              borderRadius: 16,
              padding: 40,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div style={{ position: "relative" }}>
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
                    left: "36%",
                    transform: "translateX(-50%)",
                  }}
                >
                  Simulation
                </span>
                <span
                  style={{
                    position: "absolute",
                    left: "66%",
                    transform: "translateX(-50%)",
                  }}
                >
                  Receipt
                </span>
                <span style={{ position: "absolute", right: 0 }}>Rules</span>
              </div>
              <canvas
                ref={register("sim")}
                role="img"
                aria-label="A tested change passes through a simulation, earns a short-lived receipt and is accepted into the live rules. An untested change goes straight to the live rules and is refused."
                style={{ display: "block", width: "100%", height: 230 }}
              />
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px 24px",
              }}
            >
              <p style={{ margin: 0, fontSize: 18, maxWidth: 780, color: "#14231c" }}>
                <strong style={{ fontWeight: 600 }}>
                  With a receipt, the change goes in. Without one, Aegis
                  refuses it.
                </strong>{" "}
                Each receipt works once, lasts two minutes, and fits only the
                exact change and configuration it was tested against.
              </p>
              {lightPause("sim")}
            </div>
          </div>
          <div
            style={{
              marginTop: 48,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
              gap: "36px 56px",
            }}
          >
            {[
              {
                h: "Off until a person turns it on",
                p: "There is no agent access at all until an administrator enables it.",
              },
              {
                h: "Keys that run out",
                p: "Each key covers chosen applications and source addresses, expires, and can be revoked on the next request. A tighten_only key can raise protections but never lower them.",
              },
              {
                h: "No new keys from an agent",
                p: "Even with every scope, an agent key can’t create keys or accounts.",
              },
              {
                h: "Every change is recorded",
                p: "The audit log names the key behind each action. If the log can’t be written, the action stops.",
              },
              {
                h: "A person can have the last word",
                // Change 3: Propose is newest build only, not in v1.0.1.
                p: "With a Propose key, an agent can only suggest a change for you to approve or reject. Propose keys are in the newest build only, not in v1.0.1.",
              },
              {
                h: "No AI inside",
                p: "No model and nothing in the request path. You choose your own agent, and Aegis decides what it’s allowed to do.",
              },
            ].map((item) => (
              <div key={item.h}>
                <h3
                  style={{
                    margin: 0,
                    fontSize: 21,
                    lineHeight: 1.3,
                    fontWeight: 600,
                    color: "#14231c",
                  }}
                >
                  {item.h}
                </h3>
                <p style={{ margin: "8px 0 0", color: "#46554d" }}>{item.p}</p>
              </div>
            ))}
          </div>
          <a
            href="https://github.com/nextgridit-team/Aegis-WAF/blob/main/docs/agent-access.md"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-block",
              marginTop: 28,
              padding: "10px 0",
              color: "#17633d",
              fontWeight: 600,
              textDecoration: "underline",
              textUnderlineOffset: 5,
            }}
          >
            Read the agent access documentation
          </a>
        </div>
      </section>

      <section style={{ background: "#ffffff", color: "#14231c" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "clamp(56px, 7vw, 88px) 24px" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: "16px 48px",
            }}
          >
            <h2
              style={{
                flex: "1 1 420px",
                margin: 0,
                color: "#14231c",
                fontSize: "clamp(32px, 3.6vw, 46px)",
                lineHeight: 1.1,
                letterSpacing: "-0.03em",
                fontWeight: 600,
              }}
            >
              Our test results,{" "}
              <br />
              hits and misses
            </h2>
            <p
              style={{
                flex: "1 1 380px",
                margin: 0,
                maxWidth: 500,
                fontSize: 18,
                color: "#46554d",
              }}
            >
              Default protection, tested {RES.date} with GoTestWAF and our own
              set of everyday requests. Each square is one request.
            </p>
          </div>
          <div
            style={{
              marginTop: 20,
              display: "flex",
              flexWrap: "wrap",
              gap: "6px 28px",
              fontSize: 15,
              color: "#46554d",
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <span aria-hidden="true" style={{ width: 10, height: 10, background: "#0f6a3a" }} />
              Handled correctly
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <span
                aria-hidden="true"
                style={{ width: 6, height: 6, border: "2px solid #dd6530" }}
              />
              Got it wrong
            </span>
          </div>

          {resultRow("r1", RES.attack, "of attacks stopped")}
          {resultRow("r2", RES.harmless, "of harmless tests stopped by mistake")}
          {resultRow("r3", RES.everyday, "of everyday requests stopped by mistake")}

          <div
            style={{
              marginTop: 56,
              display: "flex",
              flexWrap: "wrap",
              gap: "24px 56px",
            }}
          >
            <div style={{ flex: "1 1 280px", minWidth: 0 }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: 26,
                  lineHeight: 1.2,
                  letterSpacing: "-0.02em",
                  fontWeight: 600,
                  color: "#14231c",
                }}
              >
                What it adds in time
              </h3>
              <p style={{ margin: "8px 0 0", color: "#46554d", fontSize: 16 }}>
                One small request, on one PC, {RES.speedDate}
              </p>
            </div>
            <div
              style={{
                flex: "3 1 560px",
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              {[
                { label: "Straight to the app", v: RES.direct, rps: num(sp.direct.requestsPerSecond) },
                { label: "Through Aegis, no attack rules", v: RES.noRules, rps: num(sp.noRules.requestsPerSecond) },
                { label: "Through Aegis, attack rules on", v: RES.withRules, rps: num(sp.withRules.requestsPerSecond) },
              ].map((row) => (
                <div key={row.label}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
                    <span style={{ color: "#14231c" }}>{row.label}</span>
                    <span style={{ fontWeight: 600, color: "#14231c" }}>
                      {row.v.ms} ({row.rps}/s)
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    style={{
                      marginTop: 6,
                      height: 12,
                      width: row.v.width,
                      background: "#17633d",
                      borderRadius: "0 4px 4px 0",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
          <p style={{ margin: "28px 0 0", color: "#46554d", maxWidth: 760 }}>
            These are results from a lab, not a promise. Real attackers are
            harder to stop. The numbers come from{" "}
            <a
              href="https://github.com/nextgridit-team/Aegis-WAF#how-well-it-works"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#17633d", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 4 }}
            >
              the project&rsquo;s README
            </a>
            , and you can{" "}
            <a
              href="https://github.com/nextgridit-team/Aegis-WAF/blob/main/docs/benchmarks.md#readme-results"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#17633d", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 4 }}
            >
              repeat the tests yourself
            </a>
            .
          </p>
        </div>
      </section>

      <section id="get-started" style={{ background: "#0b211d", color: "#f1f6ec" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "clamp(56px, 7vw, 88px) 24px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "40px 64px", alignItems: "center" }}>
            <div style={{ flex: "1 1 420px", minWidth: 0 }}>
              <h2
                style={{
                  margin: 0,
                  color: "#f1f6ec",
                  fontSize: "clamp(32px, 3.6vw, 46px)",
                  lineHeight: 1.1,
                  letterSpacing: "-0.03em",
                  fontWeight: 600,
                }}
              >
                Once it&rsquo;s installed, watch before you block
              </h2>
              <ol
                style={{
                  margin: "18px 0 0",
                  paddingLeft: 24,
                  fontSize: 18,
                  color: "#c1d1c8",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  /* The site reset strips markers; the design shows 1-5. */
                  listStyle: "decimal outside",
                }}
              >
                <li>Open the dashboard with the address and setup code the installer shows you.</li>
                <li>Add a certificate.</li>
                <li>Add your app.</li>
                <li>Point its DNS at Aegis.</li>
                <li>Watch first. New apps start this way, so you can catch false alarms before anything is stopped.</li>
              </ol>
            </div>
            <div
              style={{
                flex: "1 1 520px",
                minWidth: 0,
                background: "#102f29",
                borderRadius: 16,
                padding: 24,
                boxSizing: "border-box",
              }}
            >
              <div role="group" aria-label="Protection mode" style={{ display: "flex", gap: 8 }}>
                {["Watching", "Blocking"].map((name, n) => (
                  <button
                    type="button"
                    key={name}
                    onClick={() => setMode(n)}
                    aria-pressed={n === mode}
                    style={{
                      font: "inherit",
                      fontSize: 16,
                      fontWeight: 600,
                      minHeight: 46,
                      padding: "0 20px",
                      borderRadius: 8,
                      border: "1px solid #587566",
                      cursor: "pointer",
                      background: n === mode ? "#c9df9c" : "transparent",
                      color: n === mode ? "#112d24" : "#f1f6ec",
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <canvas
                ref={register("mode")}
                role="img"
                aria-label="Requests reaching the gate. While watching, suspicious ones are marked and let through. While blocking, they are stopped."
                style={{ display: "block", width: "100%", height: 130, marginTop: 14 }}
              />
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "8px 24px",
                }}
              >
                <p aria-live="polite" style={{ margin: "10px 0", color: "#c1d1c8" }}>
                  {mode
                    ? "Suspicious requests are stopped at the gate."
                    : "Suspicious requests are marked, but nothing is stopped."}
                </p>
                {pauseButton("mode")}
              </div>
            </div>
          </div>
          <p
            style={{
              margin: "40px 0 0",
              fontSize: 16,
              color: "#a9beb2",
              maxWidth: 820,
            }}
          >
            <strong style={{ fontWeight: 600, color: "#f1f6ec" }}>
              Never put the dashboard on the public internet.
            </strong>{" "}
            Installing to Kubernetes, OKD or OpenShift is new and
            experimental. So is 64-bit ARM, including Raspberry Pi 4 and 5
            and Apple-silicon Macs.
          </p>
        </div>
      </section>

      <section style={{ background: "#ffffff", color: "#14231c" }}>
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
          <div style={{ flex: "1 1 300px", minWidth: 0 }}>
            <h2
              style={{
                margin: 0,
                color: "#14231c",
                fontSize: "clamp(32px, 3.6vw, 46px)",
                lineHeight: 1.1,
                letterSpacing: "-0.03em",
                fontWeight: 600,
              }}
            >
              What it doesn&rsquo;t do
            </h2>
            <p style={{ margin: "12px 0 0", color: "#46554d", fontSize: 18 }}>
              Stated plainly.
            </p>
          </div>
          <div
            style={{
              flex: "3 1 560px",
              minWidth: 0,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
              gap: "32px 48px",
            }}
          >
            {[
              {
                h: "Some keys can still lower protections",
                p: "An Enforce key can remove protections, and a Configuration key can change routing. Review what each key can reach.",
              },
              {
                h: "A passing simulation isn’t proof",
                p: "Traffic that was allowed before isn’t the same as traffic verified as legitimate.",
              },
              {
                h: "It isn’t anti-DDoS or a CDN",
                p: "It can’t stop attacks big enough to fill your internet connection, and it won’t speed up your site worldwide.",
              },
              {
                h: "No firewall catches everything",
                p: "Keep your apps updated and use strong passwords too.",
              },
            ].map((item) => (
              <div key={item.h}>
                <h3
                  style={{
                    margin: 0,
                    fontSize: 21,
                    lineHeight: 1.3,
                    fontWeight: 600,
                    color: "#14231c",
                  }}
                >
                  {item.h}
                </h3>
                <p style={{ margin: "8px 0 0", color: "#46554d" }}>{item.p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Change 7: "Is it right for you?", two lines from the README. */}
      <section style={{ background: "#ffffff", color: "#14231c", borderTop: "1px solid #dbe0d8" }}>
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "clamp(48px, 5vw, 72px) 24px clamp(56px, 7vw, 88px)",
            display: "flex",
            flexWrap: "wrap",
            gap: "32px 64px",
          }}
        >
          <div style={{ flex: "1 1 300px", minWidth: 0 }}>
            <h2
              style={{
                margin: 0,
                color: "#14231c",
                fontSize: "clamp(28px, 3vw, 36px)",
                lineHeight: 1.15,
                letterSpacing: "-0.02em",
                fontWeight: 600,
              }}
            >
              Is Aegis right for you?
            </h2>
          </div>
          <div style={{ flex: "3 1 560px", minWidth: 0, display: "grid", gap: 20 }}>
            <p style={{ margin: 0, fontSize: 18, color: "#14231c" }}>
              <strong>Yes, if</strong> you host your own apps at home or in a
              small team, can run Docker, and want to see and control who
              reaches them.
            </p>
            <p style={{ margin: 0, fontSize: 18, color: "#14231c" }}>
              <strong>Probably not, if</strong> you need protection against
              attacks big enough to fill your internet connection, a
              worldwide network that speeds up your site, or a service that
              someone else runs for you.
            </p>
          </div>
        </div>
      </section>

      <section style={{ background: "#ffffff", color: "#14231c", borderTop: "1px solid #dbe0d8" }}>
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "clamp(48px, 5vw, 72px) 24px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))",
            gap: "40px 64px",
          }}
        >
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: 28,
                lineHeight: 1.2,
                letterSpacing: "-0.02em",
                fontWeight: 600,
                color: "#14231c",
              }}
            >
              Young, and honest about it
            </h2>
            <p style={{ margin: "12px 0 0", maxWidth: 560, color: "#14231c" }}>
              Aegis is under active development, and the newest build keeps
              changing. For anything you rely on, choose the stable or a
              fixed version. Back up and read the release notes before you
              update. Aegis never updates itself.
            </p>
          </div>
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: 28,
                lineHeight: 1.2,
                letterSpacing: "-0.02em",
                fontWeight: 600,
                color: "#14231c",
              }}
            >
              Free and open source, AGPL
            </h2>
            <p style={{ margin: "12px 0 0", maxWidth: 560, color: "#14231c" }}>
              Use it at home or at work, for as many applications as you
              like. Keep the credit notice, and share your changes when you
              distribute a modified version or offer it over a network.
              Community rules and the agent skill are MIT.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0 24px" }}>
              <a
                href="https://github.com/nextgridit-team/Aegis-WAF/blob/main/LICENSE"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-block",
                  marginTop: 6,
                  padding: "10px 0",
                  color: "#17633d",
                  fontWeight: 600,
                  textDecoration: "underline",
                  textUnderlineOffset: 5,
                }}
              >
                Read the license
              </a>
              <a
                href="https://github.com/nextgridit-team/Aegis-WAF"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-block",
                  marginTop: 6,
                  padding: "10px 0",
                  color: "#17633d",
                  fontWeight: 600,
                  textDecoration: "underline",
                  textUnderlineOffset: 5,
                }}
              >
                Browse the repo
              </a>
            </div>
          </div>
        </div>
      </section>

      <section style={{ background: "#12281f", color: "#f2f5ee" }}>
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "clamp(56px, 6vw, 80px) 24px",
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
                fontSize: 34,
                lineHeight: 1.15,
                letterSpacing: "-0.03em",
                fontWeight: 600,
                color: "#f2f5ee",
              }}
            >
              Want us to set it up?
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 18,
                color: "#d3ddd4",
                maxWidth: 500,
              }}
            >
              NextGridIT, the company behind Aegis, does that as paid work.
            </p>
            <div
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
                Tell us what you need
              </Link>
              <Link
                href="/case-studies/"
                style={{
                  color: "#f2f5ee",
                  fontWeight: 600,
                  padding: "10px 0",
                  textDecoration: "underline",
                  textUnderlineOffset: 5,
                }}
              >
                See case studies
              </Link>
            </div>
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
                fontSize: 34,
                lineHeight: 1.15,
                letterSpacing: "-0.03em",
                fontWeight: 600,
                color: "#f2f5ee",
              }}
            >
              Built your own agent tools?
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 18,
                color: "#d3ddd4",
                maxWidth: 520,
              }}
            >
              We&rsquo;ll check one MCP server or agent API: access and
              credentials, tool permissions, input handling, prompt-injection
              paths and logging.
            </p>
            <Link
              href="/services/ai-security/#mcp-server-security-review"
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
              MCP Server Security Review
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
