#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
base="$repo/docs/research/bottom-up-2026-12-28"
ret="$repo/docs/research/bottom-up-2026-12-28-retention"
(cd "$here"; sha256sum -c MANIFEST.sha256)
(cd "$base"; sha256sum -c MANIFEST.sha256)
(cd "$ret"; sha256sum -c MANIFEST.sha256)
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp "$base/"* "$tmp/"
cp "$ret/"*.mjs "$tmp/"
cp "$here/"*.mjs "$here/"*.json "$here/"*.sha256 "$here/GEOMETRY-PROTOCOL.md" "$tmp/"
cd "$tmp"
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json | tar -x -C source
(cd source; patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256
sha256sum -c package.sha256
sha256sum -c frozen.sha256
node select-social-panel.mjs
sha256sum -c frozen.sha256
for i in 0 1 2 3; do node imitation-run.mjs "$i" shadow; done
node fresh-observations.mjs
node retained-audit.mjs
node unknown-audit.mjs
node deferred-audit.mjs
node deferred-screen.mjs
node deferred-guards.mjs
sha256sum -c expected.sha256
