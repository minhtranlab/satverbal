#!/usr/bin/env bash
# Harness inputs: nothing to download for SVL (no MathJax / MathQuill / Desmos). Uses only the made-up fixture library (tests/fixtures/library).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p .work
echo "harness ready"
