// A visual cue need not announce its physical meaning. Learn a tentative
// categorical relation between a previously observed target presentation,
// current felt state, and later firsthand sensed state upon reaching it.
// Actual contact is host-attested; no remote state/terrain oracle.
export const SENSORY_ARRIVAL_RULES=Object.freeze({records:256,minEvents:4,minTargets:2,threshold:.80,maxTransitions:128});
const R=SENSORY_ARRIVAL_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=256,finite=Number.isFinite,okScope=s=>s&&str(s.actor)&&str(s.session)&&str(s.scene)&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,r)=>r&&K.every(k=>s[k]===r[k]),res=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
function result(rows){const counts=new Map(),targets=new Set(rows.map(x=>x.target)).size,events=new Set(rows.map(x=>x.event)).size;for(const x of rows)counts.set(x.felt,(counts.get(x.felt)??0)+1);const ranked=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])),supported=events>=R.minEvents&&targets>=R.minTargets,top=ranked[0],label=supported&&top&&top[1]/rows.length>=R.threshold?top[0]:null;return {n:rows.length,events,targets,counts:Object.fromEntries(ranked),supported,label,observations:rows.map(x=>({event:x.event,index:x.index}))};}
export function createOwnSensoryArrivalExpectation(scope,attestBatch,attestQuery){
 if(!okScope(scope)||typeof attestBatch!=='function'||typeof attestQuery!=='function')throw TypeError('private sensory arrival scope and ports required');const s=structuredClone(scope),records=[];let last=0,end=-Infinity,closed=false;
 function receive(e){if(closed)return res('closed');let a;try{a=attestBatch(s,e);}catch{return res('unattested');}
  if(!match(s,a)||!Number.isSafeInteger(a.event)||a.event<=last||!finite(a.startedAt)||!finite(a.endedAt)||a.startedAt<end-1e-7||a.endedAt<=a.startedAt||!Array.isArray(a.transitions)||a.transitions.length>R.maxTransitions||new Set(a.transitions.map(x=>x.index)).size!==a.transitions.length||a.transitions.some(x=>!Number.isSafeInteger(x.index)||x.index<0||!str(x.target)||!str(x.cue)||!str(x.from)||!str(x.felt)||!finite(x.startAt)||!finite(x.arrivedAt)||!finite(x.feltAt)||x.startAt<a.startedAt||x.arrivedAt<=x.startAt||x.feltAt<x.arrivedAt||x.feltAt>a.endedAt||!finite(x.paid)||x.paid<=0)||a.transitions.reduce((z,x)=>z+x.paid,0)>a.endedAt-a.startedAt+1e-7)return res('invalid-attempt');
  for(const x of a.transitions){records.push({...structuredClone(x),event:a.event,endedAt:a.endedAt});if(records.length>R.records)records.shift();}last=a.event;end=a.endedAt;return res('retained-contact-sensations',{count:a.transitions.length});
 }
 function query(e){if(closed)return res('closed');let q;try{q=attestQuery(s,e);}catch{return res('unattested');}if(!match(s,q)||q.authority!==false||!str(q.target)||!str(q.cue)||!str(q.from)||!finite(q.at)||q.at<end-1e-7)return res('invalid-query');
  const prior=records.filter(x=>x.endedAt<q.at&&x.target!==q.target),cue=prior.filter(x=>x.cue===q.cue),context=cue.filter(x=>x.from===q.from);return res('own-prior-sensory-expectation',{general:result(prior),cue:result(cue),context:result(context)});
 }
 return Object.freeze({receive,query,inspect:()=>structuredClone(records),close(){closed=true;records.length=0;}});
}
