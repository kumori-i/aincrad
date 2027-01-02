// Research-only extension of own sensory expert appraisal to variable-length
// paid physical observations. The host must provide prior individually
// attested own effect calibrations, NEVER actual peer outcomes.
export const RESOURCE_EXPERT_ARBITRATION_RULES=Object.freeze({historyLimit:64,minimumDistinct:4,experts:Object.freeze(['marginal','appearance','history','extent']),baseline:'pose'});
const R=RESOURCE_EXPERT_ARBITRATION_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,int=x=>Number.isSafeInteger(x)&&x>=0,prob=x=>Number.isFinite(x)&&x>=0&&x<=1,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&int(s.epoch),same=(s,x)=>x&&K.every(k=>s[k]===x[k]),prediction=(x,k)=>!!x?.[k]&&prob(x[k].probability)&&x?.localSupport?.[k]?.supported===true,no=(reason,more={})=>({reason,authority:false,uncertain:true,...more}),sq=(p,y)=>(p-Number(y))**2;
export function selectOwnResourceExpert(scope,query,calibrations){
 if(!valid(scope)||!same(scope,query)||!str(query.target)||!int(query.start)||!query.prediction?.pose||!prob(query.prediction.pose.probability)||!Array.isArray(calibrations))return no('invalid-own-reliability-query');
 const seen=new Set(),earlier=[];
 for(const r of calibrations){
  if(!same(scope,r)||r.kind!=='own-paid-resource-calibration'||!str(r.target)||r.target===query.target||!int(r.event)||seen.has(r.event)||!int(r.start)||!int(r.end)||!(r.start<r.end&&r.end<query.start)||!Number.isFinite(r.paid)||r.paid<=0||typeof r.depleted!=='boolean'||!r.prediction)continue;
  seen.add(r.event);earlier.push(r);
 }
 const hist=earlier.slice(-R.historyLimit),candidates=[];
 for(const name of R.experts){
  const current=prediction(query.prediction,name),pairs=hist.filter(r=>prediction(r.prediction,R.baseline)&&prediction(r.prediction,name)),byTarget=new Map();
  for(const r of pairs){const x=byTarget.get(r.target)??{n:0,advantage:0,truth:new Set(),eventIds:[]};x.n++;x.advantage+=sq(r.prediction.pose.probability,r.depleted)-sq(r.prediction[name].probability,r.depleted);x.truth.add(r.depleted);x.eventIds.push(r.event);byTarget.set(r.target,x);}
  const ds=[...byTarget.values()],distinct=ds.length,truth=new Set(ds.flatMap(x=>[...x.truth])),meanAdvantage=distinct?ds.reduce((s,x)=>s+x.advantage/x.n,0)/distinct:null;
  const supported=!!current&&distinct>=R.minimumDistinct&&truth.size===2&&meanAdvantage>0;
  candidates.push({name,distinct,examples:pairs.length,meanAdvantage,sawBothOutcomes:truth.size===2,supported,events:ds.flatMap(x=>x.eventIds)});
 }
 const winner=candidates.filter(x=>x.supported).sort((a,b)=>b.meanAdvantage-a.meanAdvantage||R.experts.indexOf(a.name)-R.experts.indexOf(b.name))[0],selected=winner?.name??R.baseline;
 return no(winner?'earlier-own-paired-reliability-selected':'preserve-pose-no-supported-expert',{selected,probability:query.prediction[selected].probability,supported:prediction(query.prediction,selected)===true,calibrationCount:hist.length,candidates});
}
