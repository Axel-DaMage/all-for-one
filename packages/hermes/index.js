// @all-for-one/hermes — doctor, self-healing and model ranking.
// Conservative by design: diagnose always, act only on explicit request, never destructive.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CURATED_MODELS_PATH = path.join(HERE, "curated_models.json");

// ---------------------------------------------------------------------------
// Curated models
// ---------------------------------------------------------------------------

export function loadCuratedModels(file = CURATED_MODELS_PATH) {
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  return (data.models ?? data).filter((m) => m.active !== false);
}

// ---------------------------------------------------------------------------
// Doctor checks — ports, processes, logs, memory, disk, commands.
// ---------------------------------------------------------------------------

function sh(cmd, args = [], timeout = 5000) {
  try {
    return execFileSync(cmd, args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout,
    }).trim();
  } catch {
    return null;
  }
}

const ok = (name, detail) => ({ name, status: "ok", detail });
const warn = (name, detail, remedy = null) => ({
  name,
  status: "warn",
  detail,
  remedy,
});
const fail = (name, detail, remedy = null) => ({
  name,
  status: "fail",
  detail,
  remedy,
});

export function checkListeningPorts(ports = []) {
  if (!ports.length) return [];
  const table = sh("ss", ["-tln"]) ?? sh("netstat", ["-tln"]) ?? "";
  if (!table)
    return [
      warn(
        "ports",
        "neither ss nor netstat available — cannot check listeners",
      ),
    ];
  return ports.map((p) => {
    const re = new RegExp(`[.:]${p}\\b`);
    return re.test(table)
      ? ok(`port:${p}`, "listening")
      : fail(
          `port:${p}`,
          "no listener",
          `verify service bound to :${p} is running, then re-run doctor`,
        );
  });
}

export function checkProcesses(patterns = []) {
  if (!patterns.length) return [];
  const table = sh("ps", ["-eo", "pid,comm,args"]) ?? "";
  if (!table)
    return [warn("processes", "ps unavailable — cannot check processes")];
  return patterns.map((pat) => {
    const re = new RegExp(pat, "i");
    const hits = table
      .split("\n")
      .slice(1)
      .filter((l) => re.test(l) && !/grep/.test(l));
    return hits.length
      ? ok(`process:${pat}`, `${hits.length} matching process(es)`)
      : fail(
          `process:${pat}`,
          "not running",
          `start/restart the service matching "${pat}"`,
        );
  });
}

export function checkLogs(files = [], { tail = 200 } = {}) {
  return files
    .filter((f) => fs.existsSync(f))
    .map((f) => {
      const content = fs.readFileSync(f, "utf8").split("\n").slice(-tail);
      const errors = content.filter((l) =>
        /\b(error|fatal|exception|unhandled|panic)\b/i.test(l),
      );
      const stat = fs.statSync(f);
      const ageMin = Math.round((Date.now() - stat.mtimeMs) / 60000);
      return errors.length
        ? warn(
            `log:${path.basename(f)}`,
            `${errors.length} error line(s) in last ${tail} (${ageMin}m old)`,
            `inspect ${f}: ${errors.at(-1)?.slice(0, 120)}`,
          )
        : ok(
            `log:${path.basename(f)}`,
            `clean last ${tail} lines (${ageMin}m old)`,
          );
    });
}

export function checkMemory(minFreeMB = 256) {
  const freeMB = Math.round(os.freemem() / 1048576);
  const totalMB = Math.round(os.totalmem() / 1048576);
  return freeMB < minFreeMB
    ? warn(
        "memory",
        `${freeMB}MB free of ${totalMB}MB`,
        "close heavy processes or restart the largest RSS consumer",
      )
    : ok("memory", `${freeMB}MB free of ${totalMB}MB`);
}

export function checkDisk(dir = process.cwd(), minFreePct = 5) {
  const out = sh("df", ["-Pk", dir]);
  if (!out) return warn("disk", "df unavailable — cannot check disk");
  const line = out.split("\n").at(-1) ?? "";
  const m = line.match(/(\d+)\s+(\d+)%\s+/);
  const usePct = m ? Number(m[2]) : null;
  if (usePct === null) return warn("disk", `unparseable df output for ${dir}`);
  return usePct > 100 - minFreePct
    ? fail(
        "disk",
        `${usePct}% used on ${dir}`,
        "free space: clear caches/logs before continuing",
      )
    : ok("disk", `${usePct}% used on ${dir}`);
}

