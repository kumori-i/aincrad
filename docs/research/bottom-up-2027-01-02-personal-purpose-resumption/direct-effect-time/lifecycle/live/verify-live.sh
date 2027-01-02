#!/usr/bin/env bash
set -euo pipefail
N="$(cd "$(dirname "$0")"&&pwd)";R="$(cd "$N/../../../../.."&&pwd)";B="$(realpath "${1:?original prospective work dir}")";W="$(realpath "${2:?live shadow work dir}")";O="$(realpath -m "${3:?proof output}")";mkdir -p "$O"
module="$(find "$R/research" -name audit-outline-parity.py -print -quit)"
test -n "$module"
raw=observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-0.json
python "$N/audit-native-parity.py" "$B/$raw" "$W/$raw" "$module" "$O/native-parity.json" >"$O/native-parity.txt"
node "$N/audit-native-timing-reliability.mjs" "$O/live-timing-audit.json" "$W/live-trace.json.gz" "$B/direct-effect-time-all-paid.json" "$B/direct-timing-expert-all-paid.json" >"$O/live-timing-audit.txt"
