"""Verify the two calibration streams score exactly the same novel targets."""
import json
import sys
from pathlib import Path
novel = json.loads(Path(sys.argv[1]).read_text())
all_paid = json.loads(Path(sys.argv[2]).read_text())
assert len(novel) == len(all_paid)
proof = []
for narrow, broad in zip(novel, all_paid):
    assert (narrow["seed"], narrow["rawSha256"]) == (broad["seed"], broad["rawSha256"])
    selected = [{k: v for k, v in x.items() if k != "novel"}
                for x in broad["ledger"] if x["novel"]]
    assert selected == narrow["ledger"]
    proof.append({"seed": narrow["seed"], "rawSha256": narrow["rawSha256"],
                  "novelLedgerRows": len(selected),
                  "allPaidPairedRows": len(broad["ledger"]),
                  "exactNovelLedgerParity": True})
Path(sys.argv[3]).write_text(json.dumps(proof, indent=2) + "\n")
