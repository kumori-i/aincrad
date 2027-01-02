"""Distinguish retention from opportunity supply. Ordinary care, native
optional menus, visible target and current contact admission are separate."""
import json,gzip,sys,collections,pathlib,math
out,*files=sys.argv[1:]; report=[]
for file in files:
 d=json.load(gzip.open(file));forms=[x for x in d.get('resumeEvents',[]) if x['z']['reason']=='retain-chosen-opportunity']
 r={'seed':d['site']['ecologySeed'],'forms':[],'approachChoices':len(d['custodyApproachDecisions']),'rawSha256':d['rawSha256']}
 for f in forms:
  a=f['actor'];g=f['z']['intent'];target=g['target'];start=g['formedTick'];deadline=min(round(g['deadline']*60),round(d['seconds']*60))
  ev=[x for x in d['resumeEvents'] if x['actor']==a and x['t']>=start]
  terminal=next((x for x in ev if x['z']['reason'] in ('own-investigation-selected','expired','positive-cue-contradiction','already-held')),None)
  if terminal:deadline=min(deadline,terminal['t'])
  decisions=[x for x in d['decisions'] if x['actor']==a and start<x['t']<=deadline]
  menus=[x for x in d['menus'] if x['view']['actor']==a and start<x['t']<=deadline]
  seen=[m for m in menus if any(z['id']==target for z in m['view']['objects'])]
  near=[m for m in seen if any(z['id']==target and math.hypot(z['position']['x']-m['view']['position']['x'],z['position']['y']-m['view']['position']['y'])<=80 for z in m['view']['objects'])]
  target_options=[dict(t=m['t'],at=m['at'],body=next((b['body'] for b in d['menuBodies'] if b['t']==m['t'] and b['actor']==a),None),base=m['trace']['choices'][0],selected=m['actual'],options=[dict(index=i,**c) for i,c in enumerate(m['trace']['choices']) if c['action'].get('targetId')==target]) for m in menus]
  target_menu=[x for x in target_options if x['options']]
  own_motors={e['motor'] for e in g['ownExamples']}
  offers=[x for x in d['resumeOffers'] if x['actor']==a and start<x['t']<=deadline]
  r['forms'].append(dict(actor=a,target=target,formedAt=g['formedAt'],deadlineTick=deadline,needs=dict(collections.Counter(x['need'] for x in decisions)),actions=dict(collections.Counter(x['action']['type'] for x in decisions)),ordinaryOptionalMenus=len(menus),visibleMenus=len(seen),reachableMenus=len(near),targetMenuCount=len(target_menu),targetOptionMotors=dict(collections.Counter(o['action']['type'] for x in target_menu for o in x['options'])),matchingOwnMotorMenus=sum(any(o['action']['type'] in own_motors for o in x['options']) for x in target_menu),nativeOffers=target_menu,readReasons=dict(collections.Counter(x['result']['reason'] for x in offers)),terminal=terminal,paidCare=[x['e'] for x in ev if x['z']['reason']=='care-completed-intention-retained']))
 report.append(r)
pathlib.Path(out).write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps([{**r,'forms':[{k:v for k,v in x.items() if k not in ('nativeOffers','terminal')} for x in r['forms']]} for r in report]))
