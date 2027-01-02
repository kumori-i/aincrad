// Given currently available goal-directed plans and privately learned
// predictions, recognize a common physical prerequisite. Distinct endpoint
// labels alone do not constitute distinct trials. An uncertain cheaper
// alternative is a bounded personal experiment, never a claim of success.
// The host provides option cost/goal progress and attests the live menu.
export const SHARED_PREREQUISITE_RULES=Object.freeze({minimumSharedPlans:2,maxUnknownCostRatio:.25,maxSupportedCostRatio:1.5,negativePerceptEvents:2,negativePerceptFraction:.20,maxOptions:25});
const R=SHARED_PREREQUISITE_RULES,finite=Number.isFinite,point=x=>x&&finite(x.x)&&finite(x.y),str=x=>typeof x==='string'&&x.length>0&&x.length<=160,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=x=>JSON.stringify([x.motor,x.start.x,x.start.y,x.target.x,x.target.y]),validCtx=x=>x&&str(x.motor)&&point(x.start)&&point(x.target),validPred=p=>p&&p.authority===false&&p.uncertain===true&&str(p.reason),no=(reason,extra={})=>({reason,index:0,authority:false,uncertain:true,...extra});
export function sharedPrerequisiteInquiry({options,forecasts}={}){
 if(!Array.isArray(options)||options.length<2||options.length>R.maxOptions||!Array.isArray(forecasts)||forecasts.length!==options.length||options.some(x=>!x||!validCtx(x.initial)||!finite(x.cost)||x.cost<=0||!finite(x.progress))||forecasts.some(p=>!validPred(p)))return no('invalid-live-menu');
 const groups=new Map();
 for(let i=0;i<options.length;i++){const k=key(options[i].initial);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);}
 const base=options[0],pred=forecasts[0],group=groups.get(key(base.initial)),shared=group.length>=R.minimumSharedPlans;
 if(!shared)return no('no-shared-prerequisite',{groups:groups.size});
 if(!['local-blocked','context-blocked'].includes(pred.reason))return no('no-own-supported-blockage',{groups:groups.size,sharedPlans:group});
 const witness=pred.reason==='local-blocked'?pred.local:pred.exact;
 if(!witness||!Array.isArray(witness.observations)||!witness.events||witness.success/witness.n>.2+1e-9||!finite(pred.estimate))return no('invalid-blockage-evidence');
 const alternatives=[];
 for(const ids of groups.values()){
  if(ids===group)continue;
  // At most one representative per genuine different initial experiment.
  const available=[];
  for(const i of ids){
   const x=options[i],q=forecasts[i];if(!(x.progress>0)||q.local?.n>0&&q.local.success!==q.local.n)continue;
   const supported=['local-reached','context-reached'].includes(q.reason)&&finite(q.estimate);
   const unknown=q.reason==='insufficient-matching-context'&&q.estimate===null;
   if(!supported&&!unknown)continue;
   if(unknown&&q.percept?.events>=R.negativePerceptEvents&&q.percept.success/q.percept.n<=R.negativePerceptFraction+1e-9)continue;
   if(x.cost>base.cost*(supported?R.maxSupportedCostRatio:R.maxUnknownCostRatio))continue;
   available.push({index:i,kind:supported?'supported-reassessment':'bounded-unfamiliar-inquiry',score:x.progress/x.cost,cost:x.cost,progress:x.progress,priorMotorEvents:q.motor?.events??0,priorPerceptEvents:q.percept?.events??0});
  }
  if(available.length){available.sort((a,b)=>Number(b.kind==='supported-reassessment')-Number(a.kind==='supported-reassessment')||b.score-a.score||a.cost-b.cost||a.index-b.index);alternatives.push(available[0]);}
 }
 if(!alternatives.length)return no('no-distinct-bounded-option',{groups:groups.size,sharedPlans:group,witness:witness.observations});
 alternatives.sort((a,b)=>Number(b.kind==='supported-reassessment')-Number(a.kind==='supported-reassessment')||b.score-a.score||a.cost-b.cost||a.index-b.index);
 return no('eligible-prerequisite-inquiry',{index:alternatives[0].index,groups:groups.size,sharedPlans:group,witness:witness.observations,alternatives});
}
