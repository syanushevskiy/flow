#!/usr/bin/env bash
#
# Guarantee a FRESH end-to-end run, immune to the stale-server class of flake
# (see doc/bdd-stability.md, P0). A plain `pnpm test:e2e` reuses whatever dev
# server is already listening on 5773/5774 (`reuseExistingServer`), so a server
# left running on an older build silently tests stale code — once that wedged
# the suite for 11 minutes. This target removes every source of staleness:
#
#   1. kills anything bound to 5773 (apps/main) and 5774 (playground)
#   2. clears Vite's optimizeDeps caches (a known source of stale-chunk errors)
#   3. rebuilds every workspace package the dev servers consume
#   4. runs the suite with reuse DISABLED (E2E_FRESH=1), so Playwright spawns
#      and owns its own servers off the just-built output
#
# Use this — not `pnpm test:e2e` — whenever a green/red result must be trusted.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "› freeing ports 5773 / 5774 (dev servers) and 9323 (HTML report)…"
# 5773/5774: a wedged or stale dev server. 9323: a leftover Playwright HTML
# report server from a prior run — it lingers at 0% CPU holding the port and,
# overlapping a new run, clutters the machine into a wedge.
lsof -ti:5773,5774,9323 2>/dev/null | xargs kill -9 2>/dev/null || true

echo "› clearing Vite caches…"
find . -type d -name ".vite" -path "*/node_modules/*" -prune -exec rm -rf {} + 2>/dev/null || true

echo "› building workspace packages…"
pnpm build

echo "› running e2e against fresh servers…"
E2E_FRESH=1 pnpm test:e2e
