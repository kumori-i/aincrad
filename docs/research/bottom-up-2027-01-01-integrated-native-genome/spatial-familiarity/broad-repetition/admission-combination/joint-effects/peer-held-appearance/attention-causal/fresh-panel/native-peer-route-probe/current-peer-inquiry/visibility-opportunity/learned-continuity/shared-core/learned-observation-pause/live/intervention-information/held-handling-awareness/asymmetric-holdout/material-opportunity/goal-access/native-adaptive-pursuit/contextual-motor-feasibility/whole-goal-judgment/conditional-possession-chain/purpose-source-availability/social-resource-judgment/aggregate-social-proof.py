"""Pooled metrics exclude duplicate control/live runs. Compare on identical
audited candidate sets, and retain unsupported forecasts and null sites."""
import gzip,json,sys,pathlib
d=pathlib.Path(sys.argv[1]);paths=sorted(d.glob('*.json.gz'));a={}
for path in paths:
 try: life=json.load(gzip.open(path,'rt'))['lives'][0]
 except (KeyError,IndexError):continue
 if 'report' in life:a[path.name[:-8]]=life
groups={'priorCalibration':['74263-base','74264-base'],'priorIndependent':['74265-base','74266-base'],'freshOutline':['74267-outline','74268-outline']}
experts=['neutral','marginal','pose','appearance','history','extent']
def qs(lives):
 return [q for l in lives for r in l['report'] for q in r['queries'] if q['audit']['matched']]
def metrics(q,k):
 n=len(q);b=sum((x['prediction'][k]['probability']-int(x['audit']['depleted']))**2 for x in q);h=[x for x in q if x['prediction'][k]['probability']>=.8];lo=[x for x in q if x['prediction'][k]['probability']<=.2]
 return {'n':n,'positive':sum(x['audit']['depleted'] for x in q),'brierSum':b,'brierMean':b/n if n else None,'high':len(h),'highCorrect':sum(x['audit']['depleted'] for x in h),'low':len(lo),'lowCorrect':sum(not x['audit']['depleted'] for x in lo)}
def combine(lives):
 q=qs(lives)
 subsets={'all':q,'poseSupported':[x for x in q if x['prediction']['localSupport']['pose']['supported']],'extentSupported':[x for x in q if x['prediction']['localSupport']['extent']['supported']],'appearanceSupported':[x for x in q if x['prediction']['localSupport']['appearance']['supported']],'historySupported':[x for x in q if x['prediction']['localSupport']['history']['supported']]}
 return {'sites':[l['seed'] for l in lives],'training':sum(len(r['training']) for l in lives for r in l['report']),'positiveOwn':sum(t['record']['depleted'] for l in lives for r in l['report'] for t in r['training']),'totalObserverQueries':sum(len(r['queries']) for l in lives for r in l['report']),'auditedQueries':len(q),'positive':sum(x['audit']['depleted'] for x in q),'metrics':{k:{e:metrics(v,e) for e in experts} for k,v in subsets.items()},'possibleDepletion':sum(x['belief']=='possible-depletion' for x in q),'possibleDepletionCorrect':sum(x['belief']=='possible-depletion' and x['audit']['depleted'] for x in q),'retainedBelief':sum(x['belief']=='possible-retained-material' for x in q),'retainedBeliefCorrect':sum(x['belief']=='possible-retained-material' and not x['audit']['depleted'] for x in q),'laterPositiveSightOnDepletion':sum(x['laterSight'] is not None and x['audit']['depleted'] for x in q),'laterPositiveSightOnOther':sum(x['laterSight'] is not None and not x['audit']['depleted'] for x in q),'directSightReopenings':sum(len(r['sights']) for l in lives for r in l['report']),'highFalseLaterReappeared':sum(x['belief']=='possible-depletion' and not x['audit']['depleted'] and x['laterSight'] is not None for x in q),'actualLaterDirectChoices':sum(len(x['laterOwnDecisions']) for x in q),'actualLaterLearnedSourceChoices':sum(len(x['laterSourcePursuits']) for x in q)}
result={'groups':{k:combine([a[v] for v in names if v in a]) for k,names in groups.items()},'uniqueCombined':combine([a[v] for names in groups.values() for v in names if v in a]),'sites':{k:combine([l]) for k,l in a.items()},'liveParity':{k:[{'actor':r['actor'],**{n:{'live':rs['live'],'replay':rs['replay'],'differences':len(rs['differences'])} for n,rs in r['liveParity'].items()}} for r in l['report'] if r.get('liveParity')] for k,l in a.items() if k.endswith('-live')}}
pathlib.Path(sys.argv[2]).write_text(json.dumps(result,indent=2)+'\n')
for k,v in result['groups'].items():
 print(k,v['sites'],v['training'],v['totalObserverQueries'],v['auditedQueries'],v['positive'],'sights',v['directSightReopenings'],'later choices',v['actualLaterDirectChoices'],v['actualLaterLearnedSourceChoices'])
 for subset in ('all','poseSupported','extentSupported'):
  print(' ',subset,[(m,round(x['brierMean'],4) if x['brierMean'] is not None else None,x['n'],x['highCorrect'],x['high']) for m,x in v['metrics'][subset].items()])
print('live parity',result['liveParity'])
