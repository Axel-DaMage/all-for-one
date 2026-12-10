#!/usr/bin/env bash
# all-for-one smoke test — syntax + CLI exercice. Minimal by design (hackathon rule).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

echo "[smoke] syntax check (node --check)"
for f in \
  packages/cli/bin.js \
  packages/core/index.js \
  packages/core/skill-mcp-installer.js \
  packages/hermes/index.js \
  packages/hermes/auto_benchmark_models.js; do
  node --check "$ROOT/$f" && echo "  ok $f"
done

echo "[smoke] CLI help"
node "$ROOT/packages/cli/bin.js" help >/dev/null && echo "  ok help"

echo "[smoke] CLI plan (non-interactive)"
node "$ROOT/packages/cli/bin.js" plan --yes --json >/dev/null && echo "  ok plan"

echo "[smoke] CLI install (non-interactive, no writes: no telemetry/skills/agents flags)"
node "$ROOT/packages/cli/bin.js" install --yes --no-skills >/dev/null && echo "  ok install"

echo "[smoke] CLI benchmark (mock)"
node "$ROOT/packages/cli/bin.js" benchmark --mock --json >/dev/null && echo "  ok benchmark"

echo "[smoke] CLI doctor"
node "$ROOT/packages/cli/bin.js" doctor --json >/dev/null && echo "  ok doctor"

echo "[smoke] core module imports"
node -e "import('$ROOT/packages/core/index.js').then(m => { if (!m.generateInstallPlan || !m.telemetryEvent) process.exit(1); })" && echo "  ok core"
node -e "import('$ROOT/packages/hermes/index.js').then(m => { if (!m.runDoctor || !m.loadCuratedModels().length) process.exit(1); })" && echo "  ok hermes"

echo "[smoke] ALL OK"
