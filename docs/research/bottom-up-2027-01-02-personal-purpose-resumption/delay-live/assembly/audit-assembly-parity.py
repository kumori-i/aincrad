"""Exact direct-vs-inherited live native timing parity, except validated
run-local final world UUID. Compare every stream; no research field excluded."""
import sys,json,pathlib,importlib.util
a,b,module,out=sys.argv[1:]
spec=importlib.util.spec_from_file_location('native_hash',module);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
x,*_=m.hashes(a);y,*_=m.hashes(b);assert set(x)==set(y)
diff=[k for k in x if x[k]!=y[k]];assert set(diff)<={'final'},diff
u,uid=m.normalize_final(a);v,vid=m.normalize_final(b);assert u==v
result={'exactNativeAndTimingFields':len(x)-1,'rawDifferentFields':diff,'normalizedFinalWorldIdentityOnly':u,'validRunLocalWorldIds':[uid,vid],'directHashes':x,'inheritedHashes':y}
pathlib.Path(out).write_text(json.dumps(result,indent=2)+'\n');print({k:v for k,v in result.items() if 'Hashes' not in k})
