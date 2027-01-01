// Generic private paired forecast-reliability appraisal. Actual own sensory
// outcome is compared with earlier predictions; nothing is a task reward.
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch),match=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),prob=x=>Number.isFinite(x)&&x>=0&&x<=1,no=reason=>({reason,authority:false});
export const SENSORY_EXPERT_RULES=Object.freeze({historyLimit:64,minCalibration:4,maxExperts:8});
const R=SENSORY_EXPERT_RULES,sq=(p,y)=>(p-Number(y))**2;
export function createOwnSensoryExpertJudgment(scope,horizonTicks,names,attest){
 if(!valid(scope)||!stamp(horizonTicks)||horizonTicks===0||!Array.isArray(names)||names.length<2||names.length>R.maxExperts||!names.every(str)||new Set(names).size!==names.length||typeof attest!=='function')throw new TypeError('invalid private expert judgment');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),order=[...names],records=[];let last=-1,closed=false;
 const fields=x=>x&&Array.isArray(x.forecasts)&&x.forecasts.length===order.length&&x.forecasts.every((v,i)=>v?.name===order[i]&&str(v.context)&&prob(v.p)&&stamp(v.count)&&v.count>0);
 function receive(r){
  if(closed||!match(s,r)||r.authority!==false||r.provenance!=='own-completed-sensory-expert-calibration'||!str(r.source)||!stamp(r.startTick)||r.recognizedTick!==r.startTick+horizonTicks||r.recognizedTick<=last||r.startTick<last||!stamp(r.recognizedTick)||r.complete!==true||r.observedAtStart!==true||typeof r.eventOccurred!=='boolean'||!fields(r))return no('invalid-or-overlapping-calibration');
  const verified=attest(s,r);if(!verified||!same(verified,r))return no('unattested-calibration');
  last=r.recognizedTick;records.push(structuredClone(r));if(records.length>R.historyLimit)records.shift();
  return {reason:'retained-own-expert-calibration',authority:false};
 }
 function choose(q){
  if(closed||!match(s,q)||q.authority!==false||!stamp(q.t)||q.t<=last||!str(q.source)||q.observed!==true||!fields(q))return no('invalid-scope-query-or-clock');
  const verified=attest(s,q);if(!verified||!same(verified,q))return no('unattested-current-forecasts');
  const base=q.forecasts[0],candidates=[];
  for(let j=1;j<order.length;j++){
   const expert=q.forecasts[j],prior=records.filter(x=>x.recognizedTick<q.t&&x.forecasts[0].context===base.context&&x.forecasts[j].context===expert.context),n=prior.length,witnessed=prior.filter(x=>x.eventOccurred).length,advantage=prior.reduce((z,r)=>z+sq(r.forecasts[0].p,r.eventOccurred)-sq(r.forecasts[j].p,r.eventOccurred),0),supported=n>=R.minCalibration&&witnessed>0&&witnessed<n&&advantage>0;
   candidates.push({name:expert.name,context:expert.context,p:expert.p,count:expert.count,calibrationCount:n,witnessed,meanAdvantage:n?advantage/n:null,supported});
  }
  const winner=candidates.filter(x=>x.supported).sort((a,b)=>b.meanAdvantage-a.meanAdvantage||order.indexOf(a.name)-order.indexOf(b.name))[0];
  return {reason:winner?'previous-own-paired-reliability-selected':'preserve-base-no-supported-expert',authority:false,selected:winner?.name??base.name,p:winner?.p??base.p,count:winner?.count??base.count,candidates};
 }
 return Object.freeze({receive,choose,inspect:()=>structuredClone(records),close(){closed=true;records.length=0;}});
}
