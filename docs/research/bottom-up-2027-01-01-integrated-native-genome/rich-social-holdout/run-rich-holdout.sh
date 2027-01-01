#!/usr/bin/env bash
set -euo pipefail
# In rich-social-holdout-v1/fresh after source-only preparation.
for i in 0 1;do
 node rich-social-holdout-run.mjs "$i" admission-withheld rich-social-holdout 1200 shadow on active shadow physical active
done
files=(rich-social-holdout-custody-binding-live-active-0.json rich-social-holdout-custody-binding-live-active-1.json)
node audit-custody-binding.mjs holdout-custody-strict.json "${files[@]}"
CUSTODY_BINDING_IDENTITY=1 node audit-custody-binding.mjs holdout-custody-identity.json "${files[@]}"
node audit-holdout-custody-live.mjs "${files[@]}"
node audit-pose-contrast.mjs holdout-pose.json "${files[@]}"
node audit-natural-nourishment-reuse.mjs holdout-nourishment.json "${files[@]}"
node audit-peer-visible-no-change.mjs holdout-nochange.json "${files[@]}"
