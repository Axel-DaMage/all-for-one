// @all-for-one/hermes — model benchmark skeleton.
// Modes: `mock` (default, deterministic, instant, offline) | `live` (requires
// provider adapters + keys; falls back to mock when unavailable).
// Run standalone: node auto_benchmark_models.js --mock [--json] [--goal=balanced]

import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { loadCuratedModels, scoreModel } from "./index.js";

// ---------------------------------------------------------------------------
// Mock engine — deterministic jitter from a stable hash so runs are comparable.
// ---------------------------------------------------------------------------

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function jitter(seed, i) {
  // Deterministic pseudo-random in [0.85, 1.15]
  const x = Math.sin(seed + i * 97) * 10000;
  return 0.85 + (x - Math.floor(x)) * 0.3;
}

export function mockBenchmark(model, { iterations = 3 } = {}) {
  const seed = hashSeed(model.id);
  // Base latency in ms: inverse of speed rating, shaped like real TTFT+completion.
  const base = (6 - (model.speed ?? 3)) * 350 + (seed % 250);
  const latencies = Array.from({ length: iterations }, (_, i) =>
    Math.round(base * jitter(seed, i)),
  );
  latencies.sort((a, b) => a - b);
  const p50 = latencies[Math.floor(latencies.length / 2)];
  const costIn = Number(model.cost?.in ?? 1);
  const costOut = Number(model.cost?.out ?? costIn * 4);
  // Rough per-call estimate: 2k in / 500 out tokens for a benchmark prompt.
  const costEstimate = (costIn * 2 + costOut * 0.5) / 1000;
  return {
    model: model.id,
    provider: model.provider,
    label: model.label ?? model.id,
    latency_ms: p50,
    latencies,
    success: true,
    cost_estimate: Math.round(costEstimate * 10000) / 10000,
    quality: model.quality ?? 3,
  };
}

// ---------------------------------------------------------------------------
// Benchmark runner + scoring from measured results.
// ---------------------------------------------------------------------------

export function benchmarkScore(result, all) {
  const maxLat = Math.max(...all.map((r) => r.latency_ms), 1);
  const maxCost = Math.max(...all.map((r) => r.cost_estimate), 0.0001);
  const latencyN = 1 - result.latency_ms / maxLat;
  const costN = 1 - result.cost_estimate / maxCost;
  const qualityN = result.quality / 5;
  return (
    Math.round(1000 * (0.4 * qualityN + 0.35 * latencyN + 0.25 * costN)) / 10
  );
}

export async function runBenchmark({
  models = null,
  mode = "mock",
  iterations = 3,
} = {}) {
  const pool = (models ?? loadCuratedModels()).filter(
    (m) => m.active !== false,
  );
  if (mode !== "mock") {
    // Live mode: real provider calls need adapters + keys; not wired in the
    // prototype, so we degrade gracefully instead of fabricating results.
    process.stderr.write(
      "[benchmark] live mode not configured — falling back to mock\n",
    );
  }
  const results = pool.map((m) => mockBenchmark(m, { iterations }));
  for (const r of results) r.score = benchmarkScore(r, results);
  return results.sort((a, b) => b.score - a.score);
}

// Row matching public.model_benchmarks — insert-ready for Supabase
// (`supabase.from("model_benchmarks").insert(row)`), fully offline.
export function toBenchmarkRow(result) {
  return {
    id: randomUUID(),
    model: result.model,
    provider: result.provider,
    latency_ms: result.latency_ms,
    success: result.success,
    cost_estimate: result.cost_estimate,
    score: result.score,
    payload: {
      label: result.label,
      latencies: result.latencies,
      quality: result.quality,
    },
    created_at: new Date().toISOString(),
  };
}

export function formatRankingTable(results) {
  const rows = [
    ["#", "model", "provider", "p50 ms", "cost $/call", "quality", "score"],
    ...results.map((r, i) => [
      String(i + 1),
      r.model,
      r.provider,
      String(r.latency_ms),
      r.cost_estimate.toFixed(4),
      `${r.quality}/5`,
      String(r.score),
    ]),
  ];
  const widths = rows[0].map((_, c) =>
    Math.max(...rows.map((r) => r[c].length)),
  );
  const fmt = (r) => r.map((cell, c) => cell.padEnd(widths[c])).join("  ");
  return [
    fmt(rows[0]),
    widths.map((w) => "-".repeat(w)).join("  "),
    ...rows.slice(1).map(fmt),
  ].join("\n");
}

// ---------------------------------------------------------------------------
// Standalone entry
// ---------------------------------------------------------------------------

export function parseFlags(argv) {
  const flags = { _: [] };
  for (const a of argv) {
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=");
      flags[k] = v ?? true;
    } else flags._.push(a);
  }
  return flags;
}

async function main() {
  const flags = parseFlags(process.argv.slice(2));
  const results = await runBenchmark({
    mode: flags.live ? "live" : "mock",
    iterations: Number(flags.iterations ?? 3),
  });
  if (flags.json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    console.log("Model benchmark (mock mode — deterministic, offline)\n");
    console.log(formatRankingTable(results));
  }
}

const invokedAsScript =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedAsScript) {
  main().catch((e) => {
    console.error(`benchmark failed: ${e.message}`);
    process.exit(1);
  });
}
