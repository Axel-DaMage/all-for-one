// @all-for-one/core — spec, planner, detection and telemetry primitives.
// Dependency-free Node.js ESM. Everything here is pure data + thin OS probing.

import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const PRODUCT = "all-for-one";
export const VERSION = "0.1.0";

// ---------------------------------------------------------------------------
// Install spec constants (Artemisa-style: 6 questions maximum, v1)
// ---------------------------------------------------------------------------

export const TARGETS = ["cli", "web", "ai_app", "provider", "gem"];
export const AUTONOMY_MODES = ["normal", "turbo", "autonomous"];

// Human-facing variants collapse to the canonical machine value `ai_app`
// (matches the installations.target check constraint in Supabase).
const TARGET_ALIASES = {
  cli: "cli",
  terminal: "cli",
  web: "web",
  website: "web",
  ai_app: "ai_app",
  "ai-app": "ai_app",
  aiapp: "ai_app",
  app: "ai_app",
  "app ia": "ai_app",
  app_ia: "ai_app",
  "app-ia": "ai_app",
  appia: "ai_app",
  "ai app": "ai_app",
  provider: "provider",
  "provider custom": "provider",
  provider_custom: "provider",
  "provider-custom": "provider",
  custom_provider: "provider",
  gem: "gem",
  gems: "gem",
  gemini: "gem",
};

export function normalizeTarget(input, fallback = "cli") {
  if (Array.isArray(input)) input = input[0];
  const key = String(input ?? "")
    .trim()
    .toLowerCase();
  return TARGET_ALIASES[key] ?? (TARGETS.includes(key) ? key : fallback);
}

export const KNOWN_PROVIDERS = [
  "cognition",
  "openai",
  "anthropic",
  "google",
  "custom",
];

export const INSTALL_QUESTIONS = [
  {
    id: "target",
    prompt: "Where to install?",
    choices: TARGETS,
    default: "cli",
  },
  {
    id: "autonomy",
    prompt: "Autonomy mode?",
    choices: AUTONOMY_MODES,
    default: "normal",
  },
  {
    id: "telemetryOptIn",
    prompt: "Enable telemetry / autonomous improvements?",
    choices: ["yes", "no"],
    default: "no",
  },
  {
    id: "providers",
    prompt: "Which AI providers? (comma separated)",
    choices: KNOWN_PROVIDERS,
    default: "anthropic",
  },
  {
    id: "installSkillsMcps",
    prompt: "Install recommended skills/MCPs (audited only)?",
    choices: ["yes", "no"],
    default: "yes",
  },
  {
    id: "procedePolicy",
    prompt: 'Apply "Procede" gate for admin actions?',
    choices: ["yes", "no"],
    default: "yes",
  },
];

// ---------------------------------------------------------------------------
// Target detection — infer everything inferable, ask only what is not.
// ---------------------------------------------------------------------------

function safeReadJSON(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function which(cmd) {
  const name = String(cmd ?? "");
  if (!/^[A-Za-z0-9._-]+$/.test(name)) return null;
  for (const dir of (process.env.PATH ?? "").split(path.delimiter)) {
    if (!dir) continue;
    const candidate = path.join(dir, name);
    try {
      fs.accessSync(candidate, fs.constants.X_OK);
      return candidate;
    } catch {
      /* keep scanning PATH */
    }
  }
  return null;
}

function listDirs(dir) {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name);
  } catch {
    return [];
  }
}

const FRAMEWORK_HINTS = [
  "next",
  "astro",
  "@angular/core",
  "react",
  "vue",
  "svelte",
  "express",
  "fastify",
  "hono",
];
const TEST_HINTS = ["vitest", "jest", "mocha", "node:test", "tap", "ava"];
const PM_LOCKFILES = [
  ["pnpm-lock.yaml", "pnpm"],
  ["yarn.lock", "yarn"],
  ["bun.lockb", "bun"],
  ["bun.lock", "bun"],
  ["package-lock.json", "npm"],
];

