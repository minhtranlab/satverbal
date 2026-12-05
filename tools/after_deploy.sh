#!/usr/bin/env bash
# SVL #55 (copied from Math Gym #97 tools/after_deploy.sh). After a new version of a web-app deployment: wait until the web app SERVES that build, then run the Sheet update
# (?update=1) and clear the question cache (?flush=1) on it. Used by .github/workflows/deploy.yml; runnable by hand.
#   DEPLOY_ID=<deployment id> WANT=<7-char commit> [WAIT_MAX=180] [SKIP_UPDATE=1] bash tools/after_deploy.sh
# Why: right after `clasp create-deployment` the old version can still answer for a while (#96: ?update=1 answered
# "already up to date · v0.21.1" from the old code and the new columns were not added).
set -u
BASE="https://script.google.com/macros/s/${DEPLOY_ID:?DEPLOY_ID missing}/exec"
WANT="${WANT:?WANT (7-char commit) missing}"; WANT="${WANT:0:7}"
WAIT_MAX="${WAIT_MAX:-180}"
get() { curl -sSL --max-time "${2:-60}" "$BASE?$1" 2>/dev/null | head -c 400 || true; }
short() { printf '%s' "$1" | tr '\n' ' ' | cut -c1-140; }

# 1. wait for the build (back-off 5 → 10 → 20 → 30 s, at most WAIT_MAX s)
end=$((SECONDS + WAIT_MAX)); d=5; ok=""
while :; do
  R="$(get build=1 60)"
  case "$R" in "SAT Verbal Lib build: $WANT"*) ok=1; echo "→ $R (after $((SECONDS)) s)"; break ;; esac
  [ $SECONDS -ge $end ] && break
  echo "→ not yet: $(short "$R" | cut -c1-60) · again in ${d} s"; sleep "$d"; d=$(( d * 2 > 30 ? 30 : d * 2 ))
done
if [ -z "$ok" ]; then
  echo "::error::The web app still serves another build after ${WAIT_MAX} s (wanted $WANT, last answer: $(short "$R" | cut -c1-80)). Nothing was updated: open <web app>?build=1, then ?update=1 and ?flush=1 by hand once it says $WANT."
  exit 1
fi

# 2. Sheet update on that build; an answer from another build = wait and ask again
if [ -z "${SKIP_UPDATE:-}" ]; then
  done_ok=""
  for i in 1 2 3 4 5 6; do
    R="$(get update=1 330)"; echo "→ $(short "$R")"
    case "$R" in
      "SAT Verbal Lib update: FAILED"*) echo "::error::Sheet update failed: open the Apps Script editor → Executions to see which step"; exit 1 ;;
      "SAT Verbal Lib update: "*"· build $WANT"*)
        case "$R" in "SAT Verbal Lib update: busy"*) sleep 30 ;; *) done_ok=1; break ;; esac ;;
      "SAT Verbal Lib update: "*) echo "  (answered by another build — waiting)"; sleep 20 ;;
      *) echo "::warning::No answer from the web app. If it says authorization is required: Minh opens the Apps Script editor, runs updateAfterNewVersion once and presses Allow"; sleep 20 ;;
    esac
  done
  [ -n "$done_ok" ] || { echo "::error::?update=1 never answered from build $WANT"; exit 1; }
fi

# 3. clear the question cache on that build
for i in 1 2 3; do
  R="$(get flush=1 120)"; echo "→ $(short "$R")"
  case "$R" in *"flushed · build $WANT"*) exit 0 ;; *"wait 10 s"*|*"· build "*) sleep 12 ;; *) sleep 10 ;; esac
done
echo "::warning::?flush=1 did not answer 'flushed · build $WANT' — open <web app>?flush=1 by hand"
exit 0
