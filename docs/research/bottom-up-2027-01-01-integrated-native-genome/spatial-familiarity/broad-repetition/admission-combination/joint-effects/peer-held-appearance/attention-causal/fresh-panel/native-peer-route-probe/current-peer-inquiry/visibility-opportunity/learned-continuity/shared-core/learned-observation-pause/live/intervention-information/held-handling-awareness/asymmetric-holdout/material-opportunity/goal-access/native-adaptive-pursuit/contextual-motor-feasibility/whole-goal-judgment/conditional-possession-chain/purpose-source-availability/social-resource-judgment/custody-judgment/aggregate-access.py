"""Descriptive prequential scoring; matched duplicate lives excluded.
One first supported query per actor/motor/target/context is also reported;
repeated contacts must not inflate independent object support.
"""
import sys,json,gzip,collections
out,*paths=sys.argv[1:];lives=[json.load(gzip.open(p))['lives'][0] for p in paths]
assert len({d['seed'] for d in lives})==len(lives)
def summary(xs):
 n=len(xs);d={'n':n,'refused':sum(x['refused'] for x in xs),'codes':dict(collections.Counter(x['audit']['code'] for x in xs))}
 if not n:return d
 base=sum((x['prediction']['base']['probability']-int(x['refused']))**2 for x in xs)/n
 selected=sum((x['prediction']['probability']-int(x['refused']))**2 for x in xs)/n
 high=[x for x in xs if x['prediction']['supported'] and x['prediction']['probability']>=.8]
 d.update(brierBase=base,brierContext=selected,relativeErrorReduction=(base-selected)/base if base else None,high=len(high),highRefused=sum(x['refused'] for x in high),highCodes=dict(collections.Counter(x['audit']['code'] for x in high)))
 return d
result={}
for label,subset in [('all',lives),('fresh',[d for d in lives if d['seed'] in [74269,74270]]),('earlier',[d for d in lives if d['seed'] not in [74269,74270]])]:
 rows=[dict(x,seed=d['seed']) for d in subset for p in d['actors'] for x in p['results']]
 k=lambda x:(x['seed'],x['actor'],x['session'],x['epoch'],x['scene'],x['motor'],x['target'],x['context']['kind'])
 first={}
 for x in rows:
  if x['prediction']['supported']:first.setdefault(k(x),x)
 keys=['scene-visible','peer-contact','recent-peer-contact','unresolved']
 result[label]={'seeds':[d['seed'] for d in subset],'all':summary(rows),'supported':summary([x for x in rows if x['prediction']['supported']]),'firstSupportedDistinct':summary(list(first.values())),'byContext':{c:{'all':summary([x for x in rows if x['context']['kind']==c]),'supported':summary([x for x in rows if x['context']['kind']==c and x['prediction']['supported']]),'firstSupportedDistinct':summary([x for x in first.values() if x['context']['kind']==c])} for c in keys},'perActor':[{'seed':d['seed'],'actor':p['scope']['actor'],'all':summary(p['results']),'supported':summary([x for x in p['results'] if x['prediction']['supported']])} for d in subset for p in d['actors']]}
for d in lives:
 print(d['seed'],d['total']['receipts'],d['total']['contexts'],d['total']['supported'])
for k,v in result.items():
 print(k,json.dumps({j:v[j] for j in ['seeds','all','supported','firstSupportedDistinct','byContext']}))
with open(out,'w') as f:json.dump(result,f,indent=2);f.write('\n')
