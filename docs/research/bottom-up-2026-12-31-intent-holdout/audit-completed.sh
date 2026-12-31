#!/usr/bin/env bash
set -euo pipefail
# Run from a lab directory containing original fresh-panel.json and raw
# fresh-intent-{active,withheld}-{0,1,2}.json plus the same frozen adapters.
here="$(cd "$(dirname "$0")" && pwd)"
cp "$here/"{audit-holdout,audit-holdout-body-opportunities,audit-holdout-body-predictions}.mjs .
node audit-holdout.mjs
cmp holdout-results.json "$here/holdout-results.json"
node audit-holdout-body-opportunities.mjs
cmp fresh-body-opportunity-results.json "$here/fresh-body-opportunity-results.json"
node audit-holdout-body-predictions.mjs
cmp fresh-body-prediction-compact.json "$here/fresh-body-prediction-compact.json"
