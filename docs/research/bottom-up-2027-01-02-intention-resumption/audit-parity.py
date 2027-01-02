"""Keep every ordinary top-level stream exact; only new research-log fields
and validated random run-local world UUID may differ."""
import sys,json,pathlib,importlib.util
a,b,out,module=sys.argv[1:]
spec=importlib.util.spec_from_file_location('native_hash',module);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
x,*_=m.hashes(a);y,*_=m.hashes(b)
new={'resumeArm','resumeEvents','resumeOffers','resumeDecisions'}
assert set(x)-new==set(y)-new
diff=[k for k in x if k in y and x[k]!=y[k]]
assert set(diff)<=(new|{'final'}),diff
u,uid=m.normalize_final(a);v,vid=m.normalize_final(b);assert u==v
r={'ordinaryFields':len(set(x)-new-{'final'}),'exactOrdinaryFields':len([k for k in x if k not in new|{'final'} and x[k]==y[k]]),'rawDifferentFields':diff,'addedResearchFields':sorted(set(x)-set(y)),'normalizedFinalWorldIdentityOnly':u,'validRunLocalWorldIds':[uid,vid],'newHashes':x,'ordinaryHashes':y}
pathlib.Path(out).write_text(json.dumps(r,indent=2)+'\n');print(json.dumps({k:v for k,v in r.items() if not k.endswith('Hashes')}))
