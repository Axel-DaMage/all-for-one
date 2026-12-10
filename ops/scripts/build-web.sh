#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
out="$ROOT/public"
rm -rf -- "$out"
mkdir -p "$out"
cp -R "$ROOT/apps/web/." "$out"/

test -f "$out/index.html"
test -f "$out/styles.css"
test -f "$out/app.js"
echo "[build-web] static output ready in $out"
