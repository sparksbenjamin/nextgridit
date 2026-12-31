// Browser port of the Aegis SSH-MCP command checker.
//
// This mirrors the Go code so the on-page demo decides exactly the way
// the gateway does:
//   - internal/command/command.go — Parse: pipeline splitting, shell
//     operator rejection, shlex-style tokenization, control-character
//     rejection, shell-safe normalization;
//   - internal/rules/engine.go — Validate: executable blacklist,
//     argument blacklist, command blacklist, then the whitelists, all
//     against the FIRST pipeline segment; later segments may only be
//     the sanctioned read-only filters (grep/head/tail/sort/uniq/wc/
//     cut/tr) with option-only arguments.
//
// The rule profile is the unmodified rules/readonly-safe.json from the
// product repo (see src/rules/aegis-ssh-mcp/SOURCE.md). Nothing typed
// on the page leaves the browser.

import profile from "@/rules/aegis-ssh-mcp/readonly-safe.json";

export type Segment = {
  raw: string;
  tokens: string[];
  executable: string;
  args: string[];
  normalized: string;
  normalizedArgs: string;
};

export type Parsed = {
  raw: string;
  executable: string;
  args: string[];
  normalized: string;
  normalizedArgs: string;
  segments: Segment[];
};

export type Verdict = {
  passed: boolean;
  reason: string;
};

const safeUnquotedToken = /^[A-Za-z0-9_./:=@%+,~-]+$/;

function shellEscape(token: string): string {
  if (token === "") return "''";
  if (safeUnquotedToken.test(token)) return token;
  return "'" + token.replaceAll("'", `'\"'\"'`) + "'";
}

function validateToken(token: string): string | null {
  for (const ch of token) {
    if (ch.charCodeAt(0) < 0x20 || (ch.charCodeAt(0) >= 0x7f && ch.charCodeAt(0) <= 0x9f)) {
      return "control characters are not allowed in commands";
    }
  }
  return null;
}

// shlex-style split of one pipeline segment (quotes, escapes; a token
// starting with # begins a comment to end of line).
function shlexSplit(s: string): string[] | null {
  const out: string[] = [];
  let cur: string | null = null;
  let q = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q === "#") {
      if (ch === "\n") q = "";
      continue;
    }
    if (q === "'") {
      if (ch === "'") q = "";
      else cur += ch;
      continue;
    }
    if (ch === "\\") {
      if (i + 1 >= s.length) return null;
      cur = (cur ?? "") + s[++i];
      continue;
    }
    if (q === '"') {
      if (ch === '"') q = "";
      else cur += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      q = ch;
      cur = cur ?? "";
      continue;
    }
    if (/[ \t\r\n]/.test(ch)) {
      if (cur !== null) {
        out.push(cur);
        cur = null;
      }
      continue;
    }
    if (ch === "#" && cur === null) {
      q = "#";
      continue;
    }
    cur = (cur ?? "") + ch;
  }
  if (q === "'" || q === '"') return null;
  if (cur !== null) out.push(cur);
  return out;
}

function parseSegment(raw: string): Segment {
  const tokens = shlexSplit(raw);
  if (tokens === null) throw new Error("parse command: unclosed quote");
  if (tokens.length === 0) throw new Error("command must contain an executable");
  if (tokens[0].trim() === "") {
    throw new Error("command must contain a non-empty executable");
  }
  for (const token of tokens) {
    const bad = validateToken(token);
    if (bad) throw new Error(bad);
  }
  const normalizedTokens = tokens.map(shellEscape);
  return {
    raw,
    tokens,
    executable: tokens[0],
    args: tokens.slice(1),
    normalized: normalizedTokens.join(" "),
    normalizedArgs: normalizedTokens.length > 1 ? normalizedTokens.slice(1).join(" ") : "",
  };
}

