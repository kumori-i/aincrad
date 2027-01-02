// A small functional intrinsic information-pressure mechanism, not feeling,
// reward or action authority. A familiar perceptual context with an unresolved
// visible difference can create bounded inquiry pressure; observed own
// physical consequences resolve that particular question. Repeated viewing
// does not manufacture curiosity credit.
export const EPISTEMIC_RULES=Object.freeze({gain:.5,halfLifeSeconds:60,limit:64});
const R=EPISTEMIC_RULES,K=['actor','session','epoch','scene'],match=(s,e)=>e&&K.every(k=>s[k]===e[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite;
const valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra}),key=e=>JSON.stringify([e.cue,e.detail,e.motor]);
export function createPrivateEpistemicRegulation(scope,attest){
 if(!valid(scope)||typeof attest!=='function')throw TypeError('private epistemic scope');
 const s=structuredClone(scope),questions=new Map(),seen=new Set();let closed=false,lastAt=-Infinity;
 const pressure=(q,at)=>q.pressure*2**(-(at-q.at)/R.halfLifeSeconds);
 function receive(raw){if(closed)return no('closed');let e;try{e=attest(s,raw);}catch{return no('unattested');}
  if(!match(s,e)||!str(e.event)||!str(e.target)||!str(e.cue)||!str(e.detail)||!str(e.motor)||!finite(e.at)||e.at<0||e.at<lastAt||!['unresolved-observation','resolved-own-outcome'].includes(e.kind))return no('invalid-scope-or-event');
  if(seen.has(e.event))return no('duplicate-event');lastAt=e.at;seen.add(e.event);if(seen.size>R.limit*2)seen.delete(seen.values().next().value);
  const k=key(e),q=questions.get(k);
  if(e.kind==='resolved-own-outcome'){
   if(!e.paidVerified||!q||q.resolved)return no('no-unresolved-own-question');q.resolved=true;q.at=e.at;q.pressure=0;q.resolvedEvent=e.event;return no('resolved-by-own-observation',{pressure:0});
  }
  if(e.priorFamiliar!==true||e.detailUnseen!==true)return no('no-attested-unresolved-detail');
  if(q?.resolved)return no('question-already-resolved');
  if(q?.targets.includes(e.target))return no('repeated-same-question',{pressure:pressure(q,e.at)});
  const prev=q?pressure(q,e.at):0,targets=q?[...q.targets,e.target]:[e.target];questions.delete(k);questions.set(k,{cue:e.cue,detail:e.detail,motor:e.motor,at:e.at,targets:targets.slice(-R.limit),pressure:prev+(1-prev)*R.gain,openedEvent:e.event,resolved:false,resolvedEvent:null});
  if(questions.size>R.limit)questions.delete(questions.keys().next().value);
  return no('unresolved-visible-difference',{pressure:questions.get(k).pressure});
 }
 function read(q){if(closed||!match(s,q)||!finite(q.at)||q.at<lastAt||!str(q.cue)||!str(q.detail)||!str(q.motor))return no('invalid-query');
  const x=questions.get(key(q));if(!x||x.resolved)return no('no-current-question',{pressure:0});
  return no('unresolved-information-pressure',{pressure:pressure(x,q.at),distinctTargets:x.targets.length});
 }
 return Object.freeze({receive,read,inspect:()=>[...questions.values()].map(x=>structuredClone(x)),close(){closed=true;questions.clear();seen.clear();}});
}
