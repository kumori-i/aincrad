#!/usr/bin/env python3
"""Combine archived independent proof summaries, without raw-trace access.
Accept gzip or plain JSON as archived. Do not silently count incomplete
or duplicate sites; list each completed matched arm individually."""
import argparse,collections,gzip,json,pathlib
p=argparse.ArgumentParser();p.add_argument('output');p.add_argument('dirs',nargs='+');args=p.parse_args()
def read(f):
    with (gzip.open(f,'rt') if f.suffix=='.gz' else open(f)) as r:return json.load(r)
rows={}; checks=collections.Counter(); families=collections.defaultdict(set); physical=collections.Counter(); components=collections.defaultdict(collections.Counter); chainproof=collections.defaultdict(dict); social=collections.defaultdict(collections.Counter); differential=collections.defaultdict(collections.Counter); body=collections.defaultdict(dict); stocks={}
for s in args.dirs:
    for f in sorted(pathlib.Path(s).glob('*')):
        if f.is_dir() or not (f.name.endswith('.json') or f.name.endswith('.json.gz')):continue
        tag=f.name.removesuffix('.gz').removesuffix('.json')
        if tag.startswith('audit-site') or tag.startswith('audit-appearance') or tag.startswith('audit-cohort'):
            if tag.startswith('audit-cohort-stock'):continue
            d=read(f);checks['physicalAndLearning']+=d['checks']
            for x in d['out']:
                key=(x['seed'],x['arm']);assert key not in rows,(f,key)
                assert x['plannedSeconds']==1800 and x['seconds']>1799.99 and x['ecologyValidation']['accepted']
                rows[key]=x;families[x['arm']].update(r['family'] for r in x['created']);physical[x['arm']]+=len(x['physicalSamples'])
        elif tag.startswith('component-'):
            d=read(f);checks['component']+=d['checks']
            for x in d['out']:
                key=(x['seed'],x['arm']);assert not components[key]
                for y in x['actors']:
                    components[key].update(y['counts']);components[key]['collisionGroups']+=len(y['collisions']);body[key][y['actor']]={'samples':y['bodySampleCount'],'depleted':y['bodyCounts'].get('energy:depleted',0),'urgent':y['bodyCounts'].get('overall:urgent',0),'full':y['bodyCounts']}
        elif tag.startswith('chains-'):
            d=read(f);checks['reliefChain']+=d['checks']
            for x in d['out']:
                key=(x['seed'],x['arm']);assert not chainproof[key]
                for y in x['actors']:
                    chainproof[key][y['actor']]={'records':len(y['records']),'distinctSustainedCues':sum(v['distinctReliefOutputs']>0 for v in y['summaries']),'foodPurposeAfterEarlierDistinctRelief':sum(v['foodPurposeAfterEarlierDistinctRelief'] for v in y['summaries']),'summaries':y['summaries']}
        elif tag.startswith('social-detail-') or tag.startswith('social-manipulation-'):
            d=read(f);checks['socialDiagnostic']+=d['checks']
            for x in d['out']:
                k=(x['seed'],x['arm']);sample=tag.startswith('social-detail-');social[k]['sampleRecognitions' if sample else 'manipulationRecognitions']+=x['recognized'];social[k]['sampleOpportunities' if sample else 'manipulationOptions']+=len(x['opportunities'] if sample else x['options']);social[k]['sampleNearMisses']+=len(x.get('nearMisses',[]));
        elif tag.startswith('differential-'):
            d=read(f);checks['differentialNeed']+=d['checks']
            for x in d['out']:
                k=(x['seed'],x['arm']);differential[k].update(x['counts']);differential[k]['opportunities']+=len(x['opportunities'])
        elif tag.startswith('stock-'):
            d=read(f);checks['cohortStock']+=d['checks']
            for x in d['out']:
                k=(x['seed'],x['arm']);assert k not in stocks;stocks[k]=x
out=[]
for (seed,arm),x in sorted(rows.items()):
    key=(seed,arm);assert key in chainproof and key in body and key in social and key in differential,(key,'missing research audit')
    if arm.startswith('cohort-'):assert key in stocks
    aa=[]
    for y in x['actors']:
        c=chainproof[key][y['actor']];assert c['records']==y['chains'];assert c['distinctSustainedCues']<=len(y['uniqueRelief']);aa.append({'actor':y['actor'],'held':len(y['held']),'tried':y['uniqueTried'],'unknownSample':y['unknownSample'],'swallowed':y['actualSwallowed'],'chainRecords':y['chains'],'sustainedCues':len(y['uniqueRelief']),'distinctPurposefulReusesWithRelief':c['foodPurposeAfterEarlierDistinctRelief'],'absorbedKcal':y['absorbedKcal'],'absorbedWaterMl':y['absorbedWater'],'availableKcal':y['available'],'health':y['health'],'depletedBodySamples':body[key][y['actor']]['depleted'],'urgentBodySamples':body[key][y['actor']]['urgent'],'bodySamples':body[key][y['actor']]['samples'],'bodyChainSummaries':c['summaries']})
    out.append({'seed':seed,'arm':arm,'actors':aa,'createdFruit':len(x['created']),'fruitFamilies':sorted(set(r['family'] for r in x['created'])),'physicalVariantSamples':len(x['physicalSamples']),'component':components[key],'social':social[key],'differential':differential[key],'stock':stocks.get(key)})
comparisons=[]
for arm in sorted({x['arm'] for x in out if x['arm']!='ordinary'}):
    pair=[]
    for x in out:
        if x['arm']!=arm:continue
        y=next((z for z in out if z['arm']=='ordinary' and z['seed']==x['seed']),None);assert y is not None,(arm,x['seed'],'no matched ordinary')
        for a,b in zip(x['actors'],y['actors']):assert a['actor']==b['actor'];pair.append((a,b))
    keys=('held','tried','sustainedCues','swallowed','chainRecords','distinctPurposefulReusesWithRelief','absorbedKcal','absorbedWaterMl','depletedBodySamples','urgentBodySamples'); comparisons.append({'arm':arm,'lives':len(pair),'sitePairs':len(pair)//2,'ordinary':{k:sum(b[k] for _,b in pair) for k in keys},'variant':{k:sum(a[k] for a,_ in pair) for k in keys},'byIndividualComparison':{k:{'higher':sum(a[k]>b[k] for a,b in pair),'same':sum(a[k]==b[k] for a,b in pair),'lower':sum(a[k]<b[k] for a,b in pair)} for k in keys}})
res={'checks':dict(checks),'authority':False,'analysisOnly':True,'completeMatchedArms':out,'comparisons':comparisons};pathlib.Path(args.output).write_text(json.dumps(res,indent=2)+'\n');print(json.dumps({'checks':checks,'comparisons':comparisons},indent=2))