function splitPipeline(raw: string): string[] {
  let inSingle = false;
  let inDouble = false;
  let escaped = false;
  let current = "";
  const segments: string[] = [];

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && !inSingle) {
      current += ch;
      escaped = true;
      continue;
    }
    if (ch === "'" && !inDouble) {
      current += ch;
      inSingle = !inSingle;
      continue;
    }
    if (ch === '"' && !inSingle) {
      current += ch;
      inDouble = !inDouble;
      continue;
    }
    if (inSingle || inDouble) {
      current += ch;
      continue;
    }
    if (ch === "|") {
      if (i + 1 < raw.length && (raw[i + 1] === "|" || raw[i + 1] === "&")) {
        throw new Error(`shell control operator "${raw.slice(i, i + 2)}" is not allowed`);
      }
      const segment = current.trim();
      if (segment === "") {
        throw new Error("pipe operator requires a command on both sides");
      }
      segments.push(segment);
      current = "";
      continue;
    }
    if (ch === ";" || ch === "&" || ch === ">" || ch === "<" || ch === "`") {
      throw new Error(
        `shell control operator "${ch}" is not allowed - use pipelines only, without redirects or command chaining`,
      );
    }
    if (ch === "$" && raw[i + 1] === "(") {
      throw new Error("shell command substitution $(...) is not allowed");
    }
    current += ch;
  }
  const last = current.trim();
  if (last === "") {
    throw new Error("pipe operator requires a command on both sides");
  }
  segments.push(last);
  return segments;
}

export function parse(raw: string): Parsed {
  raw = raw.trim();
  if (raw === "") throw new Error("command must not be empty");
  const rawSegments = splitPipeline(raw);
  const segments = rawSegments.map(parseSegment);
  const first = segments[0];
  return {
    raw,
    executable: first.executable,
    args: first.args,
    normalized: segments.map((s) => s.normalized).join(" | "),
    normalizedArgs: first.normalizedArgs,
    segments,
  };
}

export type RuleProfile = {
  profile_name: string;
  whitelist_regex?: string[];
  blacklist_regex?: string[];
  executable_whitelist_regex?: string[];
  executable_blacklist_regex?: string[];
  arguments_whitelist_regex?: string[];
  arguments_blacklist_regex?: string[];
};

const compiled = (patterns: string[] | undefined) =>
  (patterns ?? []).map((p) => new RegExp(p));

type CompiledProfile = {
  exeBlacklist: RegExp[];
  argsBlacklist: RegExp[];
  blacklist: RegExp[];
  exeWhitelist: RegExp[];
  argsWhitelist: RegExp[];
  whitelist: RegExp[];
};

function compileProfile(p: RuleProfile): CompiledProfile {
  return {
    exeBlacklist: compiled(p.executable_blacklist_regex),
    argsBlacklist: compiled(p.arguments_blacklist_regex),
    blacklist: compiled(p.blacklist_regex),
    exeWhitelist: compiled(p.executable_whitelist_regex),
    argsWhitelist: compiled(p.arguments_whitelist_regex),
    whitelist: compiled(p.whitelist_regex),
  };
}

function matches(list: RegExp[], value: string): boolean {
  return list.some((re) => re.test(value));
}

function validatePipelineGrep(seg: Segment): Verdict {
  let patternCount = 0;
  for (let i = 0; i < seg.args.length; i++) {
    const arg = seg.args[i];
    if (!arg.startsWith("-") || arg === "-") {
      patternCount++;
      continue;
    }
    if (["-i", "-v", "-n", "-E", "-F", "-G", "-P", "-w", "-x", "-o", "-c"].includes(arg)) {
      continue;
    }
    if (["-m", "-A", "-B", "-C"].includes(arg)) {
      i++;
      if (i >= seg.args.length) return { passed: false, reason: "option requires a value" };
      continue;
    }
    if (arg.startsWith("--")) {
      return { passed: false, reason: "option not allowed for grep pipeline filters" };
    }
    if (!/^[ivnEFGPwxoc]+$/.test(arg.slice(1))) {
      return { passed: false, reason: "option not allowed for grep pipeline filters" };
    }
  }
  if (patternCount !== 1) {
    return { passed: false, reason: "grep filters must provide exactly one pattern and no file operands" };
  }
  return { passed: true, reason: "OK" };
}

function validatePipelineOptionOnly(
  seg: Segment,
  allowedFlags: string[],
  valueFlags: string[] | null,
): Verdict {
  for (let i = 0; i < seg.args.length; i++) {
    const arg = seg.args[i];
    if (!arg.startsWith("-") || arg === "-") {
      return { passed: false, reason: "filters may only use stdin and options, not file operands" };
    }
    if (valueFlags !== null && valueFlags.includes(arg)) {
      i++;
      if (i >= seg.args.length) return { passed: false, reason: "option requires a value" };
      continue;
    }
    if (allowedFlags.includes(arg)) continue;
    if (arg.startsWith("--")) {
      return { passed: false, reason: "option not allowed for pipeline filters" };
    }
    let valid = true;
    for (const ch of arg.slice(1)) {
      if (!allowedFlags.includes("-" + ch)) {
        valid = false;
        break;
      }
    }
    if (!valid) return { passed: false, reason: "option not allowed for pipeline filters" };
  }
  return { passed: true, reason: "OK" };
}

