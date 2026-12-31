#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
base="$repo/docs/research/bottom-up-2026-12-28"
ret="$repo/docs/research/bottom-up-2026-12-28-retention"
fresh="$repo/docs/research/bottom-up-2026-12-28-deferred"
typed="$repo/docs/research/bottom-up-2026-12-30-native-custody"
reg="$repo/docs/research/bottom-up-2026-12-30-native-regulation"
hold="$repo/docs/research/bottom-up-2026-12-31-native-holdout"
pred="$repo/docs/research/bottom-up-2026-12-31-outcome-prediction"
cur="$repo/docs/research/bottom-up-2026-12-31-predictive-curiosity"
peer="$repo/docs/research/bottom-up-2026-12-31-peer-custody"
inq="$repo/docs/research/bottom-up-2026-12-31-peer-inquiry"
for pkg in "$here" "$base" "$ret" "$fresh" "$typed" "$reg" "$hold" "$pred" "$cur" "$peer" "$inq"; do (cd "$pkg"; sha256sum -c MANIFEST.sha256); done
lab="$(mktemp -d)"; trap 'rm -rf "$lab"' EXIT
mkdir "$lab"/{social,fresh,native-holdout,native-lifetime}
cd "$lab/social"
cp "$base/"* .; cp "$ret/"*.mjs .
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json | tar -x -C source
(cd source; patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256; sha256sum -c package.sha256
for dest in fresh native-holdout native-lifetime; do
 cp ./*.mjs "$lab/$dest/"
 ln -s ../social/source "$lab/$dest/source"
done
cp "$fresh/panel.json" "$lab/fresh/"
cp "$hold/panel.json" "$lab/native-holdout/"
(cd "$lab/fresh"; node imitation-run.mjs 0 shadow)
(cd "$lab/native-holdout"; node imitation-run.mjs 0 shadow; node imitation-run.mjs 5 shadow)
cd "$lab/native-lifetime"
cp "$typed/"{typed-outcome,paid-receipt,custody-opportunity}.mjs .
cp "$reg/decision-regulation.mjs" .
cp "$cur/predictive-curiosity.mjs" .
cp "$peer/"{peer-custody-memory,visible-custody-transition}.mjs .
cp "$inq/"{peer-inquiry,peer-attention}.mjs .
cp "$pred/native-prediction-port.mjs" .
cp "$repo/dna/experimental/"{outcome-predictor,general-specific}.mjs .
cp "$here/"*.mjs "$here/"*.sha256 "$here/"*.md "$here/prior-starts.json" "$here/parity-panel.json" .
sha256sum -c freeze.sha256
sha256sum -c dependencies.sha256
rm source; cp -a ../social/source source
(cd source; patch --batch -p1 < "$inq/attention-source.patch")
(cd .; sha256sum -c "$inq/attention-source.sha256")
node select.mjs
sha256sum -c panel-freeze.sha256
node guards-lifetime.mjs; node guards-reuse.mjs
sha256sum -c conflict-check.sha256; node guards-conflict.mjs
node lifetime-run.mjs 0 shadow parity 180
node verify-parity.mjs > parity-results.json
cp panel.json long-panel.json
for i in 0 1; do for mode in active shadow peer-withheld; do node lifetime-run.mjs "$i" "$mode" long 480; done; done
node verify-lifetime.mjs
sha256sum -c compact-check.sha256
node compact.mjs
sha256sum -c first-check.sha256; node verify-first.mjs
sha256sum -c expected.sha256