function whichCommand(cmd) {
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

export function checkCommands(cmds = ["node", "git"]) {
  return cmds.map((c) => {
    const found = whichCommand(c);
    return found
      ? ok(`cmd:${c}`, found)
      : fail(
          `cmd:${c}`,
          "not on PATH or invalid command name",
          `install ${c} via your package manager`,
        );
  });
}

export function runDoctor(opts = {}) {
  const checks = [
    ...checkCommands(opts.commands ?? ["node", "git"]),
    ...checkListeningPorts(opts.ports ?? []),
    ...checkProcesses(opts.processes ?? []),
    ...checkLogs(opts.logs ?? []),
    checkMemory(opts.minFreeMB),
    checkDisk(opts.diskPath ?? process.cwd()),
  ];
  const summary = {
    ok: checks.filter((c) => c.status === "ok").length,
    warn: checks.filter((c) => c.status === "warn").length,
    fail: checks.filter((c) => c.status === "fail").length,
  };
  return { healthy: summary.fail === 0, summary, checks };
}

// ---------------------------------------------------------------------------
// Self-healing — conservative recovery. Advises remedies; executes only the
// remedies a check explicitly provides, and never destructive ones.
// ---------------------------------------------------------------------------

const FORBIDDEN_REMEDY =
  /rm\s+-rf|mkfs|dd\s+if=|:\(\)\{\s*:\|:&\s*\};:|shutdown|reboot|kill\s+-9\s+1\b/;

export function selfHeal(doctorResult, { execute = false, run = sh } = {}) {
  return (doctorResult.checks ?? doctorResult)
    .filter((c) => c.status !== "ok")
    .map((c) => {
      if (!c.remedy)
        return {
          check: c.name,
          status: c.status,
          action: "manual",
          detail: c.detail,
        };
      if (FORBIDDEN_REMEDY.test(c.remedy)) {
        return {
          check: c.name,
          action: "blocked",
          reason: "remedy is destructive — requires human Procede",
        };
      }
      if (!execute || !c.remedyCmd) {
        return { check: c.name, action: "advise", remedy: c.remedy };
      }
      const out = run("sh", ["-c", c.remedyCmd]);
      return {
        check: c.name,
        action: "executed",
        remedyCmd: c.remedyCmd,
        output: out ?? "(failed)",
      };
    });
}

// ---------------------------------------------------------------------------
// Model ranking — combine quality, speed and cost into a comparable score.
// ---------------------------------------------------------------------------

export function scoreModel(
  model,
  weights = { quality: 0.5, speed: 0.3, cost: 0.2 },
) {
  const quality = (model.quality ?? 3) / 5;
  const speed = (model.speed ?? 3) / 5;
  const costIn = Number(model.cost?.in ?? 1);
  // Cost score: cheaper is better, saturates at $15/1M input.
  const costScore = Math.max(0, Math.min(1, 1 - costIn / 15));
  return (
    100 *
    (weights.quality * quality +
      weights.speed * speed +
      weights.cost * costScore)
  );
}

export function rankModels(models, { weights, provider } = {}) {
  return models
    .filter((m) => !provider || m.provider === provider)
    .map((m) => ({ ...m, score: Math.round(scoreModel(m, weights) * 10) / 10 }))
    .sort((a, b) => b.score - a.score);
}

export function pickModel(models, goal = "balanced") {
  const ranked = rankModels(models, {
    weights:
      goal === "best"
        ? { quality: 0.9, speed: 0.05, cost: 0.05 }
        : goal === "fastest"
          ? { quality: 0.2, speed: 0.7, cost: 0.1 }
          : goal === "cheapest"
            ? { quality: 0.2, speed: 0.1, cost: 0.7 }
            : { quality: 0.5, speed: 0.3, cost: 0.2 },
  });
  return ranked[0] ?? null;
}
