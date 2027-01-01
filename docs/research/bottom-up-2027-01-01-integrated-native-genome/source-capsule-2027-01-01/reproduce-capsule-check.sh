#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
panel="$(realpath "$1")";rawref="$(realpath "$2")";liveref="$(realpath "$3")"
lab="$(mktemp -d)";trap 'rm -rf "$lab"' EXIT
tar -xJf "$here/native-source-capsule.tar.xz" -C "$lab"
(cd "$lab";sha256sum -c CAPSULE.sha256 >/dev/null)
for v in raw instrumented;do cp "$panel" "$lab/$v/observation-pause-holdout-panel.json";done
sed 's/a.equal(seconds,900)/a.equal(seconds,60)/' "$lab/raw/contact-phase-baseline-run.mjs" > "$lab/raw/capsule-raw-check-run.mjs"
sed 's/a.equal(seconds,900)/a.equal(seconds,60)/' "$lab/instrumented/contact-phase-instrumented-run.mjs" > "$lab/instrumented/capsule-instrumented-check-run.mjs"
(cd "$lab/raw";node --max-old-space-size=4096 capsule-raw-check-run.mjs 0 admission-active observation-pause-holdout 60 shadow on active shadow physical active withheld multi active withheld)
(cd "$lab/instrumented";node --max-old-space-size=4096 capsule-instrumented-check-run.mjs 0 admission-active observation-pause-holdout 60 shadow on active shadow physical active withheld multi active withheld)
node --max-old-space-size=4096 "$here/audit-capsule-prefix.mjs" "$lab/proof.json" "$lab/raw/observation-pause-holdout-dual-observed-window-live-0.json" "$rawref" "$lab/instrumented/observation-pause-holdout-intervention-information-live-0.json" "$liveref"
cmp "$lab/proof.json" "$here/capsule-prefix-proof.json"
