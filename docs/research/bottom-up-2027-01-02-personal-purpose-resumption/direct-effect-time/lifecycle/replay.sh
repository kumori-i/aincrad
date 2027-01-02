#!/usr/bin/env bash
set -euo pipefail
L="$(cd "$(dirname "$0")"&&pwd)";W="$(realpath "${1:?native work dir}")";O="$(realpath -m "${2:?output}")";mkdir -p "$O"
(cd "$L";sha256sum -c freeze.sha256)
node "$L/audit-timing-representation-parity.mjs" "$O/portable-representations.json" "$W/care-trace.json.gz" >"$O/portable-representations.txt"
python - "$W/direct-effect-time-all-paid.json" "$O/portable-representations.json" "$O/representation-parity.json" <<'PY'
import sys,json,pathlib
x,y=map(lambda p:json.loads(pathlib.Path(p).read_text()),sys.argv[1:3])
assert x==y
proof=[{'seed':z['seed'],'rawSha256':z['rawSha256'],'exactAllPaidLedgerAndScoreFields':True,'checks':z['checks'],'pairedRows':len(z['ledger'])} for z in x]
pathlib.Path(sys.argv[3]).write_text(json.dumps(proof,indent=2)+'\n');print(proof)
PY
node "$L/audit-window-binding.mjs" "$O/window-binding.json" "$W/care-trace.json.gz" "$W/direct-effect-time-all-paid.json" "$W/direct-timing-expert-all-paid.json" >"$O/window-binding.txt"
