#!/usr/bin/env bash
set -euo pipefail

out="public"
rm -rf "$out"
mkdir -p "$out"
cp -R apps/web/. "$out"/

test -f "$out/index.html"
test -f "$out/styles.css"
test -f "$out/app.js"
echo "[build-web] static output ready in $out"
