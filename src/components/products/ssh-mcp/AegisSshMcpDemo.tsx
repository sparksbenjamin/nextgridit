"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { check } from "@/lib/ssh-mcp-checker";

// Port of Ben's aegis-ssh-mcp-page-2026-12-31 design (a design, not
// instructions). One client component holds the interactive body; the
// page owns metadata, schema and the visible breadcrumb.
//
// The demo decides with the REAL checker (src/lib/ssh-mcp-checker.ts,
// ported from the product's Go code) against the REAL readonly-safe
// rules file (src/rules/aegis-ssh-mcp/readonly-safe.json, unmodified
// from the product repo). Nothing typed here is sent or run anywhere.

const MONO = "ui-monospace, Menlo, Consolas, monospace";

// ---- colors (pinned for both themes; the sections carry their own) ----
const C = {
  ink: "#14231c",
  soft: "#46554d",
  page: "#f7f8f5",
  white: "#ffffff",
  line: "#dbe0d8",
  green: "#17633d",
  dark: "#0b211d",
  darkDeep: "#061512",
  darkLine: "#355345",
  darkText: "#f1f6ec",
  darkSoft: "#c1d1c8",
  darkFaint: "#a9beb2",
  lime: "#c9df9c",
  limeInk: "#112d24",
  cardWarm: "#f6e9e2",
  cardCool: "#e8eedf",
  warm: "#a33f1c",
  warmPaint: "#ff9f7c",
};

type LogRow = {
  program: string; // the executable, or "unclassified"
  decision: "PASS" | "FAIL";
  actor: string;
  host: string;
  duration: string;
  reason: string; // the agent's stated reason, logged as untrusted text
};

type VerdictState = {
  head: string;
  why: string;
  color: string;
};

// The gateway's audit record (internal/audit/logger.go) never stores
// the command, its arguments or its output: the program name (or
// "unclassified" when shell tricks are refused at parse time), the
// decision, a caller label, the host, the time and the duration.
function classify(cmd: string, verdict: { passed: boolean; reason: string }) {
  let program = "unclassified";
  try {
    const m = cmd.trim().match(/^([A-Za-z0-9_.-]+)/);
    if (m) program = m[1];
  } catch {
    /* unclassified */
  }
  return {
    program,
    decision: verdict.passed ? ("PASS" as const) : ("FAIL" as const),
  };
}

// Over HTTP/SSE the real caller label is "key:" plus a short hash of
// the bearer token (internal/audit/logger.go); this value is
// obviously made up.
const ACTOR = "key:4f9c2a1b7d3e";
const SEED_LOG: LogRow[] = [
  { program: "uptime", decision: "PASS", actor: ACTOR, host: "docker", duration: "45 ms", reason: "check load after the alert" },
  { program: "df", decision: "PASS", actor: ACTOR, host: "docker", duration: "42 ms", reason: "check disk space" },
  { program: "cat", decision: "FAIL", actor: ACTOR, host: "docker", duration: "0 ms", reason: "read the password file" },
  { program: "unclassified", decision: "FAIL", actor: ACTOR, host: "docker", duration: "0 ms", reason: "chain two commands" },
];

