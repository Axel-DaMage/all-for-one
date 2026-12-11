# all-for-one

[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue.svg)](LICENSE)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Supabase](https://img.shields.io/badge/backend-Supabase-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Deploy: Vercel](https://img.shields.io/badge/deploy-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com)
[![Status: prototype](https://img.shields.io/badge/status-prototype-orange.svg)](#status)

> **Local-first installer for AI agent environments with Supabase, audited skills/MCPs, actionable handoffs, and self-healing** — built in turbo mode for Supabase Builder Day.

`all-for-one` installs and configures AI-agent workspaces with a minimal number of questions: it detects your stack, generates a spec and an install plan, audits skills/MCPs before installing them, produces a project-specific `AGENTS.md`, and keeps everything observable through a dependency-free CLI, a doctor/self-healing layer, and a Supabase backend for opt-in telemetry and metrics.

## Status

This is a **hackathon prototype**. It is functional and security-conscious by design, but several integrations are intentionally skeletons:

- `benchmark` runs in **mock mode** by default — deterministic and offline. The `--live` flag exists but real provider calls are not wired yet; it degrades gracefully back to mock results.
- Telemetry never leaves the machine: opt-in events are appended to a local JSONL outbox shaped like the Supabase tables, ready for a future sync job.
- The landing metrics view renders static/demo values; live `public_metrics` wiring is on the roadmap.

## Features

- **Artemisa-style installer** — six simple questions (target, autonomy mode, telemetry, providers, skills/MCPs, Procede policy); everything inferable is auto-detected (stack, package manager, framework, git remote, MCPs, skills).
- **Spec Driven Development** — `core` builds a spec from answers + detection, generates an ordered install plan, plans atomic subagent tasks, and emits a tailored `AGENTS.md` for the target project.
- **Audited skill/MCP installs** — registry pipeline (search → shortlist → security audit → install → verify). Nothing is installed without a `clean` verdict; offline by default (`--online` opts in to network access).
- **Hermes layer** — environment doctor (commands, listening ports, processes, logs, memory, disk), conservative self-healing advice, curated model catalog, and model ranking.
- **Procede gate** — administrative steps in the install plan are flagged and blocked until the literal keyword `Procede` is typed (`-y` never unlocks them; `--procede` does, deliberately).
- **Privacy-first telemetry** — strictly opt-in, no secrets, payload sanitization, pseudonymized data, written to a local outbox — never to the network.
- **Minimal web** — static landing (no build step, no framework) with black/white theme toggle, ES/EN i18n, Chile-accent palette, island animation, and a minimalist metrics view.

## Quickstart

Requirements: **Node.js ≥ 20** and Bash. No dependencies to install — the CLI is dependency-free.

```bash
git clone https://github.com/Axel-DaMage/all-for-one.git
cd all-for-one

# Interactive installer (asks the 6 questions)
npm run cli -- install

# Or fully non-interactive
npm run cli -- install --yes --no-skills
```

## CLI

Entry point: `packages/cli/bin.js` (exposed as `all-for-one` via `bin`, or `npm run cli --`).

```bash
all-for-one install     # Interactive installer: questions -> spec -> plan -> apply
all-for-one plan        # Show the install plan without applying (safe, read-only)
all-for-one doctor      # Diagnose environment: commands, ports, processes, logs, memory, disk
all-for-one benchmark   # Rank curated models (mock mode by default, deterministic/offline)
all-for-one help        # Usage
```

Common flags:

| Flag | Effect |
| --- | --- |
| `-y`, `--yes` | Accept defaults, no prompts (never unlocks Procede-gated steps) |
| `--json` | Machine-readable output |
| `--target=<t>` | `cli` \| `web` \| `ai_app` \| `provider` \| `gem` |
| `--autonomy=<m>` | `normal` \| `turbo` \| `autonomous` |
| `--providers=a,b` | `cognition`, `openai`, `anthropic`, `google`, `custom` |
| `--telemetry` | Opt in to telemetry (default: off) |
| `--no-skills` | Skip the skill/MCP install step |
| `--online` | Allow registry network access for skill installs |
| `--write-agents` | Write the generated `AGENTS.md` to the target root |
| `--procede` | Explicitly unlock Procede-gated steps in non-interactive runs |
| `--ports=1,2` / `--processes=a,b` / `--logs=a,b` / `--commands=a,b` | Doctor check targets |
| `--emit` | Benchmark output as `model_benchmarks`-compatible rows (JSON) |
| `--live` / `--iterations=n` | Benchmark mode / iteration count |

Examples:

```bash
node packages/cli/bin.js plan --yes --json
node packages/cli/bin.js doctor --ports=5432 --processes=node --json
node packages/cli/bin.js benchmark --emit
```

## Web & deploy

The web app (`apps/web`) is plain HTML/CSS/JS — no bundler.

```bash
npm run web        # serve apps/web on http://localhost:4173 (python3 http.server)
npm run build:web  # copy apps/web -> public/ (the deploy artifact)
```

Vercel deploys are configured in `vercel.json`: `buildCommand` runs `ops/scripts/build-web.sh` and `outputDirectory` is `public/` (which is gitignored and regenerated on each build).

## Architecture

```text
all-for-one/
  apps/
    web/                 # Static landing + metrics view (theme toggle, i18n es/en)
  packages/
    core/                # Spec/planner, target detection, telemetry events,
                         #   Procede policy, AGENTS.md generator, skill/MCP installer
    cli/                 # Dependency-free terminal entry point (bin.js)
    hermes/              # Doctor checks, self-healing advice, curated_models.json,
                         #   benchmark ranking (mock mode)
  supabase/
    migrations/          # Schema, RLS policies, public_metrics view
    seed/                # Deterministic demo rows (local/dev only)
    config.toml          # project_id = "all-for-one"
  ops/
    scripts/             # smoke.sh, build-web.sh
  .devin/skills/         # Audited project skills (supabase)
```

Data flow: **CLI/web → spec → plan → apply** (skills audited, AGENTS.md generated with `.bak` backup, telemetry appended to `.all-for-one/telemetry-outbox.jsonl`). The Supabase backend consumes the same row shapes server-side; `service_role` never reaches the frontend.

## Supabase

Remote project: `all-for-one` (`project_ref: ibfdpfvumlhrgbaayjqi`, org `builder-day`, region `sa-east-1`).

```bash
supabase link --project-ref ibfdpfvumlhrgbaayjqi
supabase db push        # apply migrations
supabase db reset       # local dev: also runs seed/seed.sql
```

**Tables** (all RLS-enabled, deny-by-default, zero `anon` access):

| Table | Contents |
| --- | --- |
| `profiles` | Optional 1:1 mirror of `auth.users`; only `github_username` (pseudonymized — no emails, no secrets) |
| `installations` | One row per install run (`target`, `mode`, `telemetry_opt_in`, `metadata`); owner-only via RLS, append-only |
| `events` | Telemetry/audit events per installation; reachable only through an owned installation |
| `model_benchmarks` | Anonymous global benchmark results (`model`, `provider`, `latency_ms`, `score`); readable by authenticated clients, inserts are backend-only |
| `skill_installs` | Audited skill installs with `verdict` (`clean`/`suspicious`/`malicious`/`rejected`) and `scope` |
| `mcp_installs` | MCP servers configured per installation (`server`, `transport`, `enabled`) |

**View**: `public_metrics` — aggregate counters (users, installations, telemetry opt-ins, skill/MCP installs, benchmarks, avg latency) with `security_invoker = true`, granted to `authenticated` only.

**Telemetry & privacy**

- Opt-in only (`--telemetry`); default is off.
- CLI writes Supabase-shaped rows to `.all-for-one/telemetry-outbox.jsonl` — no network, no secrets.
- Payloads are sanitized and user data is pseudonymized by design.

## Development

```bash
npm run smoke      # node --check all sources + exercises the CLI (help, plan, install, benchmark, doctor)
npm run build:web  # verify the static build pipeline
```

Smoke is the entire test strategy — a deliberate hackathon rule. Migrations are plain SQL; the reconcile migration is idempotent and non-destructive.

## Roadmap

- Live benchmark mode: provider adapters + API keys for real latency/cost measurements.
- Backend sync job: flush `.all-for-one/telemetry-outbox.jsonl` into `installations`/`events` via `service_role`.
- Edge function to serve `public_metrics` anonymously to the landing page.
- Supabase Auth sign-up flow linking `profiles` to installations.
- Skill/MCP registry install beyond audit-report skeleton; more providers in `curated_models.json`.

## License

[GPL-3.0-only](LICENSE) © all-for-one contributors.
