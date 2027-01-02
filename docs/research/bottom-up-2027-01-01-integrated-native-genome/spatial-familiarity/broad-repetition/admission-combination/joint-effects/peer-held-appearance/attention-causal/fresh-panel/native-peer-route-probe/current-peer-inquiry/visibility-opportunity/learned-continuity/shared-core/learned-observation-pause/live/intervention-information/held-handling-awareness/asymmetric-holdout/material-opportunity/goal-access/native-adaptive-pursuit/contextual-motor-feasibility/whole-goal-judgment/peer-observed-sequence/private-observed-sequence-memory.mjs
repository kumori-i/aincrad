// Learn a tentative abstract relation between an observed peer state
// transition and a later recognizable peer action on the same object.
// The trusted observer port attests continuous visibility and personally
// learned recognition; no hidden actor action, reward or bodily label.
export const OBSERVED_SEQUENCE_RULES=Object.freeze({maxGapSeconds:30,minDistinct:2,minShare:.8,historyLimit:128});
const R=OBSERVED_SEQUENCE_RULES,finite=Number.isFinite,str=x=>typeof x==='string'&&x.length>0&&x.length<=256,keys=['actor','session','epoch','scene'];
const scopeValid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,e)=>e&&keys.every(k=>s[k]===e[k]);
const no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function createPrivateObservedSequenceMemory(scope,attest){
 if(!scopeValid(scope)||typeof attest!=='function')throw TypeError('private observed sequence scope');
 let records=[],seen=new Set(),closed=false;const s=structuredClone(scope);
 function receive(input){if(closed)return no('closed');let e;try{e=attest(s,input);}catch{return no('unattested');}
  if(!match(s,e)||!str(e.event)||!str(e.peer)||e.peer===s.actor||!str(e.target)||!str(e.cue)||!str(e.precondition)||!str(e.step)||!finite(e.appearedAt)||!finite(e.actionAt)||!finite(e.recognizedAt)||e.appearedAt>=e.actionAt||e.actionAt>=e.recognizedAt||e.recognizedAt-e.appearedAt>R.maxGapSeconds||e.continuous!==true||e.recognition!=='own-pattern-tentative')return no('unverified-sequence');
  if(seen.has(e.event)||records.some(r=>r.peer===e.peer&&r.target===e.target&&r.appearedAt===e.appearedAt))return no('duplicate-observation');
  if(records.length&&e.recognizedAt<records.at(-1).recognizedAt)return no('out-of-order');
  seen.add(e.event);records.push(structuredClone(e));if(records.length>R.historyLimit){const r=records.shift();seen.delete(r.event);}return no('retained-tentative-peer-sequence');
 }
 function read(q){if(closed||!match(s,q)||!str(q.cue)||!str(q.precondition)||!str(q.target)||!finite(q.at))return no('invalid-current-observation');
  const earlier=records.filter(r=>r.recognizedAt<q.at&&r.target!==q.target&&r.cue===q.cue&&r.precondition===q.precondition);
  const distinct=new Map();for(const r of earlier)distinct.set(r.target,r);const counts=new Map();for(const r of distinct.values()){if(!counts.has(r.step))counts.set(r.step,[]);counts.get(r.step).push(r);}
  if(distinct.size<R.minDistinct)return no('insufficient-distinct-observations',{count:distinct.size});
  const ordered=[...counts.entries()].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])),[step,xs]=ordered[0];if(xs.length<R.minDistinct||xs.length/distinct.size<R.minShare)return no('conflicting-observed-sequences',{count:distinct.size});
  return no('tentative-observed-next-step',{step,count:distinct.size,support:xs.length,events:xs.map(r=>r.event),provenance:'observed-not-experienced'});
 }
 return Object.freeze({receive,read,inspect:()=>records.map(r=>structuredClone(r)),close(){closed=true;seen.clear();records=[];}});
}
