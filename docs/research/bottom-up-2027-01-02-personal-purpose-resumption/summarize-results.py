"""Aggregate distinct ordinary life panels without counting paired control
as another independent habitat; include exploratory cross-source strata."""
import json,pathlib,sys,collections
out,*paths=sys.argv[1:]
reports=[]
for path in paths:
 p=pathlib.Path(path);a=json.loads((p/'audit.json').read_text());s=json.loads((p/'single-source.json').read_text())[0];o=json.loads((p/'output-purpose.json').read_text())[0];t=json.loads((p/'delay-learning.json').read_text())[0]
 assert a['rawSha256']==s['rawSha256']==o['rawSha256']==t['rawSha256']
 cross=collections.Counter()
 for x in o['ledger']:
  for z in x['tests']['output-detail']:
   if z['result'] not in ('correct','not-observed-or-adverse'):continue
   cross['predicted']+=1
   other=[y for y in z['supports'] if y['source']!=x['source']]
   if len({y['output'] for y in other})>=2:
    cross['twoOtherOutputs']+=1;cross['twoOtherOutputsCorrect']+=z['result']=='correct'
   if len({y['source'] for y in other})>=2:
    cross['twoOtherSources']+=1;cross['twoOtherSourcesCorrect']+=z['result']=='correct'
 reports.append(dict(seed=a['seed'],arm=pathlib.Path(path).name,rawSha256=a['rawSha256'],checks=a['checks'],bodyFeedbackRecords=a['verifiedBodyChains'],ingestions=a['uniqueIngestions'],multiWave=a['multiFeedbackIngestions'],arrivals=a['arrivals'],formations=len(a['formations']),paidCare=sum(bool(x['paidCare']) for x in a['formations']),queries=len(a['queries']),counts=a['counts'],prospectiveBodyPurpose=a['prospectiveBodyPurpose'],singleSource=s['counts'],outputPurpose=o['counts'],crossSourceStrata=dict(cross),delay=t['counters'],repeatPending=len(t['repeat']),repeatReasons=dict(collections.Counter(x['priorLearnedReason'] for x in t['repeat']))))
independent=[r for r in reports if 'social-control' not in r['arm']]
def combine(rows):
 d=collections.Counter()
 for r in rows:
  d.update({k:v for k,v in r['delay'].items() if k not in ('localMAE','globalMAEPaired') and v is not None})
 assert d['globalPaired']==d['localSupportedPositive']
 d['localMAE']=d['absoluteErrorLocal']/d['localSupportedPositive'] if d['localSupportedPositive'] else None
 d['globalMAEPaired']=d['absoluteErrorGlobalPaired']/d['globalPaired'] if d['globalPaired'] else None
 d['localMAEImprovementFraction']=1-d['localMAE']/d['globalMAEPaired'] if d['globalMAEPaired'] else None
 cross=collections.Counter();output=collections.Counter();source=collections.Counter();persona=collections.Counter()
 for r in rows:
  cross.update(r['crossSourceStrata']);output.update(r['outputPurpose']['output-detail']);source.update(r['outputPurpose']['source-detail']);persona.update({k:r[k] for k in ['checks','bodyFeedbackRecords','ingestions','multiWave','arrivals','formations','paidCare','queries']})
 return dict(seeds=[r['seed'] for r in rows],personal=dict(persona),timing=dict(d),sourcePurpose=dict(source),outputPurpose=dict(output),crossSourceStrata=dict(cross))
z=dict(independent=combine(independent),fresh=combine([r for r in independent if r['seed']!=74275]),perRun=reports)
pathlib.Path(out).write_text(json.dumps(z,indent=2)+'\n');print(json.dumps({k:v for k,v in z.items() if k!='perRun'},indent=2))
