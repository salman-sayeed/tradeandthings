#!/usr/bin/env bash
# Vercel "Ignored Build Step" (docs/DEPLOY.md, SPEC section 4). One script, one argument:
#   shop project:  bash scripts/ignore-build.sh shop
#   admin project: bash scripts/ignore-build.sh admin
# Vercel's rule: exit 0 = skip this build, exit 1 = build.
#
# - Only production builds (main) run. There is one database and previews must never use it,
#   so preview builds are skipped (decided Oct 21).
# - A push rebuilds only the project whose code changed. docs/, READMEs and supabase/ (deployed
#   with `supabase db push`) rebuild nothing. Anything not listed below is shared: both build.
set -u
project="${1:-}"
if [ "$project" != "shop" ] && [ "$project" != "admin" ]; then
  echo "usage: ignore-build.sh shop|admin"; exit 1
fi

if [ "${VERCEL_ENV:-}" != "production" ]; then
  echo "Skip: ${VERCEL_ENV:-unknown} build (only production builds run)"; exit 0
fi

# Compare with the last deployed commit; if it is unknown or not in the clone, build.
base="${VERCEL_GIT_PREVIOUS_SHA:-}"
if [ -z "$base" ] || ! git cat-file -e "$base^{commit}" 2>/dev/null; then
  base="HEAD^"
fi
if ! changed=$(git diff --name-only "$base" HEAD 2>/dev/null); then
  echo "Build: cannot compare with $base"; exit 1
fi

scope_of() {
  case "$1" in
    docs/*|supabase/*|.claude/*|CLAUDE.md|README.md|*/README.md|scripts/dev-admin.mjs|scripts/check-admin-auth.mjs) echo none ;;
    # Used by checkout (new-order push), so the shop needs it too.
    src/features/admin/alerts/*) echo both ;;
    src/app/admin/*|src/features/admin/*|src/app/api/cron/*|public/admin-sw.js|public/admin.webmanifest) echo admin ;;
    src/app/\(shop\)/*|src/app/api/*|src/features/*) echo shop ;;
    *) echo both ;;
  esac
}

for file in $changed; do
  scope=$(scope_of "$file")
  if [ "$scope" = both ] || [ "$scope" = "$project" ]; then
    echo "Build: $file changed"; exit 1
  fi
done
echo "Skip: no $project files changed since $base"; exit 0