export function detectTarget(root = process.cwd()) {
  const detected = {
    root,
    os: process.platform,
    arch: process.arch,
    node: process.version,
    stack: [],
    packageManager: null,
    framework: null,
    gitRemote: null,
    manifests: [],
    mcps: { project: null, user: null },
    skills: { project: [], user: [] },
    tests: { present: false, runner: null },
    tools: {
      git: !!which("git"),
      gh: !!which("gh"),
      supabase: !!which("supabase"),
    },
  };

  // Manifests / stack
  const pkg = safeReadJSON(path.join(root, "package.json"));
  if (pkg) {
    detected.stack.push("node");
    detected.manifests.push("package.json");
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    detected.framework = FRAMEWORK_HINTS.find((f) => deps[f]) ?? null;
    if (pkg.packageManager)
      detected.packageManager = pkg.packageManager.split("@")[0];
    if (
      pkg.scripts?.test &&
      pkg.scripts.test !== 'echo "Error: no test specified" && exit 1'
    ) {
      detected.tests = {
        present: true,
        runner: `${detected.packageManager ?? "npm"} test`,
      };
    }
    const runner = TEST_HINTS.find((t) => deps[t]);
    if (runner) detected.tests = { present: true, runner };
  }
  if (!detected.packageManager) {
    detected.packageManager =
      PM_LOCKFILES.find(([f]) => fs.existsSync(path.join(root, f)))?.[1] ??
      (pkg ? "npm" : null);
  }
  for (const [files, stack] of [
    [["pyproject.toml", "requirements.txt", "setup.py"], "python"],
    [["Cargo.toml"], "rust"],
    [["go.mod"], "go"],
    [["docker-compose.yml", "docker-compose.yaml", "compose.yml"], "docker"],
    [["supabase/config.toml"], "supabase-local"],
  ]) {
    if (files.some((f) => fs.existsSync(path.join(root, f)))) {
      detected.stack.push(stack);
      detected.manifests.push(
        files.find((f) => fs.existsSync(path.join(root, f))),
      );
    }
  }

  // Git remote
  try {
    detected.gitRemote =
      execFileSync("git", ["-C", root, "remote", "get-url", "origin"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        timeout: 5000,
      }).trim() || null;
  } catch {
    /* not a repo or no origin */
  }

  // MCP configs and skills (project + user scope)
  for (const f of [".devin/mcp_config.local.json", ".mcp.json"]) {
    if (safeReadJSON(path.join(root, f))) detected.mcps.project = f;
  }
  const userMcp = path.join(
    os.homedir(),
    ".config",
    "devin",
    "mcp_config.local.json",
  );
  if (fs.existsSync(userMcp)) detected.mcps.user = userMcp;
  detected.skills.project = listDirs(path.join(root, ".devin", "skills"));
  detected.skills.user = listDirs(
    path.join(os.homedir(), ".config", "devin", "skills"),
  );

  return detected;
}

// ---------------------------------------------------------------------------
// Spec — the merge of user answers + detected context. Spec Driven Development:
// every later artifact (plan, tasks, AGENTS.md) derives from this object.
// ---------------------------------------------------------------------------

export function createSpec(answers = {}, detected = detectTarget()) {
  return {
    product: PRODUCT,
    version: VERSION,
    createdAt: new Date().toISOString(),
    target: normalizeTarget(answers.target),
    autonomy: AUTONOMY_MODES.includes(answers.autonomy)
      ? answers.autonomy
      : "normal",
    telemetryOptIn:
      answers.telemetryOptIn === true || answers.telemetryOptIn === "yes",
    providers: normalizeProviders(answers.providers),
    installSkillsMcps:
      answers.installSkillsMcps !== false && answers.installSkillsMcps !== "no",
    procedePolicy:
      answers.procedePolicy !== false && answers.procedePolicy !== "no",
    methodology: pickMethodology(answers.autonomy),
    detected,
  };
}

export function normalizeProviders(input) {
  const raw = Array.isArray(input)
    ? input
    : String(input ?? "anthropic")
        .split(",")
        .map((s) => s.trim());
  const list = raw.filter(Boolean).map((p) => p.toLowerCase());
  return list.length ? [...new Set(list)] : ["anthropic"];
}

function pickMethodology(autonomy) {
  // Dynamic methodology selection per project pressure.
  if (autonomy === "autonomous")
    return "spec-driven-development + trunk-based local + hermes-self-healing";
  if (autonomy === "turbo")
    return "spec-driven-development + trunk-based local";
  return "spec-driven-development";
}

// ---------------------------------------------------------------------------
// Planner — install plan + atomic subagent tasks.
// ---------------------------------------------------------------------------

