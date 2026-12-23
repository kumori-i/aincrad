#!/usr/bin/env bash
# Recreate the research-only source in a disposable workspace. Never modifies
# production source, saves or app configuration. Requires Git, patch and Node 22+.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
base=9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4
git -C "$repo" cat-file -e "$base^{commit}"
out="$(mktemp -d "${TMPDIR:-/tmp}/aincrad-research.XXXXXXXX")"
echo "Research outputs: $out"
extract() {
  local lab="$1" dest="$2"
  mkdir -p "$dest/source"
  git -C "$repo" archive "$base" src package.json | tar -x -C "$dest/source"
  patch --batch --forward --fuzz=0 -p1 -d "$dest/source" < "$here/$lab/source.patch"
  cp "$here/$lab/"*.mjs "$here/$lab/"*.cjs "$here/$lab/panel.json" "$dest/"
}
run_outcome() {
  mkdir "$out/outcome"
  for verb in pull strike; do
    local d="$out/outcome/$verb"
    extract outcome "$d"
    if [[ "$verb" == strike ]]; then
      patch --batch --forward --fuzz=0 -p1 -d "$d/source" < "$here/outcome/world.diff"
    fi
    (cd "$d"; sha256sum -c "$here/outcome/$verb.source.sha256"; node verify-contract.mjs; for arm in full mask omit; do node shadow.mjs 1 "$arm"; done)
  done
  cp "$here/outcome/verify-pair.cjs" "$out/outcome/"
  (cd "$out/outcome"; node verify-pair.cjs)
}
run_intention() {
  local d="$out/intention"
  extract intention "$d"
  (cd "$d"; sha256sum -c "$here/intention/source.sha256"; node guards.mjs)
  for i in 0 1; do
    (cd "$d"; for arm in shadow offer retain; do node shadow.mjs "$i" "$arm"; done; mkdir "site-$i"; mv shadow.json offer.json retain.json "site-$i/")
  done
  (cd "$d"; node verify-holdout.cjs)
}
case "${1:-all}" in
  outcome) run_outcome ;;
  intention) run_intention ;;
  all) run_intention; run_outcome ;;
  *) echo 'Usage: bash run.sh [all|outcome|intention]' >&2; exit 2 ;;
esac
