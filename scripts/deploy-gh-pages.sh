#!/usr/bin/env bash
set -euo pipefail

# Build production bundle (with base=/linear-algebra-iit-jam-ms-2027/)
pnpm run validate:data
pnpm run build

REPO_URL="$(git config --get remote.origin.url)"
if [ -z "$REPO_URL" ]; then
  echo "ERROR: No git remote 'origin' configured." >&2
  exit 1
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

cp -R dist/. "$TMP_DIR/"
touch "$TMP_DIR/.nojekyll"

cd "$TMP_DIR"
git init -b gh-pages >/dev/null
git add -A
git commit -m "Deploy GitHub Pages build ($(date -u '+%Y-%m-%d %H:%M UTC'))" >/dev/null
git push --force "$REPO_URL" gh-pages

echo "Deployed dist/ to gh-pages branch of $REPO_URL"
