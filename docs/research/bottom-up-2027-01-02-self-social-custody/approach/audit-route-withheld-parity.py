"""Exact whole native holdout match: withholding one optional observation
must leave ordinary behavior identical to its same-horizon shadow.
Only explicit route intervention log fields and validated run-local UUID
are allowed to differ, no other behavior or learned state fields."""
import sys,json,pathlib,importlib.util
a,b,out,module=sys.argv[1:]
spec=importlib.util.spec_from_file_location('native_hash',module);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
x,*_=m.hashes(a);y,*_=m.hashes(b)
assert set(x)==set(y)
allowed={'custodyApproachArm','custodyApproachOffers','custodyApproachDecisions','final'}
diff=[k for k in x if x[k]!=y[k]]
assert set(diff)<=allowed,diff
u,uid=m.normalize_final(a);v,vid=m.normalize_final(b);assert u==v
assert x['custodyApproachArm']!=y['custodyApproachArm']
r={'wholeFields':len(x),'exactOrdinaryFields':len([k for k in x if k not in allowed and x[k]==y[k]]),'allowedDifferentFields':diff,'normalizedFinalWorldIdentityOnly':u,'validRunLocalWorldIds':[uid,vid],'withheldHashes':x,'ordinaryShadowHashes':y}
pathlib.Path(out).write_text(json.dumps(r,indent=2)+'\n');print(json.dumps({k:v for k,v in r.items() if not k.endswith('Hashes')}))
