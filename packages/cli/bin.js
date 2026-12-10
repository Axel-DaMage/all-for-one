#!/usr/bin/env node
// all-for-one CLI — installer, doctor, benchmark, plan.
// Dependency-free. Interactive when TTY, flags/defaults otherwise.

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import readline from "node:readline/promises";

import {
  AUTONOMY_MODES,
  KNOWN_PROVIDERS,
  TARGETS,
  VERSION,
  appendTelemetryOutbox,
  createSpec,
  createTelemetryEmitter,
  detectTarget,
  generateAgentsMd,
  generateHandoffMd,
  generateInstallPlan,
  installationRecord,
  requiresProcede,
} from "../core/index.js";
import { runPipeline } from "../core/skill-mcp-installer.js";
import { runDoctor, selfHeal } from "../hermes/index.js";
import {
  formatRankingTable,
  runBenchmark,
  toBenchmarkRow,
} from "../hermes/auto_benchmark_models.js";

// ---------------------------------------------------------------------------
// Flags
// ---------------------------------------------------------------------------

// Flags that accept a space-separated value in addition to --flag=value.
const VALUE_FLAGS = new Set(["out"]);

function parseFlags(argv) {
  const flags = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=");
      if (
        v === undefined &&
        VALUE_FLAGS.has(k) &&
        argv[i + 1] !== undefined &&
        !argv[i + 1].startsWith("-")
      ) {
        flags[k] = argv[++i];
      } else {
        flags[k] = v ?? true;
      }
    } else if (a === "-y") flags.yes = true;
    else flags._.push(a);
  }
  return flags;
}

const nonInteractive = (flags) => flags.yes || !process.stdin.isTTY;

// ---------------------------------------------------------------------------
// Prompts — Artemisa-style: few questions, everything else auto-detected.
// ---------------------------------------------------------------------------

async function ask(rl, label, def) {
  const suffix = def !== undefined ? ` (${def})` : "";
  const ans = (await rl.question(`${label}${suffix}: `)).trim();
  return ans || def;
}

async function askChoice(rl, label, options, def) {
  const ans = await ask(rl, `${label} [${options.join("/")}]`, def);
  if (options.includes(ans)) return ans;
  console.log(`  invalid choice "${ans}" — using ${def}`);
  return def;
}

async function askYesNo(rl, label, def = true) {
  const ans = await askChoice(rl, label, ["yes", "no"], def ? "yes" : "no");
  return ans === "yes";
}

