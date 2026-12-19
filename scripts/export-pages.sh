#!/usr/bin/env bash
# Static build for GitHub Pages (no server, no e-mail account; optional access-code sync): ./scripts/export-pages.sh /papa-connect
# Output: out/ — copy its contents into the Pages repository root.
set -euo pipefail
BASE_PATH="${1:-}"
# Public values only (project URL + publishable key). E-mail accounts off, access-code sync on.
: "${NEXT_PUBLIC_SUPABASE_URL:=https://hymzaphrzhqgdceucwme.supabase.co}"
: "${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:=sb_publishable_ScJOAeMQcIhUnhO67mKkeA_fH1cr9Gg}"
export NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
NEXT_PUBLIC_ACCOUNTS=off NEXT_PUBLIC_CODE_SYNC=1 STATIC_EXPORT=1 BASE_PATH="$BASE_PATH" npx next build
touch out/.nojekyll   # Pages must serve the _next/ folder
echo "Static export ready in out/ (base path: ${BASE_PATH:-/})"