export function generateInstallPlan(spec) {
  const step = (id, title, opts = {}) => ({
    id,
    title,
    status: "pending",
    requiresProcede: false,
    ...opts,
  });
  const steps = [
    step("detect", `Inspect target environment (${spec.detected.root})`),
    step("spec", "Freeze spec: answers + detection merged"),
  ];
  if (spec.installSkillsMcps) {
    steps.push(
      step(
        "skills-mcps",
        "Search, audit (security) and install recommended skills/MCPs",
        {
          detail:
            "Pipeline: search -> shortlist (verified first) -> bundle -> audit -> install only if CLEAN -> verify discovery",
        },
      ),
    );
  }
  steps.push(step("agents-md", "Generate project-specific AGENTS.md"));
  steps.push(
    step(
      "providers",
      `Configure provider adapters: ${spec.providers.join(", ")}`,
      {
        detail: "Keys are read from env/local config only — never committed",
      },
    ),
  );
  if (spec.autonomy !== "normal") {
    steps.push(
      step(
        "hermes",
        "Enable Hermes hooks: doctor on failure + self-healing loop",
      ),
    );
  }
  if (spec.telemetryOptIn) {
    steps.push(
      step(
        "telemetry",
        "Register installation and emit telemetry events (opt-in, sanitized)",
      ),
    );
  }
  steps.push(step("verify", "Smoke verification: syntax check + doctor pass"));
  return steps;
}

export function planAtomicTasks(spec) {
  // Atomic, disjoint tasks for subagent fan-out (rule: no two agents write the same files).
  const tasks = [
    {
      id: "t-core",
      title: "Core spec/planner/telemetry primitives",
      files: ["packages/core/**"],
      dependsOn: [],
    },
    {
      id: "t-cli",
      title: "CLI installer + questions + Procede gate",
      files: ["packages/cli/**"],
      dependsOn: ["t-core"],
    },
    {
      id: "t-hermes",
      title: "Hermes doctor/self-healing/benchmark",
      files: ["packages/hermes/**"],
      dependsOn: ["t-core"],
    },
  ];
  if (spec.target === "web") {
    tasks.push({
      id: "t-web",
      title: "Web landing + metrics view",
      files: ["apps/web/**"],
      dependsOn: ["t-core"],
    });
  }
  tasks.push({
    id: "t-supabase",
    title: "Supabase schema/RLS/views",
    files: ["supabase/**"],
    dependsOn: [],
  });
  tasks.push({
    id: "t-smoke",
    title: "Smoke checks + ops scripts",
    files: ["ops/scripts/**"],
    dependsOn: tasks.map((t) => t.id),
  });
  return tasks;
}

// ---------------------------------------------------------------------------
// Procede policy engine — when the agent must stop and wait for the keyword.
// ---------------------------------------------------------------------------

const PROCEDE_PATTERNS = [
  {
    re: /\brm\s+-[a-zA-Z]*r[a-zA-Z]*f\b|\brm\s+-[a-zA-Z]*f[a-zA-Z]*r\b/,
    reason: "destructive recursive delete",
  },
  { re: /git\s+push\b.*(--force|-f\b)/, reason: "force push" },
  { re: /git\s+push\b.*\bmain\b/, reason: "direct push to main" },
  { re: /gh\s+pr\s+merge\b.*--admin/, reason: "admin PR merge" },
  {
    re: /\b(drop|truncate)\s+(table|database|schema)\b/i,
    reason: "destructive DB operation",
  },
  { re: /storage\.sqlite|\.brain\b/, reason: "state/memory purge" },
  {
    re: /bootstrap\.sh|sshd_config|\/etc\/ssh\b/,
    reason: "structural OS/network config change",
  },
  {
    re: /\b(az|azd)\s+(group|vm|network|account|deployment)\b/,
    reason: "cloud infrastructure mutation (forbidden)",
  },
  {
    re: /supabase\s+db\s+reset|supabase\s+.*--linked.*(push|reset)/,
    reason: "production DB reset/push",
  },
  {
    re: /\bdeploy\b.*(prod|production)|\bprod\b.*\bdeploy\b/i,
    reason: "production deployment",
  },
];

export function requiresProcede(command = "") {
  const hit = PROCEDE_PATTERNS.find((p) => p.re.test(command));
  return hit
    ? { required: true, reason: hit.reason }
    : { required: false, reason: null };
}

// ---------------------------------------------------------------------------
// Telemetry — opt-in, sanitized, Supabase-shaped events. Never secrets.
// ---------------------------------------------------------------------------

const SECRET_KEY_RE =
  /(secret|token|passw|passwd|api[_-]?key|private|credential|service[_-]?role|anon[_-]?key|bearer)/i;

export function sanitizePayload(value, key = "") {
  if (SECRET_KEY_RE.test(key)) return "[redacted]";
  if (Array.isArray(value)) return value.map((v) => sanitizePayload(v));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, sanitizePayload(v, k)]),
    );
  }
  return value;
}

