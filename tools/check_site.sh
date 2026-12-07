#!/usr/bin/env bash
# SVL #57: after publishing, check that https://minhtranlab.github.io/satverbal/ serves EXACTLY the files of site/ (sha-256 of each file).
# GitHub Pages rebuilds gh-pages in ~30 s and its cache keeps a file up to 10 min, so this polls (back-off 10 → 60 s) up to WAIT_MAX s
# (default 600) and asks with ?v=<commit> so a cached copy is not taken for the new one. Exit 1 with the list of files that still differ.
set -euo pipefail
ROOT=$(git rev-parse --show-toplevel); cd "$ROOT"
BASE=${SITE_URL:-https://minhtranlab.github.io/satverbal/}
WAIT_MAX=${WAIT_MAX:-600}
V=$(git rev-parse --short HEAD)
sha() { sha256sum | cut -c1-16; }
start=$(date +%s); pause=10
while :; do
  bad=()
  for f in site/*; do
    n=$(basename "$f"); want=$(sha < "$f")
    got=$(curl -fsSL --max-time 20 "${BASE}${n}?v=${V}-$(date +%s)" 2>/dev/null | sha || true)
    [ "$got" = "$want" ] || bad+=("$n")
  done
  if [ ${#bad[@]} -eq 0 ]; then
    echo "Pages serves site/ of $V: $(ls site | wc -l) files, sha-256 equal (icon-180.png $(sha < site/icon-180.png)) after $(( $(date +%s) - start )) s"
    exit 0
  fi
  if [ $(( $(date +%s) - start )) -ge "$WAIT_MAX" ]; then
    echo "::error::After ${WAIT_MAX} s ${BASE} still serves old/missing: ${bad[*]} (Settings → Pages: branch gh-pages / root?)"; exit 1
  fi
  echo "still old: ${bad[*]} — waiting ${pause} s"; sleep "$pause"; pause=$(( pause * 2 > 60 ? 60 : pause * 2 ))
done
