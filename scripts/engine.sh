#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../engine"
mkdir -p ../dist
if [[ -z "${BLOOD_WASM_LD:-}" ]] && ! command -v wasm-ld >/dev/null && command -v rustc >/dev/null; then
    linker=$(find "$(rustc --print sysroot)" -name wasm-ld -type f -print -quit)
    if [[ -n "$linker" ]]; then export BLOOD_WASM_LD="$linker"; fi
fi
blood check
blood test
blood lint
blood build chaos.main --release -o ../dist/chaos
blood build chaos.step --target wasm32-unknown-unknown --emit cdylib --release -o ../web/engine.wasm
../dist/chaos 1 1000
