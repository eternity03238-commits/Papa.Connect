#!/usr/bin/env bash
# Static build for GitHub Pages (no server, no account): ./scripts/export-pages.sh /papa-connect
# Output: out/ — copy its contents into the Pages repository root.
set -euo pipefail
BASE_PATH="${1:-}"
env -u NEXT_PUBLIC_SUPABASE_URL -u NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY \
  STATIC_EXPORT=1 BASE_PATH="$BASE_PATH" npx next build
touch out/.nojekyll   # Pages must serve the _next/ folder
echo "Static export ready in out/ (base path: ${BASE_PATH:-/})"
