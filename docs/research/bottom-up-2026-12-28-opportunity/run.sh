#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
base="$repo/docs/research/bottom-up-2026-12-28"
ret="$repo/docs/research/bottom-up-2026-12-28-retention"
fresh="$repo/docs/research/bottom-up-2026-12-28-deferred"
for pkg in "$here" "$base" "$ret" "$fresh"; do (cd "$pkg"; sha256sum -c MANIFEST.sha256); done
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/social" "$tmp/fresh" "$tmp/opportunity"
cp "$base/"* "$tmp/social/"
cp "$ret/"*.mjs "$tmp/social/"
cd "$tmp/social"
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json | tar -x -C source
(cd source; patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256
sha256sum -c package.sha256
cp ./*.mjs "$tmp/fresh/"
cp "$fresh/panel.json" "$tmp/fresh/"
ln -s ../social/source "$tmp/fresh/source"
for i in 0 1 2 3 4; do node imitation-run.mjs "$i" shadow; done
cd "$tmp/fresh"
for i in 0 1 2 3; do node imitation-run.mjs "$i" shadow; done
cp "$here/"*.mjs "$here/expected.sha256" "$tmp/opportunity/"
cd "$tmp/opportunity"
node audit.mjs
node refusal-screen.mjs
node refusal-verb-screen.mjs
node alternating-screen.mjs
sha256sum -c expected.sha256
