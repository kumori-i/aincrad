#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
(cd "$here"; sha256sum -c MANIFEST.sha256)
base="$repo/docs/research/bottom-up-2026-12-28"
(cd "$base"; sha256sum -c MANIFEST.sha256)
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp "$base/"* "$tmp/"
cp "$here/"*.mjs "$here/expected-retained.sha256" "$tmp/"
cd "$tmp"
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json | tar -x -C source
(cd source; patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256
sha256sum -c package.sha256
for i in 0 1 2 3 4; do node imitation-run.mjs "$i" shadow; done
node verify-observation.mjs
sha256sum -c expected-observation.sha256
node retained-guards.mjs
node retained-audit.mjs
sha256sum -c expected-retained.sha256
