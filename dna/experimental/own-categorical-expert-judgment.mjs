// Private predictive-representation appraisal from earlier own
// authenticated outcomes. Compare correct predictions and errors;
// abstention is neither. No task reward or privileged peer truth.
export const CATEGORICAL_EXPERT_RULES=Object.freeze({historyLimit:64,minCalibration:4,maxExperts:8});
const R=CATEGORICAL_EXPERT_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch),match=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),no=reason=>({reason,authority:false});
export function createOwnCategoricalExpertJudgment(scope,names,attest){
 if(!valid(scope)||!Array.isArray(names)||names.length<2||names.length>R.maxExperts||!names.every(str)||new Set(names).size!==names.length||typeof attest!=='function')throw TypeError('invalid private categorical experts');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),order=[...names],records=[];let last=-1,event=0,closed=false;
 function receive(r){
  if(closed||!match(s,r)||r.authority!==false||r.provenance!=='own-completed-categorical-calibration'||!str(r.truth)||!stamp(r.event)||r.event<=event||!stamp(r.startTick)||!stamp(r.recognizedTick)||r.startTick<=last||!(r.startTick<r.recognizedTick)||!Number.isFinite(r.paid)||r.paid<=0||!Array.isArray(r.forecasts)||r.forecasts.length!==order.length||!r.forecasts.every((x,i)=>x?.name===order[i]&&(x.label===null||str(x.label))))return no('invalid-own-calibration');
  const verified=attest(s,r);if(!verified||!same(verified,r))return no('unattested-own-calibration');
  last=r.recognizedTick;event=r.event;records.push(structuredClone(r));if(records.length>R.historyLimit)records.shift();return no('retained-own-categorical-calibration');
 }
 function choose(q){
  if(closed||!match(s,q)||q.authority!==false||!stamp(q.t)||q.t<last)return no('invalid-scope-query-or-clock');
  const prior=records.filter(r=>r.recognizedTick<q.t),stats=Object.fromEntries(order.map(name=>[name,{correct:0,wrong:0,abstain:0}]));
  for(const r of prior)for(const x of r.forecasts)stats[x.name][x.label===null?'abstain':x.label===r.truth?'correct':'wrong']++;
  const base=stats[order[0]],eligible=order.slice(1).filter(name=>prior.length>=R.minCalibration&&stats[name].correct>base.correct&&stats[name].wrong<=base.wrong).sort((a,b)=>stats[b].correct-stats[a].correct||stats[a].wrong-stats[b].wrong||order.indexOf(a)-order.indexOf(b));
  return {reason:eligible.length?'previous-own-categorical-reliability-selected':'preserve-base-no-supported-expert',selected:eligible[0]??order[0],count:prior.length,stats,authority:false};
 }
 return Object.freeze({receive,choose,inspect:()=>structuredClone(records),close(){closed=true;records.length=0;}});
}
