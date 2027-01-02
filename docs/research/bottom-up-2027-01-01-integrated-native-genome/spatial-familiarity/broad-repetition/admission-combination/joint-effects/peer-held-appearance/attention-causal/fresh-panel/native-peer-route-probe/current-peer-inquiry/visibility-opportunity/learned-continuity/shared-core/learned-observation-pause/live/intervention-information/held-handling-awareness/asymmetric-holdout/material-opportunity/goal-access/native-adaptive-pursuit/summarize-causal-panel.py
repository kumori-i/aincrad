#!/usr/bin/env python3
"""Compare exact matched native intervention proofs, no new scoring."""
import argparse,json,gzip,pathlib
arg=argparse.ArgumentParser();arg.add_argument('output');arg.add_argument('proofs',nargs='+');args=arg.parse_args();
def read(p):
    with (gzip.open(p,'rt') if str(p).endswith('.gz') else open(p)) as f:return json.load(f)
def at(r,key):
    x=r.get(key)
    if x is None:return None
    if key=='firstBodyRelief':return x['feedback']['at']
    if key.startswith('firstFull'):return x['r']['recognizedAt']
    return x.get('end',x.get('at'))
rows=[];checks=0
for p in args.proofs:
    d=read(p);checks+=d['checks'];rs={x['arm']:x for x in d['results']};assert set(rs)=={'active','rank-withheld','memory-withheld'};active=rs['active'];rank=rs['rank-withheld'];mem=rs['memory-withheld'];assert rank['actors']==mem['actors'],('control final divergence',d['site']);assert active['actor']==rank['actor']==mem['actor'];a=next(x for x in active['actors'] if x['actor']==d['actor']);b=next(x for x in rank['actors'] if x['actor']==d['actor']);metrics=['energy','absorbed','water','metabolized','health','depleted','urgent','swallowed'];times=['firstOriginalSourceContact','firstOriginalAcquisition','firstAcquisition','firstBodyRelief','firstFullLearnedRelief','firstFullOriginalGoalRelief'];time_rows={}
    for k in times:
        ta,tb,tc=at(active,k),at(rank,k),at(mem,k);assert tb==tc,(d['site'],k,tb,tc);time_rows[k]={'active':ta,'controls':tb,'earlierSeconds':tb-ta if ta is not None and tb is not None else None,'availability':'both' if ta is not None and tb is not None else 'active-only' if ta is not None else 'control-only' if tb is not None else 'neither'}
    row={'site':d['site'],'actor':d['actor'],'gate':d['gate']['at'],'base':d['gate']['base']['action'],'chosen':d['gate']['chosen']['action'],'selectedNativeOutcome':{k:{'status':v['receipt']['status'],'code':v['receipt'].get('completion',{}).get('result',{}).get('code'),'fundedSeconds':(v['receipt'].get('payment') or {}).get('paidSeconds'),'closureToPriorAnchor':v['relativeClosure']} for k,v in rs.items()},'horizons':{k:v['seconds'] for k,v in rs.items()},'timeComparison':time_rows,'goalActor':{'active':a,'control':b,'difference':{k:a[k]-b[k] for k in metrics}},'peer':{'active':next(x for x in active['actors'] if x['actor']!=d['actor']),'control':next(x for x in rank['actors'] if x['actor']!=d['actor'])},'knownAccessAfterGate':{k:{'certifiedFundedSeconds':v['postChoicePaidKnownAccess'],'allFunding':v['postChoiceAllNativeFundedMovement'],'paidUncompleted':v['postChoiceFailedKnownAccess'],'attempts':v['postChoiceAllKnownAccessAttempts']} for k,v in rs.items()}}
    rows.append(row)
res={'checks':checks,'testedSites':len(rows),'authority':False,'comparisons':rows};pathlib.Path(args.output).write_text(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2))
