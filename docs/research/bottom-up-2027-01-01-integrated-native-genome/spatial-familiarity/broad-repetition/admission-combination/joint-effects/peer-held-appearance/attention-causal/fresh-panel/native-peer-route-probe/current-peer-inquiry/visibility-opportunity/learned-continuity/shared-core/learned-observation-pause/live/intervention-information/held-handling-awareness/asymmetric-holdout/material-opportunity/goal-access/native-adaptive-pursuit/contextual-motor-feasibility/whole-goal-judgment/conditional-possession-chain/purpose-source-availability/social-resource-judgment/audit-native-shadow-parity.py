"""Compare complete native raw fields including all physical decisions and
memories. The only new field may be peerResourceLive; random run-local
world UUID is validated then normalized, no behavioral fields removed.
"""
import sys,json,importlib.util,pathlib
p=pathlib.Path(__file__).with_name('audit-outline-parity.py')
spec=importlib.util.spec_from_file_location('outline_audit',p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
a,_,_,_,_=m.hashes(sys.argv[1]);b,_,_,_,_=m.hashes(sys.argv[2])
extra=set(sys.argv[4:]) or {'peerResourceLive'};assert set(a)-set(b)==extra and not set(b)-set(a),(set(a)-set(b),extra)
differences=[k for k in b if a[k]!=b[k]]
assert set(differences)<= {'final'},differences
af,aw=m.normalize_final(sys.argv[1]);bf,bw=m.normalize_final(sys.argv[2]);assert af==bf
out={'exactOrdinaryTopLevelFields':len(b)-len(differences),'rawDifferentOrdinaryFields':differences,'normalizedFinalWorldIdentityOnly':af,'validRunLocalWorldIds':[aw,bw],'onlyAdditionalFields':sorted(extra),'addedFieldHashes':{k:a[k] for k in extra},'ordinaryFieldHashes':b,'liveFieldHashes':a}
pathlib.Path(sys.argv[3]).write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({k:v for k,v in out.items() if not k.endswith('Hashes')}))
