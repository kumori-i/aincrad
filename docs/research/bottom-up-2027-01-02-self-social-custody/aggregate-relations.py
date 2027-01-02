"""Deduplicate identical native lives; distinguish conditional supported
accuracy from all verified observations, and new appearance/target cases."""
import gzip,json,sys,collections
out,*files=sys.argv[1:]
lives=[json.load(gzip.open(f))['lives'][0] for f in files]
assert len({d['seed'] for d in lives})==len(lives)
def rows(ds):
 result=[]
 for d in ds:
  for r in d['reports']:
   for q in r['queries']:
    if not q['audit']['matched']:continue
    o=q['observation'];events={e for g in q['local']['examples'] for e in g['events']}
    examples=[z['record'] for z in r['training'] if z['record']['scene']==o['scene'] and z['record']['event'] in events and z['record']['end']<o['begin']]
    result.append(dict(q,seed=d['seed'],newCue=bool(examples) and not any(z['cue']==o['cue'] for z in examples),distinctOwnTargets=len({z['target'] for z in examples})))
 return result
def score(qs):
 if not qs:return dict(n=0)
 def brier(q,ps):return sum((p-int(i-1==q['audit']['delta']))**2 for i,p in enumerate(ps))
 base=sum(brier(q,q['base']['probabilities']) for q in qs);post=sum(brier(q,q['probabilities']) for q in qs)
 return dict(n=len(qs),baseBrierSum=base,relationBrierSum=post,relativeReduction=(base-post)/base if base else None,supported=sum(q['supported'] for q in qs),correct=sum(q['supported'] and q['delta']==q['audit']['delta'] for q in qs),supportedBeforeOwn=sum(q['supported'] and not q['observerEarlierOwnContact'] for q in qs),supportedNewCue=sum(q['supported'] and q['newCue'] for q in qs),correctNewCue=sum(q['supported'] and q['newCue'] and q['delta']==q['audit']['delta'] for q in qs))
results={}
for label,ds in [('earlier',[d for d in lives if d['seed']==74270]),('fresh',[d for d in lives if d['seed'] in (74273,74274,74275,74276)]),('all',lives)]:
 xs=rows(ds);sup=[q for q in xs if q['supported']];first={}
 for q in sup:
  o=q['observation'];k=(q['seed'],o['actor'],o['epoch'],o['scene'],o['target'],o['relation'])
  first.setdefault(k,q)
 results[label]=dict(seeds=[d['seed'] for d in ds],verified=score(xs),supported=score(sup),firstDistinct=score(list(first.values())),beforeOwn=score([q for q in sup if not q['observerEarlierOwnContact']]),newCue=score([q for q in sup if q['newCue']]),both=score([q for q in sup if q['newCue'] and not q['observerEarlierOwnContact']]),byRelation={k:score([q for q in sup if q['observation']['relation']==k]) for k in ('scene-body','body-scene')},cases=[dict(seed=q['seed'],actor=q['observation']['actor'],peer=q['observation']['subject'],target=q['observation']['target'],at=q['observation']['begin']/60,kind=q['observation']['relation'],distinct=q['distinctOwnTargets'],probabilities=q['probabilities'],actual=q['audit']['delta'],beforeOwn=not q['observerEarlierOwnContact'],newCue=q['newCue']) for q in sup])
 print(label,json.dumps({k:v for k,v in results[label].items() if k!='cases'}))
with open(out,'w') as f:json.dump(results,f,indent=2);f.write('\n')
