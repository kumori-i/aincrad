"""Exact same-horizon native shadow parity. Only named added research logs."""
import sys,json,pathlib,importlib.util
a,b,module,out=sys.argv[1:]
spec=importlib.util.spec_from_file_location('native_hash',module);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
x,*_=m.hashes(a);y,*_=m.hashes(b);new={'timingReliabilityEvents','timingReliabilityFinal'}
assert set(y)-set(x)==new and not(set(x)-set(y)), (set(x)-set(y),set(y)-set(x))
diff=[k for k in x if x[k]!=y[k]];assert set(diff)<={'final'},diff
u,uid=m.normalize_final(a);v,vid=m.normalize_final(b);assert u==v
report={'exactPriorFields':len(set(x)-{'final'}),'newResearchFields':sorted(new),'rawDifferentFields':diff,'normalizedFinalWorldIdentityOnly':u,'validRunLocalWorldIds':[uid,vid],'shadowHashes':x,'liveHashes':y}
pathlib.Path(out).write_text(json.dumps(report,indent=2)+'\n')
print({k:v for k,v in report.items() if 'Hashes' not in k})
