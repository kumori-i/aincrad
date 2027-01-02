// A short-lived individual context-specific memory of a failed prerequisite.
// Host adapters supply attested own paid receipts and currently admissible
// plan descriptors. No knowledge of specific physical actions, world labels,
// task reward, target's utility or privileged state is supplied.
export const RECONSIDERATION_RULES=Object.freeze({maxAgeSeconds:60,maxOptions:15,maxPrerequisites:128});
const R=RECONSIDERATION_RULES,finite=Number.isFinite,str=x=>typeof x==='string'&&x.length>0&&x.length<=256,scopeKeys=['actor','session','epoch','scene'];
const scopeValid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0;
const scoped=(a,b)=>b&&scopeKeys.every(k=>a[k]===b[k]);
const out=(reason,extra={})=>({reason,index:0,authority:false,uncertain:true,...extra});
export function createPrivatePlanReconsideration(scope,attest){
 if(!scopeValid(scope)||typeof attest!=='function')throw TypeError('private plan reconsideration scope');
 const s=structuredClone(scope);let record=null,closed=false,seen=new Set();
 function receive(input){
  if(closed)return out('closed');let e;try{e=attest(s,input)}catch{return out('unattested');}
  if(!scoped(s,e)||!str(e.goal)||!str(e.prerequisite)||!str(e.event)||!finite(e.at)||e.at<0||!finite(e.paid)||e.paid<=0||e.interrupted!==true||e.discrepancy!==true)return out('invalid-paid-discrepancy');
  if(seen.has(e.event))return out('duplicate-receipt');
  if(record&&e.at<record.at)return out('out-of-order-receipt');
  seen.add(e.event);if(seen.size>128)seen.delete(seen.values().next().value);record=structuredClone(e);return out('retained-current-prerequisite-discrepancy');
 }
 function assess(q){
  if(closed)return out('closed');
  if(!scoped(s,q)||!str(q.goal)||!finite(q.at)||typeof q.bodySafe!=='boolean'||typeof q.recentProgress!=='boolean'||!finite(q.horizon)||q.horizon<=0||!Array.isArray(q.options)||q.options.length<1||q.options.length>R.maxOptions)return out('invalid-scope-or-menu');
  if(!record)return out('no-attested-prior-discrepancy');
  if(q.at<=record.at)return out('no-strictly-earlier-discrepancy');
  if(q.at-record.at>R.maxAgeSeconds)return out('discrepancy-expired');
  if(q.goal!==record.goal)return out('different-current-goal');
  if(!q.bodySafe)return out('native-needs-have-priority');
  if(q.recentProgress)return out('preserve-recent-personal-progress');
  const valid=x=>x&&str(x.goal)&&x.goal===q.goal&&Array.isArray(x.prerequisites)&&x.prerequisites.length>0&&x.prerequisites.length<=R.maxPrerequisites&&x.prerequisites.every(str);
  const base=q.options[0];if(!valid(base))return out('invalid-native-plan');
  if(!base.prerequisites.includes(record.prerequisite))return out('native-plan-already-different');
  const candidates=[];
  for(let i=1;i<q.options.length;i++){const v=q.options[i];if(!valid(v)||v.prerequisites.includes(record.prerequisite)||v.supported!==true||!finite(v.paidSeconds)||v.paidSeconds<=0||v.paidSeconds>q.horizon)continue;
   candidates.push({index:i,paidSeconds:v.paidSeconds});
  }
  if(!candidates.length)return out('no-supported-alternative-prerequisite',{failedPrerequisite:record.prerequisite,event:record.event});
  candidates.sort((a,b)=>a.paidSeconds-b.paidSeconds||a.index-b.index);
  return out('eligible-retained-goal-reconsideration',{index:candidates[0].index,event:record.event,failedPrerequisite:record.prerequisite,candidates});
 }
 return Object.freeze({receive,assess,inspect(){return record?structuredClone(record):null;},close(){closed=true;record=null;seen.clear();}});
}
