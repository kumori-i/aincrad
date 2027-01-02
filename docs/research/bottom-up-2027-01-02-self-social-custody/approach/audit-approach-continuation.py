"""Audit ordinary behavior after a paid arrival until the first paid
contact completion. No claim of learned skill acquisition or efficiency."""
import gzip,json,sys,pathlib,collections
out,*triples=sys.argv[1:];records=[]
assert len(triples)%3==0
for i in range(0,len(triples),3):
 p=json.load(open(triples[i]));actor=p['actor'];target=p['observation']['target']
 for arm,file in [('active',triples[i+1]),('control',triples[i+2])]:
  d=json.load(gzip.open(file));arrival=p[arm]['completion']['t'];later=p['activeLaterContact' if arm=='active' else 'controlLaterContact']['all'];first=later[0]['t'] if later else None;limit=first or round(d['seconds']*60)
  events=[x for x in d['decisions'] if x['actor']==actor and arrival<x['t']<limit]
  snaps=[x for x in d['goalSnapshots'] if x['actor']==actor and x['phase']=='decision' and arrival<x['t']<=limit]
  fs=[f for f in d['selfCustodyFrames'] if f['actor']==actor and arrival<=f['t']<=limit]
  def near(x,f):return ((x['position']['x']-f['position']['x'])**2+(x['position']['y']-f['position']['y'])**2)**.5<=80
  visible=[f for f in fs if any(x['id']==target for x in f['objects'])]
  reachable=[f for f in fs if any(x['id']==target and near(x,f) for x in f['objects'])]
  held=[f for f in fs if f.get('peer') and (any(g['visibility']=='occupied' and g['body']['id']==target for g in f['peer'].get('grips') or []) or (f['peer'].get('handling') or {}).get('item',{}).get('id')==target)]
  r=dict(seed=p['seed'],arm=arm,actor=actor,target=target,arrivalTick=arrival,firstContactTick=first,delayAfterArrival=(first-arrival)/60 if first else None,decisions=len(events),needs=dict(collections.Counter(x['need'] for x in events)),actions=dict(collections.Counter(x['action']['type'] for x in events)),firstDecisions=events[:12],firstBody=snaps[0]['body'] if snaps else None,lastBody=snaps[-1]['body'] if snaps else None,visibleFrames=len(visible),reachableFrames=len(reachable),positivePeerContactFrames=len(held),totalFrames=len(fs))
  records.append(r)
pathlib.Path(out).write_text(json.dumps(records,indent=2)+'\n')