export function AegisSshMcpDemo() {
  const [verdict, setVerdict] = useState<VerdictState>({
    head: "Your move",
    why: "Type a command above, or pick one. A few examples run on their own until you do.",
    color: C.lime,
  });
  const [log, setLog] = useState<LogRow[]>(SEED_LOG);
  const [said, setSaid] = useState("");
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [inputValue, setInputValue] = useState("");

  const laneRef = useRef<HTMLCanvasElement | null>(null);
  const inputElRef = useRef<HTMLInputElement | null>(null);
  const pausedRef = useRef(false);
  const touchedRef = useRef(false);

  // mutable simulation state
  const sim = useRef({
    t: 0,
    turn: 0,
    wait: 1.2,
    job: null as null | {
      cmd: string;
      res: { passed: boolean; reason: string };
      mine: boolean;
      a: number;
      open: number;
      gate: number;
    },
    pill: 100,
    hits: [[], [], []] as number[][],
    bits: { lane: [] as { x: number; y: number; vx: number; vy: number; age: number }[] },
    seen: new Set<Element>(),
    d: 1,
    tall: false,
    last: 0,
    raf: 0,
  });
  const resumeRef = useRef<null | (() => void)>(null);

  const examples = [
    "uptime",
    "cat /etc/shadow",
    "uptime && id",
    "ps aux | grep nginx",
    "rm -rf /",
    "systemctl status nginx",
  ];

  // ---- the engine ------------------------------------------------------
  const finish = useCallback(() => {
    const s = sim.current;
    const j = s.job;
    if (!j) return;
    s.job = null;
    const name = ["the token check", "the shell check", "the host rules"][j.gate] ?? "the check";
    const v: VerdictState = j.res.passed
      ? {
          head: "Allowed",
          why: "It ran in a fresh session, and the session closed.",
          color: C.lime,
        }
      : {
          head: "Refused at " + name,
          why:
            j.gate === 0
              ? "That token doesn't belong to this host. It was refused with a 401 before the audit logger, so no row is written."
              : j.res.reason + " No SSH connection was opened.",
          color: C.warmPaint,
        };
    setVerdict(v);
    if (j.mine) setSaid(v.head + ". " + v.why);
    // the audit row: program name (unclassified for parse refusals),
    // decision, caller, host, duration — never the command itself
    if (j.gate !== 0) {
      // a parse/shell refusal is "unclassified" in the real audit log
      // (internal/audit/logger.go); a rules refusal logs the program name
      const cls =
        j.gate === 1
          ? { program: "unclassified", decision: "FAIL" as const }
          : classify(j.cmd, j.res);
      setLog((prev) =>
        [
          {
            ...cls,
            actor: ACTOR,
            host: "docker",
            duration: j.res.passed ? `${20 + Math.floor(Math.random() * 40)} ms` : "0 ms",
            reason: `run ${j.cmd.split(" ")[0]} as a demo`,
          },
          ...prev,
        ].slice(0, 5),
      );
    }
    s.wait = 2.6;
  }, []);

  const run = useCallback(
    (cmd: string, mine: boolean, badToken = false) => {
      const s = sim.current;
      const res = badToken
        ? { passed: false, reason: "That token doesn't belong to this host." }
        : check(cmd);
      if (mine) touchedRef.current = true;
      s.pill = label(cmd).length * 9.7 + 30;
      s.job = {
        cmd,
        res,
        mine,
        a: 0,
        open: 0,
        gate: res.passed ? 3 : badToken ? 0 : gateFor(cmd, res),
      };
      if (pausedRef.current) {
        finish();
        return;
      }
      if (mine)
        setVerdict({ head: "Checking…", why: cmd, color: C.darkText });
      // kick the loop even when nothing is on screen (user-typed job)
      resumeRef.current?.();
    },
    [finish],
  );

  useEffect(() => {
    const s = sim.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const onStill = () => {
      pausedRef.current = still.matches;
      queueMicrotask(() => setPaused(still.matches));
    };
    onStill();
    still.addEventListener("change", onStill);

    const at = [0.17, 0.35, 0.53];

    const step = (dt: number) => {
      s.t += dt;
      const old = (l: number[]) => l.map((a) => a + dt).filter((a) => a < 0.8);
      for (const k of ["lane"] as const) {
        s.bits[k].forEach((b) => {
          b.age += dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        });
        s.bits[k] = s.bits[k].filter((b) => b.age < 0.6);
      }
      s.hits = s.hits.map(old) as number[][];
      const live = s.seen.has(laneRef.current as Element);
      const el = laneRef.current;
      // the path runs vertically on phones: its length is the lane's
      // HEIGHT when tall, not its width (round 1, item 2)
      const L = el ? (s.tall ? el.clientHeight : el.clientWidth) : 1200;
      if (live && !s.job && !touchedRef.current) {
        s.wait -= dt;
        if (s.wait <= 0) run(examples[s.turn++ % examples.length], false);
      }
      const j = s.job;
      // A user-typed command completes even when the lane is off
      // screen — the verdict and audit row must not hang on scroll
      // position. The auto-demo runs only while the lane is visible.
      const jobLive = live || (j?.mine ?? false);
      if (jobLive && j) {
        s.pill = label(j.cmd).length * 9.7 + 30;
        const half = s.tall ? 18 : s.pill / 2;
        if (!j.a) j.a = (s.tall ? 60 : 50) + half;
        const end = s.tall ? L * 0.76 : L * 0.79;
        if (j.gate < 3 && j.a >= at[j.gate] * L - half - 16) {
          s.hits[j.gate].push(0);
          const p = pt(s, at[j.gate] * L - 20, s.tall ? 0 : 145);
          burst(s, "lane", p[0], p[1], s.tall);
          finish();
        } else if (j.a < end) j.a = Math.min(end, j.a + (s.tall ? 210 : L * 0.27) * dt);
        else {
          j.open += dt;
          if (j.open > 1.9) finish();
        }
      }
    }

    const fit = () => {
      s.d = Math.min(window.devicePixelRatio || 1, 2);
      s.tall = window.matchMedia("(max-width:700px)").matches;
      for (const el of [laneRef.current]) {
        if (!el) continue;
        const w = Math.round(el.clientWidth * s.d);
        const h = Math.round(el.clientHeight * s.d);
        if (el.width !== w || el.height !== h) {
          el.width = w;
          el.height = h;
        }
      }
    };

    const draw = (all: boolean) => {
      if (!s.d) return;
      const AGENT = [".....a.....", ".....a.....", ".aaaaaaaaa.", ".a.......a.", "aa.aa.aa.aa", "aa.aa.aa.aa", ".a.......a.", ".a..aaa..a.", ".aaaaaaaaa."];
      const HOST = ["aaaaaaaaaaa", "a.a.......a", "aaaaaaaaaaa", "...........", "aaaaaaaaaaa", "a.a.......a", "aaaaaaaaaaa"];
      const KEY = [".aaa.......", "aa.aa......", "a...aaaaaaa", "aa.aa...a.a", ".aaa....a.a"];
      const CMD = ["a........", ".a.......", "..a......", ".a.......", "a...aaaaa"];
      const DARKC = ["rgb(201,223,156)", "rgb(150,200,165)", "rgb(94,150,125)"];
      const sprite = (c: CanvasRenderingContext2D, m: string[], x: number, y: number, u: number, fill: string) => {
        c.fillStyle = fill;
        const x0 = Math.round(x - (m[0].length * u) / 2);
        const y0 = Math.round(y - (m.length * u) / 2);
        m.forEach((row, j) => {
          for (let i = 0; i < row.length; i++) if (row[i] === "a") c.fillRect(x0 + i * u, y0 + j * u, u, u);
        });
      };
      const gate = (
        c: CanvasRenderingContext2D,
        a: number,
        mid: number,
        rows: number,
        gap: number,
        hits: number[],
        cols: string[],
        flash: string,
      ) => {
        for (let r = 0; r < rows; r++)
          for (let k = -1; k <= 1; k++) {
            const dy = (r - (rows - 1) / 2) * 7.5;
            if (Math.abs(dy) < gap) continue;
            let f = 0;
            hits.forEach((h) => {
              const w = 14 + 80 * h;
              if (Math.abs(dy) < w) f = Math.max(f, (1 - (Math.abs(dy) / w) * 0.5) * (1 - h / 0.8));
            });
            const p = s.tall ? [mid + dy, a + k * 7.5] : [a + k * 7.5, mid + dy];
            const z = 5 + f * 1.5;
            c.fillStyle = cols[k + 1];
            c.fillRect(p[0] - z / 2, p[1] - z / 2, z, z);
            if (f > 0.03) {
              c.fillStyle = `rgba(${flash},${f})`;
              c.fillRect(p[0] - z / 2, p[1] - z / 2, z, z);
            }
          }
      };
      const ctx = (el: HTMLCanvasElement | null) => {
        if (!el || el.width === 0 || (!all && !s.seen.has(el))) return null;
        const c = el.getContext("2d");
        if (!c) return null;
        c.setTransform(s.d, 0, 0, s.d, 0, 0);
        c.clearRect(0, 0, el.clientWidth, el.clientHeight);
        return c;
      };
      const ease = (v: number) => {
        const q = Math.max(0, Math.min(1, v));
        return q * q * (3 - 2 * q);
      };

      { const c = ctx(laneRef.current);
      if (c) {
        const el = laneRef.current!;
        const W = el.clientWidth || 1200;
        const H = el.clientHeight || 250;
        const L = s.tall ? H : W;
        const mid = s.tall ? W * 0.67 : 145;
        const atL = [0.17, 0.35, 0.53];
        const j = s.job;
        const s0 = s.tall ? L * 0.66 : L * 0.68;
        const s1 = s.tall ? L * 0.86 : L * 0.9;
        c.fillStyle = "rgba(166,207,181,.42)";
        for (let a = 52; a < L - 44; a += 11) {
          if (atL.some((v) => Math.abs(v * L - a) < 19) || (a > s0 - (s.tall ? 44 : 8) && a < s1 + 8)) continue;
          const q = s.tall ? [mid, a] : [a, mid];
          c.fillRect(q[0] - 1, q[1] - 1, 3, 3);
        }
        const half = j ? (s.tall ? 18 : s.pill / 2) : 0;
        atL.forEach((v, n) => {
          const a = v * L;
          const near = j && j.gate > n ? Math.max(0, Math.min(1, (half + 44 - Math.abs(j.a - a)) / 24)) : 0;
          gate(
            c,
            a,
            mid,
            17,
            near * (s.tall ? 1 : 24) + (s.tall && near ? near * Math.min(62, (s.pill || 0) / 2) : 0),
            s.hits[n],
            DARKC,
            "255,146,106",
          );
        });
        let q = s.tall ? [mid, 24] : [24, mid];
        sprite(c, AGENT, q[0], q[1], 4, "#f1f6ec");
        q = s.tall ? [mid, L - 24] : [L - 24, mid];
        sprite(c, HOST, q[0], q[1], 3, j && j.open > 0.3 ? "#e1f2ba" : "#96bea5");
        const open = j && j.res.passed ? ease((j.a - atL[2] * L - half) / 40) : 0;
        const b = s.tall ? 92 : 62;
        const A = s.tall ? [mid - b, s0] : [s0, mid - b];
        const B = s.tall ? [mid + b, s1] : [s1, mid + b];
        if (open > 0) {
          c.fillStyle = `rgba(6,21,18,${open})`;
          c.fillRect(A[0], A[1], B[0] - A[0], B[1] - A[1]);
          c.strokeStyle = `rgba(201,223,156,${open})`;
          c.lineWidth = 2;
          c.strokeRect(A[0], A[1], B[0] - A[0], B[1] - A[1]);
        } else {
          c.strokeStyle = "rgba(143,176,155,.6)";
          c.lineWidth = 2;
          c.setLineDash([4, 6]);
          c.strokeRect(A[0], A[1], B[0] - A[0], B[1] - A[1]);
          c.setLineDash([]);
        }
        if (j && j.open > 0)
          [0.8, 0.5, 0.65].forEach((v, k) => {
            c.fillStyle = "#c9df9c";
            const y = s.tall ? B[1] - 40 : B[1] - 38;
            const x = s.tall ? A[0] + 16 : A[0] + 16;
            c.fillRect(x, y + k * 10, (B[0] - A[0] - 32) * v * Math.max(0, Math.min(1, (j.open - 0.2 - k * 0.3) / 0.35)), 4);
          });
        if (j && j.a) {
          const p = s.tall ? [mid, j.a] : [j.a, mid];
          const y = p[1] - (j.open > 0 ? 14 : 0);
          const w = s.pill;
          c.fillStyle = "#f1f6ec";
          c.fillRect(p[0] - w / 2, y - 18, w, 36);
          c.fillStyle = "#0b211d";
          c.font = `600 16px ${MONO}`;
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(label(j.cmd), p[0], y + 1);
        }
        s.bits.lane.forEach((bt) => {
          c.fillStyle = `rgba(255,178,140,${1 - bt.age / 0.6})`;
          c.fillRect(bt.x, bt.y, 4, 4);
        });
      } }
    };

    const tick = (n: number) => {
      s.raf = 0;
      // keep ticking while a user-typed command is in flight, even if
      // every canvas is off screen — the verdict must resolve
      const userJob = s.job?.mine ?? false;
      if (pausedRef.current || document.hidden || (!s.seen.size && !userJob)) return;
      if (s.last) step(Math.min((n - s.last) / 1000, 0.05));
      s.last = n;
      draw(false);
      s.raf = requestAnimationFrame(tick);
    };
    const go = () => {
      const userJob = s.job?.mine ?? false;
      if (!s.raf && !pausedRef.current && !document.hidden && (s.seen.size || userJob)) {
        s.last = 0;
        s.raf = requestAnimationFrame(tick);
      }
    };
    resumeRef.current = go;

    const onVis = () => go();
    document.addEventListener("visibilitychange", onVis);
    fit();
    // expose the drawn gate centres (path px) so tests can compare them
    // with the visible labels (round 1, item 2)
    const markGates = () => {
      const el = laneRef.current;
      if (!el) return;
      const L = s.tall ? el.clientHeight : el.clientWidth;
      el.dataset.gates = JSON.stringify([0.17, 0.35, 0.53].map((v) => Math.round(v * L)));
      el.dataset.pathLength = String(Math.round(L));
    };
    markGates();
    const ro0 = new ResizeObserver(markGates);
    if (laneRef.current) ro0.observe(laneRef.current);
    for (let k = 0; k < 1530; k++) step(0.03);
    const ro = new ResizeObserver(() => {
      fit();
      draw(true);
    });
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? s.seen.add(e.target) : s.seen.delete(e.target)));
      go();
    });
    for (const el of [laneRef.current]) {
      if (el) {
        ro.observe(el);
        io.observe(el);
      }
    }
    draw(true);

    return () => {
      cancelAnimationFrame(s.raf);
      ro.disconnect();
      ro0.disconnect();
      io.disconnect();
      still.removeEventListener("change", onStill);
      document.removeEventListener("visibilitychange", onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finish, run]);

  useEffect(() => {
    pausedRef.current = paused;
    resumeRef.current?.();
  }, [paused]);

  const runTyped = () => {
    const v = inputValue.trim();
    if (v) run(v, true);
    else inputElRef.current?.focus();
  };

  const stopLabels = [
    { name: "Token", cls: "sshmcp-stp0" },
    { name: "No shell tricks", cls: "sshmcp-stp1" },
    { name: "Host rules", cls: "sshmcp-stp2" },
    { name: "Fresh session", cls: "sshmcp-stp3" },
  ];

  const INSTALL_CMD =
    "curl -fsSL https://raw.githubusercontent.com/nextgridit-team/Aegis-SSH-MCP/main/install.sh | sh";

  const copyClone = () => {
    const done = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };
    try {
      navigator.clipboard.writeText(INSTALL_CMD).then(done, () => {});
    } catch {
      /* clipboard not available */
    }
  };

  return (
    <div className="sshmcp-page">
      <section className="sshmcp-hero">
        <div className="sshmcp-hero-inner">
        <nav className="sshmcp-crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/products/">Products</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Aegis SSH-MCP</span>
        </nav>
        <div className="sshmcp-hero-grid sshmcp-hero-grid-r2">
          <h1 className="sshmcp-h1">
            <span className="sshmcp-h1-label">Aegis SSH-MCP</span>
            Your agent runs commands.{" "}
            <br />{" "}
            <span className="sshmcp-h1-accent">It never gets a shell.</span>
          </h1>
          <div className="sshmcp-hero-side">
            <p className="sshmcp-hero-lead">
              Let an AI agent run approved SSH commands on your Linux hosts, without
              handing it a terminal or your keys. Free, open source and self-hosted.
            </p>
            <a
              className="sshmcp-repo"
              href="https://github.com/nextgridit-team/Aegis-SSH-MCP"
              target="_blank"
              rel="noopener noreferrer"
            >
              View the repo on GitHub
            </a>
          </div>
        </div>

        <div className="sshmcp-install" id="quick-start-hero">
          <h2 className="sshmcp-install-h">
            Install it with one line. You&rsquo;ll need Docker.
          </h2>
          <p className="sshmcp-install-sub">
            It asks for your first host, creates a key and token just for it,
            and has you confirm the host&rsquo;s fingerprint.
          </p>
          <div className="sshmcp-clonebox">
            <code>{INSTALL_CMD}</code>
            <button type="button" className="sshmcp-copy" onClick={copyClone}>
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <div className="sshmcp-install-note">
            <a
              className="sshmcp-nextsteps"
              href="https://raw.githubusercontent.com/nextgridit-team/Aegis-SSH-MCP/main/install.sh"
              target="_blank"
              rel="noopener noreferrer"
            >
              Read the script first
            </a>
            <a className="sshmcp-nextsteps" href="#quick-start">
              What to do next
            </a>
          </div>
        </div>
        </div>
      </section>

      <section className="sshmcp-try-section">
        <div className="sshmcp-hero-inner">
    <div className="sshmcp-demo">
      <style>{`
        .sshmcp-demo input::placeholder{color:#8fa79a}
        .sshmcp-demo input:focus-visible{outline:3px solid ${C.lime};outline-offset:2px}
        .sshmcp-demo .lane{height:240px;position:relative;margin-top:28px}
        .sshmcp-demo .stp{position:absolute;top:22px;transform:translateX(-50%);text-align:center;white-space:nowrap;font-size:16px;line-height:1.25;font-weight:600;color:#dce7df}
        .sshmcp-demo .sshmcp-stp0{left:17%}
        .sshmcp-demo .sshmcp-stp1{left:35%}
        .sshmcp-demo .sshmcp-stp2{left:53%}
        .sshmcp-demo .sshmcp-stp3{left:79%;color:${C.lime}}
        @media (max-width:700px){
          .sshmcp-demo .lane{height:620px !important}
          .sshmcp-demo .stp{left:0;width:32%;top:0;transform:translateY(-50%);text-align:left;white-space:normal}
          .sshmcp-demo .sshmcp-stp0{top:17%}
          .sshmcp-demo .sshmcp-stp1{top:35%}
          .sshmcp-demo .sshmcp-stp2{top:53%}
          .sshmcp-demo .sshmcp-stp3{top:62.5%;width:auto;left:67%;transform:translate(-50%,-50%)}
        }
      `}</style>

      <h2 className="sshmcp-try">Be the agent. Try to break out.</h2>
      <label htmlFor="cmd" className="sshmcp-label">
        Type any Linux command. The gateway checks it against a read-only rule profile.
        This demo uses the bundled readonly-safe profile. On your hosts, you choose the rules.
      </label>
      <div className="sshmcp-runrow">
        <input
          id="cmd"
          ref={inputElRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") runTyped();
          }}
          type="text"
          maxLength={120}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="cat /etc/shadow"
          aria-label="Type a Linux command for the gateway to check"
        />
        <button type="button" className="sshmcp-primary" onClick={runTyped}>
          Run it
        </button>
      </div>
      <div role="group" aria-label="Example commands" className="sshmcp-examples">
        {examples.map((name) => (
          <button key={name} type="button" className="sshmcp-chip" onClick={() => { setInputValue(name); run(name, true); }}>
            {name}
          </button>
        ))}
        <button
          type="button"
          className="sshmcp-chip"
          onClick={() => {
            setInputValue("");
            run("uptime", true, true);
          }}
        >
          Use the wrong token
        </button>
      </div>

      <div className="lane">
        <canvas
          ref={laneRef}
          role="img"
          aria-label="A command travels from the agent through three checks: token, no shell tricks and host rules. Only then does a fresh session open to the host. Refused commands break up at the check that stopped them. A simulation — nothing typed is sent or run anywhere."
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" } as CSSProperties}
        />
        {stopLabels.map((k) => (
          <div key={k.name} className={`stp ${k.cls}`}>
            {k.name}
          </div>
        ))}
      </div>

      <div className="sshmcp-results">
        <div className="sshmcp-verdict">
          <div className="sshmcp-verdict-head" style={{ color: verdict.color }}>
            {verdict.head}
          </div>
          <div className="sshmcp-verdict-why">{verdict.why}</div>
          <div aria-live="polite" className="sshmcp-sr">
            {said}
          </div>
        </div>
        <div className="sshmcp-audit">
          <div className="sshmcp-audit-head">
            <h3>Audit log</h3>
            <button
              type="button"
              className="sshmcp-chip"
              aria-label={paused ? "Play animation" : "Pause animation"}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? "Play" : "Pause"}
            </button>
          </div>
          <ul className="sshmcp-log">
            {log.map((l, i) => (
              <li key={`${l.program}-${i}`}>
                <span className="sshmcp-log-left">
                  <span
                    aria-hidden="true"
                    className="sshmcp-log-dot"
                    style={{
                      borderColor: l.decision === "PASS" ? C.lime : C.warmPaint,
                      background: l.decision === "PASS" ? C.lime : "transparent",
                    }}
                  />
                  <code>{l.program}</code>
                  <span className="sshmcp-log-meta">{l.actor} · {l.host} · {l.duration}</span>
                <span className="sshmcp-log-reason">reason: “{l.reason}”</span>
                </span>
                <span className="sshmcp-log-decision" style={{ color: l.decision === "PASS" ? C.lime : C.warmPaint }}>
                  {l.decision}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="sshmcp-note">
        A simulation in your browser. Nothing you type is sent or run anywhere.
      </p>
        </div>
        </div>
      </section>
    </div>
  );
}

// helpers shared with the engine closure
function label(cmd: string) {
  const n = simTall() ? 17 : 24;
  return cmd.length > n ? cmd.slice(0, n - 1) + "…" : cmd;
}
function simTall() {
  return typeof window !== "undefined" && window.matchMedia("(max-width:700px)").matches;
}
function pt(s: { tall: boolean }, a: number, b: number): [number, number] {
  return s.tall ? [b, a] : [a, b];
}
function burst(
  s: { bits: { lane: { x: number; y: number; vx: number; vy: number; age: number }[] } },
  k: "lane",
  x: number,
  y: number,
  down: boolean,
) {
  for (let j = 0; j < 26; j++) {
    const a = (down ? -Math.PI / 2 : Math.PI) + (Math.random() - 0.5) * 2.8;
    const v = 30 + Math.random() * 110;
    s.bits[k].push({
      x: x + (Math.random() - 0.5) * 20,
      y: y + (Math.random() - 0.5) * 20,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      age: 0,
    });
  }
}
function gateFor(cmd: string, res: { passed: boolean; reason: string }): number {
  // 0 token (never used here), 1 shell/parse, 2 host rules
  if (/operator|substitution|unclosed|empty|control characters|pipe/i.test(res.reason)) return 1;
  return 2;
}