function validatePipelineTR(seg: Segment): Verdict {
  let operands = 0;
  for (const arg of seg.args) {
    if (arg.startsWith("-") && arg !== "-" && operands === 0) {
      if (!["-d", "-s", "-c"].includes(arg)) {
        return { passed: false, reason: "option not allowed for tr pipeline filters" };
      }
      continue;
    }
    operands++;
  }
  if (operands !== 2) {
    return { passed: false, reason: "tr filters must provide exactly two character sets" };
  }
  return { passed: true, reason: "OK" };
}

function validatePipelineFilterSegment(seg: Segment, position: number): Verdict {
  const fail = (reason: string): Verdict => ({
    passed: false,
    reason: `pipeline segment ${position}: ${reason}`,
  });
  switch (seg.executable) {
    case "grep":
      return validatePipelineGrep(seg);
    case "head":
      return validatePipelineOptionOnly(seg, ["-q", "-v"], ["-n", "-c"]);
    case "tail":
      return validatePipelineOptionOnly(seg, ["-q", "-v", "-f"], ["-n", "-c"]);
    case "sort":
      return validatePipelineOptionOnly(seg, ["-r", "-u", "-n", "-h", "-V", "-f", "-b"], ["-k", "-t"]);
    case "uniq":
      return validatePipelineOptionOnly(seg, ["-c", "-d", "-u", "-i"], ["-f", "-s", "-w"]);
    case "wc":
      return validatePipelineOptionOnly(seg, ["-l", "-w", "-c", "-m", "-L"], null);
    case "cut":
      return validatePipelineOptionOnly(seg, ["-s", "--complement"], ["-d", "-f", "-c", "-b"]);
    case "tr":
      return validatePipelineTR(seg);
    default:
      return fail(`executable "${seg.executable}" is not an allowed pipeline filter`);
  }
}

const bundled = compileProfile(profile as RuleProfile);

// Validate a command against a compiled rule profile, exactly as
// internal/rules/engine.go does: profile checks on the first segment,
// then the pipeline filters.
export function checkWith(
  rules: CompiledProfile,
  raw: string,
): Verdict {
  let parsed: Parsed;
  try {
    parsed = parse(raw);
  } catch (err) {
    return { passed: false, reason: err instanceof Error ? err.message : String(err) };
  }
  const first = parsed.segments[0];
  const exe = first.executable;
  const normalized = first.normalized;
  const normalizedArgs = first.normalizedArgs;

  if (rules.exeBlacklist.length > 0 && matches(rules.exeBlacklist, exe)) {
    return { passed: false, reason: "executable matches a blacklist pattern" };
  }
  if (rules.argsBlacklist.length > 0 && matches(rules.argsBlacklist, normalizedArgs)) {
    return { passed: false, reason: "arguments match a blacklist pattern" };
  }
  if (matches(rules.blacklist, normalized)) {
    return { passed: false, reason: "command matches a pattern this profile always blocks" };
  }
  if (rules.exeWhitelist.length > 0 && !matches(rules.exeWhitelist, exe)) {
    return { passed: false, reason: `${exe.slice(0, 24)} isn't on this profile's executable list` };
  }
  if (rules.argsWhitelist.length > 0 && !matches(rules.argsWhitelist, normalizedArgs)) {
    return { passed: false, reason: `${exe} is on the list, but not used this way` };
  }
  if (matches(rules.whitelist, normalized)) {
    // fall through to the pipeline filters
  } else if (rules.whitelist.length > 0) {
    return { passed: false, reason: `${exe} is on the list, but not used this way` };
  }
  for (let i = 1; i < parsed.segments.length; i++) {
    const result = validatePipelineFilterSegment(parsed.segments[i], i + 1);
    if (!result.passed) return result;
  }
  return { passed: true, reason: "OK" };
}

// Compile a profile object (the docs/rules.md format) for checkWith.
export function compileRuleProfile(p: RuleProfile): CompiledProfile {
  return compileProfile(p);
}

// The demo's entry point: the bundled readonly-safe profile.
export function check(raw: string): Verdict {
  return checkWith(bundled, raw);
}
