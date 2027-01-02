// Experimental compositional sensory hypothesis, not a new action policy.
// Compose the existing strictly earlier own-record experts by conditioning
// on the same visible outline, then let own paired reliability choose.
import {forecastOwnResourceFromPrivatePrefix} from './private-peer-resource-judgment.mjs';
import {selectOwnResourceExpert,RESOURCE_EXPERT_ARBITRATION_RULES as P} from './own-resource-expert-arbitration.mjs';
export const COMPOUND_RESOURCE_RULES=Object.freeze({experts:Object.freeze(['appearanceExtent','historyExtent']),historyLimit:P.historyLimit,minimumDistinct:P.minimumDistinct});
const K=['actor','session','epoch','scene'],same=(s,x)=>x&&K.every(k=>s[k]===x[k]),int=Number.isSafeInteger,str=x=>typeof x==='string'&&x.length>0,prob=x=>Number.isFinite(x)&&x>=0&&x<=1,ok=(p,k)=>prob(p?.[k]?.probability)&&p?.localSupport?.[k]?.supported===true;
const R=COMPOUND_RESOURCE_RULES;
export function compoundResourceForecast(scope,records,current){
 const z=forecastOwnResourceFromPrivatePrefix(scope,records,current);if(z.reason!=='own-prefix-forecast')return z;
 const subset=Number.isInteger(current.outline)&&current.outline>=1&&current.outline<=12?records.filter(r=>r.outline===current.outline):[];
 const c=forecastOwnResourceFromPrivatePrefix(scope,subset,current),base=z.prediction;
 if(c.reason!=='own-prefix-forecast')return {reason:'invalid-compound-input',authority:false,uncertain:true};
 return {...z,prediction:{...base,appearanceExtent:c.prediction.localSupport.appearance.supported?c.prediction.appearance:base.pose,historyExtent:c.prediction.localSupport.history.supported?c.prediction.history:base.pose,localSupport:{...base.localSupport,appearanceExtent:c.prediction.localSupport.appearance,historyExtent:c.prediction.localSupport.history}}};
}
export function selectCompoundResourceExpert(scope,query,calibrations){
 const base=selectOwnResourceExpert(scope,query,calibrations);
 if(base.reason==='invalid-own-reliability-query')return base;
 const seen=new Set(),earlier=[];
 for(const r of calibrations){
  if(!same(scope,r)||r.kind!=='own-paid-resource-calibration'||!str(r.target)||r.target===query.target||!int(r.event)||seen.has(r.event)||!int(r.start)||!int(r.end)||!(r.start<r.end&&r.end<query.start)||!Number.isFinite(r.paid)||r.paid<=0||typeof r.depleted!=='boolean'||!r.prediction)continue;
  seen.add(r.event);earlier.push(r);
 }
 const hist=earlier.slice(-R.historyLimit),candidates=[...base.candidates];
 for(const name of R.experts){
  const paired=hist.filter(r=>ok(r.prediction,'pose')&&ok(r.prediction,name)),groups=new Map();
  for(const r of paired){const g=groups.get(r.target)??{n:0,advantage:0,truth:new Set(),events:[]};g.n++;g.advantage+=(r.prediction.pose.probability-Number(r.depleted))**2-(r.prediction[name].probability-Number(r.depleted))**2;g.truth.add(r.depleted);g.events.push(r.event);groups.set(r.target,g);}
  const gs=[...groups.values()],distinct=gs.length,truth=new Set(gs.flatMap(x=>[...x.truth])),meanAdvantage=distinct?gs.reduce((s,x)=>s+x.advantage/x.n,0)/distinct:null;
  candidates.push({name,distinct,examples:paired.length,meanAdvantage,sawBothOutcomes:truth.size===2,supported:ok(query.prediction,name)&&distinct>=R.minimumDistinct&&truth.size===2&&meanAdvantage>0,events:gs.flatMap(x=>x.events)});
 }
 const order=[...P.experts,...R.experts],winner=candidates.filter(x=>x.supported).sort((a,b)=>b.meanAdvantage-a.meanAdvantage||order.indexOf(a.name)-order.indexOf(b.name))[0],name=winner?.name??P.baseline;
 return {reason:winner?'earlier-own-paired-reliability-selected':'preserve-pose-no-supported-expert',authority:false,uncertain:true,selected:name,probability:query.prediction[name].probability,supported:ok(query.prediction,name),calibrationCount:hist.length,candidates};
}