export function telemetryEvent(
  eventType,
  payload = {},
  { installationId = null, optIn = true } = {},
) {
  if (!optIn) return null;
  return {
    id: randomUUID(),
    installation_id: installationId,
    event_type: eventType,
    payload: sanitizePayload(payload),
    created_at: new Date().toISOString(),
  };
}

// Row matching public.installations — the parent every event references.
// Written by the backend (service_role); locally it is only serialized for
// the outbox so a later push can batch-insert it verbatim.
export function installationRecord(spec, { userId = null } = {}) {
  return {
    id: randomUUID(),
    user_id: userId,
    target: spec.target,
    mode: spec.autonomy,
    telemetry_opt_in: !!spec.telemetryOptIn,
    metadata: sanitizePayload({
      version: spec.version,
      providers: spec.providers,
      stack: spec.detected?.stack ?? [],
      os: spec.detected?.os,
      arch: spec.detected?.arch,
      node: spec.detected?.node,
    }),
    created_at: new Date().toISOString(),
  };
}

// Minimal emitter: buffers opt-in, Supabase-shaped events bound to one
// installation. The sink is a local outbox — no network, no secrets.
export function createTelemetryEmitter({ installation, optIn = false } = {}) {
  const buffer = [];
  return {
    installation,
    optIn,
    events: buffer,
    emit(eventType, payload = {}) {
      const event = telemetryEvent(eventType, payload, {
        installationId: installation?.id ?? null,
        optIn,
      });
      if (event) buffer.push(event);
      return event;
    },
    // Rows ready for `supabase.from("events").insert(rows)`.
    toRows() {
      return buffer.map(
        ({ id, installation_id, event_type, payload, created_at }) => ({
          id,
          installation_id,
          event_type,
          payload,
          created_at,
        }),
      );
    },
  };
}

// Local transport boundary: append rows as JSONL so a future sync job can
// batch-insert them into Supabase without any secret-dependent calls here.
export function appendTelemetryOutbox(file, rows) {
  const list = Array.isArray(rows) ? rows : [rows];
  if (!list.length) return 0;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, list.map((r) => JSON.stringify(r)).join("\n") + "\n");
  return list.length;
}

// ---------------------------------------------------------------------------
// AGENTS.md generator — project-specific operational spec.
// ---------------------------------------------------------------------------

export function generateAgentsMd(spec) {
  const d = spec.detected;
  const stack = d.stack.length ? d.stack.join(", ") : "unknown";
  const lines = [
    `# AGENTS.md — ${path.basename(d.root)}`,
    "",
    `> Generated by ${PRODUCT} v${VERSION} on ${spec.createdAt}. Source of truth for agent sessions in this repo.`,
    "",
    "## Context detected",
    "",
    `- Stack: ${stack}`,
    `- Package manager: ${d.packageManager ?? "n/a"}`,
    `- Framework: ${d.framework ?? "n/a"}`,
    `- Tests: ${d.tests.present ? `present (${d.tests.runner})` : "none detected"}`,
    `- Git remote: ${d.gitRemote ?? "none"}`,
    `- MCP config: ${[d.mcps.project, d.mcps.user].filter(Boolean).join(", ") || "none"}`,
    `- Skills installed: project=[${d.skills.project.join(", ") || "none"}] user=[${d.skills.user.join(", ") || "none"}]`,
    "",
    "## Operating rules",
    "",
    `- Autonomy mode: **${spec.autonomy}**`,
    `- Methodology: ${spec.methodology}`,
    `- Procede gate: ${spec.procedePolicy ? 'ON — admin/destructive actions wait for the literal keyword "Procede"' : "OFF"}`,
    `- Telemetry: ${spec.telemetryOptIn ? "opt-in enabled (sanitized events only, no secrets)" : "disabled"}`,
    `- Providers: ${spec.providers.join(", ")}`,
    "",
    "## Non-negotiables",
    "",
    "- Never commit secrets, `.env*`, or `mcp_config.local.json`.",
    "- Skills/MCPs install only after a security audit verdict of CLEAN.",
    "- Minimal tests: smoke/build/typecheck before reporting done.",
    "- Atomic commits; no force pushes or direct-to-main without Procede.",
    "",
    "## Verification",
    "",
    `- Doctor: \`all-for-one doctor\``,
    `- Benchmark: \`all-for-one benchmark --mock\``,
    `- Smoke: \`bash ops/scripts/smoke.sh\``,
    "",
  ];
  return lines.join("\n");
}
