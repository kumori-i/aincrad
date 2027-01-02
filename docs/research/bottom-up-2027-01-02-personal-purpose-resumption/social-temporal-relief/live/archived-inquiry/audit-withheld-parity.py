"""Compare new native calibration against every stored full-stream hash from
the preceding independently matched calibration. Only four new research logs
and a validated unique run-local final world UUID may differ."""
import sys,json,pathlib,importlib.util
raw,previous,module,out=sys.argv[1:]
spec=importlib.util.spec_from_file_location('native_hash',module);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
x,*_=m.hashes(raw)
p=json.loads(pathlib.Path(previous).read_text());y=p['newHashes']
new={'hypothesisArchiveRecords','archivedReliefOffers','archivedReliefDecisions','archivedReliefArm'}
assert set(x)-new==set(y), (set(x)-new-set(y),set(y)-set(x))
diff=[k for k in y if x[k]!=y[k]]
assert set(diff)<={'final'},diff
u,uid=m.normalize_final(raw);assert u==p['normalizedFinalWorldIdentityOnly'],u
r={'matchingPriorFields':len(y)-1,'newResearchFields':sorted(new),'rawDifferentFields':diff,'normalizedFinalWorldIdentityOnly':u,'validNewWorldId':uid,'newHashes':x,'previousNativeHashes':y}
pathlib.Path(out).write_text(json.dumps(r,indent=2)+'\n');print({k:v for k,v in r.items() if 'Hashes' not in k})
