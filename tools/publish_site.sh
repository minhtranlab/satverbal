#!/usr/bin/env bash
# Publish site/ (the nice-link page, ticket #39) to the gh-pages branch → https://minhtranlab.github.io/satverbal/
# Only site/ goes there (no code, no data): the files of site/ + .nojekyll, nothing else.
# SVL #57: the GitHub Action runs this on every push to main (job "site", after the tests incl. no_leak) — it commits only when
# the content differs from gh-pages, so "site/ changed on main" = published. A chat can still run it by hand from the repo root.
# Prints "gh-pages: published <sha>" or "gh-pages: nothing to publish"; with GITHUB_OUTPUT set it also writes published=yes|no.
set -euo pipefail
ROOT=$(git rev-parse --show-toplevel); cd "$ROOT"
REMOTE=${SITE_REMOTE:-origin}
SRC=$(git rev-parse --short HEAD)
# no_leak on site/ too: only the page, the icons and the Home Screen manifest may be published (same list as tests/no_leak_test.js)
for f in site/*; do
  case "$(basename "$f")" in
    index.html|icon.svg|manifest.webmanifest|favicon.ico|icon-[0-9]*.png) ;;
    *) echo "::error::$f is not allowed on the Pages site (index.html + icons + manifest only)"; exit 1 ;;
  esac
done
git config user.email >/dev/null || git config user.email 'github-actions[bot]@users.noreply.github.com'
git config user.name  >/dev/null || git config user.name  'github-actions[bot]'
TMP=$(mktemp -d)
trap 'cd "$ROOT"; git worktree remove --force "$TMP" 2>/dev/null || true; rm -rf "$TMP"' EXIT
if git ls-remote --exit-code --heads "$REMOTE" gh-pages >/dev/null; then
  # explicit refspec: a single-branch clone (or the Action's checkout) has no origin/gh-pages otherwise (#56)
  git fetch -q "$REMOTE" +refs/heads/gh-pages:refs/remotes/"$REMOTE"/gh-pages
  git worktree add -q --detach "$TMP" "$REMOTE"/gh-pages
else
  echo "gh-pages does not exist yet → first publish"
  git worktree add -q --detach "$TMP"
  (cd "$TMP" && git checkout -q --orphan "site-publish-$$" && git rm -rqf . )
fi
find "$TMP" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp site/* "$TMP"/ && touch "$TMP/.nojekyll"
cd "$TMP" && git add -A
if git diff --cached --quiet; then
  echo "gh-pages: nothing to publish (same as site/ at $SRC)"
  if [ -n "${GITHUB_OUTPUT:-}" ]; then echo "published=no" >> "$GITHUB_OUTPUT"; fi
else
  git commit -q -m "site: publish from main $SRC"
  git push -q "$REMOTE" HEAD:refs/heads/gh-pages
  echo "gh-pages: published $(git rev-parse --short HEAD) (from main $SRC)"
  if [ -n "${GITHUB_OUTPUT:-}" ]; then echo "published=yes" >> "$GITHUB_OUTPUT"; fi
fi
cd "$ROOT"
