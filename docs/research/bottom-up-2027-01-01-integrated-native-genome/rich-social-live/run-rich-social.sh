#!/usr/bin/env bash
# From the recovered rich-social-live-v1/fresh directory, using the exact
# source and frozen audit inputs assembled by the parent run.sh.
set -euo pipefail
for i in 0 1;do for arm in active withheld;do
 node rich-social-run.mjs "$i" admission-withheld rich-social 3600 shadow on active shadow physical "$arm"
done;done
files=(rich-social-rich-life-active-0.json rich-social-rich-life-withheld-0.json rich-social-rich-life-active-1.json rich-social-rich-life-withheld-1.json)
node audit-rich-social.mjs rich-social-results.json "${files[@]}"
node audit-retained-social-rich.mjs rich-retained-results.json "${files[@]}"
node audit-own-appraisal-temporal.mjs rich-temporal-results.json "${files[@]}"
node audit-pose-contrast.mjs rich-pose-results.json "${files[@]}"
node audit-natural-nourishment-reuse.mjs rich-nourishment-results.json "${files[@]}"
node audit-peer-visible-no-change.mjs rich-nochange-results.json "${files[@]}"
node audit-thermal-holdout.mjs "${files[@]}" rich-thermal-results.json
node compact-rich-results.mjs
node audit-nochange-coeligibility.mjs "${files[@]}"
node audit-custody-binding.mjs rich-custody-binding-results.json "${files[@]}"
CUSTODY_BINDING_IDENTITY=1 node audit-custody-binding.mjs rich-custody-identity-results.json "${files[@]}"
for i in 0 1;do
 node rich-social-custody-live-run.mjs "$i" admission-withheld rich-social 180 shadow on active shadow physical active
 node audit-rich-live-prefix.mjs rich-social-custody-binding-live-active-"$i".json rich-social-rich-life-active-"$i".json rich-custody-live-prefix-"$i".json
done
