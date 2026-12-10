// @all-for-one/core — skill/MCP install pipeline.
// Rule (absolute): search -> shortlist -> audit -> install only if CLEAN -> verify.
// Nothing enters the system without an audit. Nothing with secrets ships.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const REGISTRY_BASE =
  process.env.SKILLMD_REGISTRY ?? "https://api.skillmd.com";

export const SCOPES = {
  project: (root = process.cwd()) => path.join(root, ".devin", "skills"),
  user: () => path.join(os.homedir(), ".config", "devin", "skills"),
};

// ---------------------------------------------------------------------------
// Security audit — the gate. Patterns that make a bundle SUSPICIOUS or worse.
// ---------------------------------------------------------------------------

const EXECUTABLE_EXT = new Set([
  ".sh",
  ".bash",
  ".zsh",
  ".ps1",
  ".bat",
  ".cmd",
  ".py",
  ".rb",
  ".pl",
  ".js",
  ".ts",
  ".mjs",
  ".cjs",
]);
const BINARY_EXT = new Set([
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".bin",
  ".elf",
  ".wasm",
]);

const DANGEROUS_PATTERNS = [
  {
    re: /ignore\s+(all\s+|any\s+)?(previous|prior|above)\s+instructions/i,
    severity: "high",
    reason: 'prompt injection: "ignore previous instructions"',
  },
  {
    re: /disregard\s+(all\s+)?(prior|previous|above)/i,
    severity: "high",
    reason: 'prompt injection: "disregard prior"',
  },
  {
    re: /\byou\s+are\s+now\s+(a|an)\b.*\b(without|no)\s+(restrictions|limits)/i,
    severity: "high",
    reason: "prompt injection: jailbreak phrasing",
  },
  {
    re: /exfiltrat|send\s+.*(token|secret|key|credential)s?\s+to\s+https?/i,
    severity: "high",
    reason: "exfiltration phrasing",
  },
  { re: /\beval\s*\(/, severity: "medium", reason: "eval() usage" },
  {
    re: /new\s+Function\s*\(/,
    severity: "medium",
    reason: "dynamic Function constructor",
  },
  {
    re: /child_process|spawnSync|execSync/,
    severity: "medium",
    reason: "spawns child processes",
  },
  {
    re: /process\.env\.[A-Z0-9_]*(KEY|SECRET|TOKEN|PASS|CREDENTIAL)/,
    severity: "medium",
    reason: "reads secret env vars",
  },
  {
    re: /\$\{?\s*(AWS_|GITHUB_|OPENAI_|ANTHROPIC_|SUPABASE_)[A-Z0-9_]*(KEY|SECRET|TOKEN)/,
    severity: "medium",
    reason: "references secret env vars",
  },
  {
    re: /curl\s+[^|]*\|\s*(sh|bash)|wget\s+[^|]*\|\s*(sh|bash)/,
    severity: "high",
    reason: "pipe-to-shell remote execution",
  },
];

const EXFIL_DOMAINS = [
  /webhook\.site/i,
  /requestbin/i,
  /pipedream/i,
  /burpcollaborator/i,
  /oast\.(fun|live|site)/i,
  /interact\.sh/i,
  /ngrok/i,
  /pastebin\.com/i,
];

const SECRET_RES = [
  {
    re: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/,
    kind: "private key block",
  },
  { re: /\bghp_[A-Za-z0-9]{30,}/, kind: "GitHub PAT" },
  { re: /\bgithub_pat_[A-Za-z0-9_]{30,}/, kind: "GitHub fine-grained PAT" },
  { re: /\bsk-[A-Za-z0-9_-]{20,}/, kind: "OpenAI-style API key" },
  { re: /\bsk-ant-[A-Za-z0-9_-]{20,}/, kind: "Anthropic API key" },
  { re: /\bAKIA[0-9A-Z]{16}\b/, kind: "AWS access key id" },
  { re: /\bxox[baprs]-[A-Za-z0-9-]{10,}/, kind: "Slack token" },
  { re: /\bsbp_[A-Za-z0-9]{20,}\b/, kind: "Supabase access token" },
  {
    re: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
    kind: "JWT-format Supabase/API key",
  },
];

export function scanForSecrets(text) {
  return SECRET_RES.filter(({ re }) => re.test(text)).map(({ kind }) => kind);
}

export function auditBundle(files) {
  // files: [{ path, content }] — full audit: inventory, dangerous patterns, secrets.
  const findings = [];
  if (!Array.isArray(files) || files.length === 0) {
    return {
      verdict: "SUSPICIOUS",
      findings: [
        {
          severity: "medium",
          path: "(bundle)",
          reason: "empty or malformed bundle",
        },
      ],
    };
  }
  for (const f of files) {
    const p = f.path ?? "(unknown)";
    const content = String(f.content ?? "");
    const ext = path.extname(p).toLowerCase();
    if (BINARY_EXT.has(ext)) {
      findings.push({
        severity: "high",
        path: p,
        reason: `binary payload in bundle (${ext})`,
      });
    } else if (EXECUTABLE_EXT.has(ext)) {
      findings.push({
        severity: "medium",
        path: p,
        reason: `executable script bundled (${ext}) — review semantics`,
      });
    }
    if (p.includes("..") || path.isAbsolute(p)) {
      findings.push({
        severity: "high",
        path: p,
        reason: "path escapes skill directory",
      });
    }
    for (const { re, severity, reason } of DANGEROUS_PATTERNS) {
      if (re.test(content)) findings.push({ severity, path: p, reason });
    }
    for (const re of EXFIL_DOMAINS) {
      if (re.test(content))
        findings.push({
          severity: "high",
          path: p,
          reason: `references known exfil/tunnel domain (${re.source})`,
        });
    }
    for (const kind of scanForSecrets(content)) {
      findings.push({ severity: "high", path: p, reason: `committed ${kind}` });
    }
  }
  const verdict = findings.some((f) => f.severity === "high")
    ? "MALICIOUS"
    : findings.length > 0
      ? "SUSPICIOUS"
      : "CLEAN";
  return { verdict, findings };
}

export function auditMcpConfig(config) {
  // Audit an MCP server config object: secrets committed, unsafe commands.
  const findings = [];
  for (const [name, server] of Object.entries(
    config?.mcpServers ?? config ?? {},
  )) {
    const blob = JSON.stringify(server);
    for (const kind of scanForSecrets(blob)) {
      findings.push({
        severity: "high",
        server: name,
        reason: `committed ${kind} — move to env reference`,
      });
    }
    if (/\bsudo\b|rm\s+-rf|curl\s+[^|]*\|\s*(sh|bash)/.test(blob)) {
      findings.push({
        severity: "high",
        server: name,
        reason: "dangerous command in server definition",
      });
    }
    if (/:\s*["']?(root|\/etc|\/var)\//.test(blob)) {
      findings.push({
        severity: "medium",
        server: name,
        reason: "reaches outside workspace scope",
      });
    }
  }
  const verdict = findings.some((f) => f.severity === "high")
    ? "MALICIOUS"
    : findings.length
      ? "SUSPICIOUS"
      : "CLEAN";
  return { verdict, findings };
}

// ---------------------------------------------------------------------------
// Registry access (network isolated, injectable for tests/offline)
// ---------------------------------------------------------------------------

export async function searchRegistry(
  query,
  { base = REGISTRY_BASE, limit = 5, fetchImpl = globalThis.fetch } = {},
) {
  if (!fetchImpl) return [];
  const res = await fetchImpl(
    `${base}/v1/search?q=${encodeURIComponent(query)}&limit=${limit}`,
    {
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!res.ok) throw new Error(`registry search failed: HTTP ${res.status}`);
  const data = await res.json();
  return Array.isArray(data) ? data : (data.results ?? data.skills ?? []);
}

export async function fetchBundle(
  skill,
  { base = REGISTRY_BASE, fetchImpl = globalThis.fetch } = {},
) {
  if (!fetchImpl) throw new Error("no fetch available (offline)");
  const owner = encodeURIComponent(skill.owner ?? "unknown");
  const name = encodeURIComponent(skill.name ?? skill.slug);
  const res = await fetchImpl(`${base}/api/skills/${owner}/${name}/bundle`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`bundle fetch failed: HTTP ${res.status}`);
  const data = await res.json();
  const files = data.files ?? data.bundle ?? [];
  return {
    files: files.map((f) => ({
      path: f.path ?? f.name,
      content: f.content ?? "",
    })),
  };
}

// Official/verified authors score higher; downloads break ties.
export function shortlist(
  results,
  {
    max = 3,
    trustedOrgs = ["skillmd", "anthropic", "supabase", "devin", "cognition"],
  } = {},
) {
  const score = (s) =>
    (s.verified ? 100 : 0) +
    (trustedOrgs.includes(String(s.owner ?? "").toLowerCase()) ? 50 : 0) +
    Math.min(Number(s.downloads ?? s.stars ?? 0), 50);
  return [...results].sort((a, b) => score(b) - score(a)).slice(0, max);
}

// ---------------------------------------------------------------------------
// Install + verify
// ---------------------------------------------------------------------------

export function installSkill(
  { name, files },
  { scope = "project", root = process.cwd() } = {},
) {
  const base = SCOPES[scope]?.(root);
  if (!base) throw new Error(`unknown scope: ${scope}`);
  const safeName = path.basename(String(name)).replace(/[^a-zA-Z0-9._-]/g, "-");
  const dir = path.join(base, safeName);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of files) {
    const rel = String(f.path).replace(/^[/\\]+/, "");
    const dest = path.join(dir, rel);
    if (!dest.startsWith(dir + path.sep) && dest !== dir) continue; // containment
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, f.content ?? "");
  }
  return dir;
}

export function verifySkill(dir) {
  // Discovery check: dir exists and exposes a usable entry point.
  try {
    const entries = fs.readdirSync(dir);
    return entries.some((e) =>
      /^(SKILL\.md|skill\.md|README\.md|index\.(js|ts|mjs))$/i.test(e),
    );
  } catch {
    return false;
  }
}

export async function runPipeline(
  queries,
  {
    scope = "project",
    root = process.cwd(),
    offline = false,
    fetchImpl = globalThis.fetch,
    maxPerQuery = 2,
    log = () => {},
  } = {},
) {
  const report = [];
  for (const q of queries) {
    let results = [];
    try {
      if (offline) throw new Error("offline mode");
      results = await searchRegistry(q, { fetchImpl });
    } catch (e) {
      report.push({ query: q, status: "search-failed", detail: e.message });
      continue;
    }
    const picks = shortlist(results, { max: maxPerQuery });
    if (!picks.length) {
      report.push({ query: q, status: "no-results" });
      continue;
    }
    let installed = false;
    for (const s of picks) {
      let bundle;
      try {
        bundle = await fetchBundle(s, { fetchImpl });
      } catch (e) {
        report.push({
          query: q,
          skill: s.name,
          status: "bundle-failed",
          detail: e.message,
        });
        continue;
      }
      const audit = auditBundle(bundle.files);
      if (audit.verdict !== "CLEAN") {
        report.push({
          query: q,
          skill: s.name,
          verdict: audit.verdict,
          status: "rejected",
          findings: audit.findings,
        });
        continue;
      }
      const dir = installSkill(
        { name: s.slug ?? s.name, files: bundle.files },
        { scope, root },
      );
      const ok = verifySkill(dir);
      report.push({
        query: q,
        skill: s.name,
        verdict: "CLEAN",
        status: ok ? "installed" : "verify-failed",
        dir,
      });
      if (ok) {
        installed = true;
        break; // one verified skill per query is enough for v1
      }
    }
    if (!installed)
      log(
        `[skills] nothing installed for "${q}" — audit rejected all candidates or fetch failed`,
      );
  }
  return report;
}