// Procede gate: only the literal keyword unlocks administrative actions.
async function confirmProcede(rl, actions) {
  if (!actions.length) return true;
  console.log("\nAdministrative actions require the Procede gate:");
  for (const a of actions) console.log(`  - ${a.title ?? a.command ?? a}`);
  const ans = (await rl.question('Type "Procede" to continue: ')).trim();
  if (ans !== "Procede") {
    console.log("Not confirmed. Aborting administrative actions.");
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

function cmdHelp() {
  console.log(`all-for-one v${VERSION} — installer/platform for AI agent environments

Usage: all-for-one <command> [flags]

Commands:
  install     Interactive installer: questions -> spec -> plan -> apply
  plan        Show the install plan without applying (safe, read-only)
  doctor      Diagnose environment: commands, ports, processes, logs, memory, disk
  benchmark   Rank curated models (mock mode by default, deterministic/offline)
  handoff     Emit an actionable Markdown brief for the next agent session
  help        This message

Flags:
  -y, --yes          Accept defaults, no prompts (never unlocks Procede-gated admin steps)
  --json             Machine-readable output
  --target=<t>       ${TARGETS.join("|")}
  --autonomy=<m>     ${AUTONOMY_MODES.join("|")}
  --providers=a,b    Provider list (${KNOWN_PROVIDERS.join("|")})
  --telemetry        Opt in to telemetry (default: off)
  --no-skills        Skip skill/MCP install step
  --online           Allow registry network access for skill install
  --write-agents     Write generated AGENTS.md to target root (asks or needs -y)
  --procede          Explicitly unlock Procede-gated admin steps in non-interactive runs
  --ports=1,2        Ports to check in doctor
  --processes=a,b    Process name regexes to check in doctor
  --logs=a,b         Log files to tail-check in doctor
  --goal=<g>         benchmark goal hint (informational)
  --emit             benchmark: output model_benchmarks-compatible rows (JSON)
  --out[=<file>]     handoff: write Markdown to file (default: stdout, bare --out = HANDOFF.md)
`);
}

async function answersFrom(flags, rl) {
  if (nonInteractive(flags)) {
    return {
      target: flags.target ?? "cli",
      autonomy: flags.autonomy ?? "normal",
      telemetryOptIn: !!flags.telemetry,
      providers: flags.providers ?? "anthropic",
      installSkillsMcps: !flags["no-skills"],
      procedePolicy: true,
    };
  }
  return {
    target: await askChoice(
      rl,
      "Where to install?",
      TARGETS,
      flags.target ?? "cli",
    ),
    autonomy: await askChoice(
      rl,
      "Autonomy mode?",
      AUTONOMY_MODES,
      flags.autonomy ?? "normal",
    ),
    telemetryOptIn: await askYesNo(
      rl,
      "Enable telemetry / autonomous improvements?",
      !!flags.telemetry,
    ),
    providers: await ask(
      rl,
      `AI providers (comma separated, ${KNOWN_PROVIDERS.join("/")})`,
      flags.providers ?? "anthropic",
    ),
    installSkillsMcps: await askYesNo(
      rl,
      "Install recommended skills/MCPs (audited only)?",
      !flags["no-skills"],
    ),
    procedePolicy: await askYesNo(
      rl,
      'Apply "Procede" gate for admin actions?',
      true,
    ),
  };
}

async function cmdPlan(flags, rl) {
  const detected = detectTarget(process.cwd());
  const answers = await answersFrom(flags, rl);
  const spec = createSpec(answers, detected);
  const plan = generateInstallPlan(spec);
  if (flags.json) {
    console.log(JSON.stringify({ spec, plan }, null, 2));
  } else {
    console.log(
      `Detected: stack=[${detected.stack.join(",") || "none"}] pm=${detected.packageManager ?? "n/a"} framework=${detected.framework ?? "n/a"} git=${detected.gitRemote ?? "none"}`,
    );
    console.log(
      `Spec: target=${spec.target} autonomy=${spec.autonomy} telemetry=${spec.telemetryOptIn} providers=${spec.providers.join(",")} skills=${spec.installSkillsMcps} procede=${spec.procedePolicy}`,
    );
    console.log("\nInstall plan:");
    plan.forEach((s, i) =>
      console.log(
        `  ${i + 1}. ${s.title}${s.requiresProcede ? "  [Procede]" : ""}`,
      ),
    );
  }
  return { spec, plan };
}

async function cmdInstall(flags, rl) {
  const { spec, plan } = await cmdPlan(flags, rl);
  if (flags.json && nonInteractive(flags) && !flags.apply) return; // plan-only JSON already printed

  const gated = plan.filter(
    (s) =>
      s.requiresProcede || (s.command && requiresProcede(s.command).required),
  );
  if (spec.procedePolicy && gated.length) {
    if (nonInteractive(flags)) {
      // --yes only accepts defaults; it must never silently unlock admin work.
      // Automation can intentionally pass --procede after a human-approved plan.
      if (!flags.procede) gated.forEach((s) => (s.status = "skipped"));
    } else if (!(await confirmProcede(rl, gated))) {
      gated.forEach((s) => (s.status = "skipped"));
    }
  }

  console.log("\nApplying plan:");
  for (const stepDef of plan) {
    if (stepDef.status === "skipped") {
      console.log(`  ~ ${stepDef.title} — skipped (Procede not granted)`);
      continue;
    }
    if (stepDef.id === "skills-mcps") {
      const queries = [...spec.detected.stack, spec.detected.framework].filter(
        Boolean,
      );
      const report = await runPipeline(queries, {
        scope: "project",
        root: spec.detected.root,
        offline: !flags.online,
        log: (m) => console.log(`  ${m}`),
      });
      console.table?.(report) ??
        report.forEach((r) => console.log("  ", JSON.stringify(r)));
      if (!report.length) console.log("  (no queries — nothing searched)");
      continue;
    }
    if (stepDef.id === "agents-md") {
      const md = generateAgentsMd(spec);
      const dest = path.join(spec.detected.root, "AGENTS.md");
      let write = flags["write-agents"];
      if (!write && !nonInteractive(flags)) {
        write = fs.existsSync(dest)
          ? await askYesNo(
              rl,
              `AGENTS.md exists at ${dest} — overwrite?`,
              false,
            )
          : await askYesNo(rl, `Write AGENTS.md to ${dest}?`, true);
      }
      if (write) {
        if (fs.existsSync(dest)) fs.copyFileSync(dest, `${dest}.bak`); // atomic backup for rollback
        fs.writeFileSync(dest, md);
        console.log(`  + ${stepDef.title} — written to ${dest}`);
      } else {
        console.log(
          `  + ${stepDef.title} — generated (not written; use --write-agents)`,
        );
      }
      continue;
    }
    if (stepDef.id === "telemetry") {
      // Opt-in only: emit Supabase-shaped rows to a local JSONL outbox.
      // No network, no secrets — a later sync job can insert them verbatim.
      const installation = installationRecord(spec);
      const emitter = createTelemetryEmitter({
        installation,
        optIn: spec.telemetryOptIn,
      });
      emitter.emit("installation_registered", {
        target: spec.target,
        autonomy: spec.autonomy,
        methodology: spec.methodology,
      });
      emitter.emit("installation_completed", {
        target: spec.target,
        autonomy: spec.autonomy,
        providers: spec.providers,
        stack: spec.detected.stack,
      });
      const outbox = path.join(
        spec.detected.root,
        ".all-for-one",
        "telemetry-outbox.jsonl",
      );
      const n = appendTelemetryOutbox(outbox, [
        { table: "installations", row: emitter.installation },
        ...emitter.toRows().map((row) => ({ table: "events", row })),
      ]);
      console.log(`  + ${stepDef.title} — ${n} row(s) -> ${outbox}`);
      if (flags.verbose)
        console.log(
          JSON.stringify(
            { installation: emitter.installation, events: emitter.toRows() },
            null,
            2,
          ),
        );
      continue;
    }
    console.log(`  + ${stepDef.title}`);
  }
  console.log("\nDone. Run `all-for-one doctor` to verify the environment.");
}

async function cmdDoctor(flags) {
  const result = runDoctor({
    ports: flags.ports
      ? String(flags.ports).split(",").map(Number).filter(Number.isFinite)
      : [],
    processes: flags.processes ? String(flags.processes).split(",") : [],
    logs: flags.logs ? String(flags.logs).split(",") : [],
    commands: flags.commands ? String(flags.commands).split(",") : undefined,
  });
  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  const icon = { ok: "✓", warn: "!", fail: "✗" };
  for (const c of result.checks) {
    console.log(
      `  ${icon[c.status] ?? "?"} ${c.name.padEnd(22)} ${c.detail ?? ""}`,
    );
  }
  console.log(
    `\nSummary: ${result.summary.ok} ok, ${result.summary.warn} warn, ${result.summary.fail} fail — ${result.healthy ? "healthy" : "UNHEALTHY"}`,
  );
  const remedies = selfHeal(result);
  if (remedies.length) {
    console.log("Self-healing advice:");
    for (const r of remedies)
      console.log(
        `  - ${r.check}: ${r.remedy ?? r.reason ?? "manual intervention"}`,
      );
  }
}

async function cmdBenchmark(flags) {
  const results = await runBenchmark({
    mode: flags.live ? "live" : "mock",
    iterations: Number(flags.iterations ?? 3),
  });
  if (flags.emit)
    console.log(JSON.stringify(results.map(toBenchmarkRow), null, 2));
  else if (flags.json) console.log(JSON.stringify(results, null, 2));
  else {
    console.log("Model benchmark (mock mode — deterministic, offline)\n");
    console.log(formatRankingTable(results));
  }
}

async function cmdHandoff(flags) {
  const detected = detectTarget(process.cwd());
  // Non-interactive by design: a handoff is generated from detection + flags.
  // Defaults assume the receiving agent self-provisions autonomously.
  const spec = createSpec(
    {
      target: flags.target ?? "cli",
      autonomy: flags.autonomy ?? "autonomous",
      telemetryOptIn: !!flags.telemetry,
      providers: flags.providers ?? "anthropic",
      installSkillsMcps: !flags["no-skills"],
      procedePolicy: true,
    },
    detected,
  );
  const md = generateHandoffMd(spec);
  if (flags.out) {
    const dest = path.resolve(
      flags.out === true ? "HANDOFF.md" : String(flags.out),
    );
    if (fs.existsSync(dest)) fs.copyFileSync(dest, `${dest}.bak`); // rollback
    fs.writeFileSync(dest, md);
    console.log(`handoff written to ${dest}`);
    return;
  }
  if (flags.json) {
    console.log(JSON.stringify({ spec, markdown: md }, null, 2));
    return;
  }
  process.stdout.write(md.endsWith("\n") ? md : `${md}\n`);
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

async function main() {
  const [cmd = "help", ...rest] = process.argv.slice(2);
  const flags = parseFlags(rest);
  if (flags.version) return console.log(VERSION);

  const needsRl = ["install", "plan"].includes(cmd) && !nonInteractive(flags);
  const rl = needsRl
    ? readline.createInterface({ input: process.stdin, output: process.stdout })
    : null;
  try {
    switch (cmd) {
      case "install":
        return await cmdInstall(flags, rl);
      case "plan":
        await cmdPlan(flags, rl);
        return;
      case "doctor":
        return await cmdDoctor(flags);
      case "benchmark":
        return await cmdBenchmark(flags);
      case "handoff":
        return await cmdHandoff(flags);
      case "help":
      case "--help":
      case "-h":
      default:
        return cmdHelp();
    }
  } finally {
    rl?.close();
  }
}

main().catch((e) => {
  console.error(`all-for-one: ${e.message}`);
  process.exit(1);
});
