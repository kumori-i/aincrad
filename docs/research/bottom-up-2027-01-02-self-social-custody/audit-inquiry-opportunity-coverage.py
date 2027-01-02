"""Diagnose natural opportunity supply without changing the frozen choice
gate: actual positive scene sightings, actual native optional menu,
already-offered identity, reach, and earlier exact-target own attempt.
No peer private label used to identify an opportunity."""
import sys,json,gzip,math,collections
out,*pairs=sys.argv[1:];results=[]
def read(p):return json.load(gzip.open(p))
def near(o,p):return math.hypot(o['position']['x']-p['x'],o['position']['y']-p['y'])<=80
for i in range(0,len(pairs),2):
 d=read(pairs[i]);p=read(pairs[i+1])['lives'][0];rows=[]
 for r in p['reports']:
  actor=r['scope']['actor'];epoch=r['scope']['epoch'];fs=[f for f in d['selfCustodyFrames'] if f['actor']==actor and f['epoch']==epoch];ms=[m for m in d['menus'] if m['view']['actor']==actor and m['view']['epoch']==epoch]
  ds=[x for x in d['decisions'] if x['actor']==actor and x['epoch']==epoch]
  for q in r['queries']:
   if not q['supported'] or q['delta']!=-1 or q['probabilities'][0]<.75 or q['probabilities'][0]<=q['base']['probabilities'][0]:continue
   o=q['observation'];target=o['target'];t=o['end'];expiry=t+3600
   # Latest positive opposite relation supersedes earlier observation.
   newer=[z['observation']['end'] for z in r['queries'] if z['observation']['target']==target and z['observation']['scene']==o['scene'] and z['observation']['end']>t]
   if newer:expiry=min(expiry,min(newer))
   near_frames=[f['t'] for f in fs if t<f['t']<=expiry and f['scene']==o['scene'] and f['awake'] and any(x['id']==target and x.get('motion')=='still' and near(x,f['position']) for x in f['objects'])]
   actual=[m for m in ms if t<m['t']<=expiry and m['view']['scene']==o['scene'] and any(x['id']==target and x.get('motion')=='still' and near(x,m['view']['position']) for x in m['view']['objects']) and target not in m['view']['inventory']]
   offered=[m for m in actual if any(c['action'].get('targetId')==target for c in m['trace']['choices'])]
   novel=[m for m in actual if not any(z['t']<m['t'] and z['action'].get('targetId')==target for z in ds)]
   before=[z for z in ds if z['t']<t and z['action'].get('targetId')==target]
   decision_needs=collections.Counter(z['need'] for z in ds if z['t'] in set(near_frames) or any(abs(z['t']-v)<=15 for v in near_frames))
   rows.append(dict(actor=actor,target=target,begin=o['begin'],end=t,probability=q['probabilities'][0],nearFrames=len(near_frames),optionalNearMenus=len(actual),offeredNearMenus=len(offered),novelNearMenus=len(novel),priorOwnTargetAttempts=len(before),nearDecisionNeeds=dict(decision_needs)))
 summary=dict(seed=d['site']['ecologySeed'],highReleaseObservations=len(rows),reachableAfter=sum(r['nearFrames']>0 for r in rows),actualNearOptional=sum(r['optionalNearMenus']>0 for r in rows),offered=sum(r['offeredNearMenus']>0 for r in rows),novelActualNearOptional=sum(r['novelNearMenus']>0 for r in rows),rows=rows)
 results.append(summary);print(json.dumps({k:v for k,v in summary.items() if k!='rows'}))
with open(out,'w') as f:json.dump({'lives':results},f,indent=2);f.write('\n')
