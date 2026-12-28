import {bodyAllows,cue,distance} from './peer-cue.mjs';
import {classifyNativeOutcome} from './native-counterevidence.mjs';
const LIMIT=16,OWN_LIMIT=64,TTL=60*60,CAP=1.5;
const id=x=>typeof x==='string'&&/^object:[1-9][0-9]{0,8}$/.test(x);
const verb=x=>['pull','strike','grasp'].includes(x);
const point=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const scope=(a,b)=>a.actor===b.actor&&a.epoch===b.epoch&&a.scene===b.scene;
export function createTentativeMemory(actor){
 let current=null,qs=[],own=[],lastTick=-1,lastReceipt=0,session=null;
 const log=[];
 function advance(v,t){
  if(v.actor!==actor||!Number.isSafeInteger(v.epoch)||typeof v.scene!=='string'||!Number.isSafeInteger(t)||t<lastTick)throw Error('scope or time violation');
  if(!current||!scope(current,v)){current={actor,epoch:v.epoch,scene:v.scene};qs=[];own=[];session=null;lastReceipt=0;}
  lastTick=t;
  for(const h of qs.filter(h=>t-h.t>TTL))log.push({t,reason:'expired',hypothesis:h});
  qs=qs.filter(h=>t-h.t<=TTL);
 }
 function observe(h){
  const {q,body:b,prediction:p,segment:s}=h??{};
  if(q?.observer!==actor||q.peer===actor||q.reason!=='visible-change-near-peer'||b?.reason!=='observed-source-and-new-carried-body'||p?.reason!=='tentative-own-motion-match'||!verb(p.label)||!s||s.observer!==actor||s.peer!==q.peer||s.epoch!==q.epoch||s.scene!==q.scene||s.end!==q.t||!(p.ownEnd<s.begin)||!Number.isSafeInteger(p.ownEvent)||!Number.isFinite(p.distance)||p.distance>.20||!Number.isFinite(p.margin)||p.margin<.05||!id(q.source)||!id(b.body?.id)||b.body.id===q.source||b.observer!==actor||b.peer!==q.peer||b.epoch!==q.epoch||b.scene!==q.scene||b.t!==q.t||b.source!==q.source||b.sourceAppearance!==q.appearance||!cue(b.body)||typeof q.appearance!=='string'||!point(q.anchor))return {ok:false,reason:'invalid-or-unrecognized-observation'};
  if(!current||!scope(current,{actor,epoch:q.epoch,scene:q.scene})||q.t!==lastTick)return {ok:false,reason:'wrong-scope-or-not-current'};
  if(own.some(r=>r.cue===q.appearance&&r.kind==='change'))return {ok:false,reason:'already-firsthand-known'};
  if(own.some(r=>r.cue===q.appearance&&r.verb===p.label&&r.kind==='unchanged'))return {ok:false,reason:'prior-contrary-experience'};
  if(qs.some(r=>r.t===q.t&&r.source===q.source))return {ok:false,reason:'duplicate'};
  const record={...current,t:q.t,at:q.at,peer:q.peer,source:q.source,cue:q.appearance,anchor:structuredClone(q.anchor),verb:p.label,bodyCue:cue(b.body),motionExemplar:p.ownEvent,provenance:'tentative-observation',confidence:'unverified'};
  qs.push(record);if(qs.length>LIMIT){const old=qs.shift();log.push({t:q.t,reason:'evicted',hypothesis:old});}
  log.push({t:q.t,reason:'retained',hypothesis:record});return {ok:true,record:structuredClone(record)};
 }
 function receipt(c){
  if(c?.actorId!==actor)return {ok:false,reason:'foreign'};
  const x=classifyNativeOutcome(actor,c);if(!x.ok)return x;
  if(!current||!scope(current,c.end)||lastTick!==c.endTick||session!==null&&session!==x.token.session||x.token.sequence<=lastReceipt)return {ok:false,reason:'stale-or-foreign-scope'};
  session=x.token.session;lastReceipt=x.token.sequence;
  const k=cue(x.evidence.sourceBefore);
  if(!k)return {ok:false,reason:'missing-cue'};
  const r={t:c.endTick,at:x.clock.endedAt,cue:k,verb:x.request.type,kind:x.kind,event:x.eventId};
  own.push(r);if(own.length>OWN_LIMIT)own.shift();
  // A successful own result supersedes social evidence for the cue. A verified
  // unchanged result retires only matching action expectations, never unknowns.
  for(const h of qs.filter(h=>h.cue===k&&(x.kind==='change'||h.verb===r.verb&&h.at<x.clock.startedAt))){
   log.push({t:c.endTick,reason:x.kind==='change'?'superseded-by-own-success':'retired-by-own-contradiction',hypothesis:h,receipt:r});
   qs=qs.filter(z=>z!==h);
  }
  return {ok:true,record:structuredClone(r)};
 }
 function available(v,t){advance(v,t);return structuredClone(qs.filter(h=>h.t<t));}
 return Object.freeze({advance,observe,receipt,available,log:()=>structuredClone(log)});
}
export function screenRetained(entry,hypotheses,reach=80){
 const {trace:tr,view:v,t,at,records,tried,body,lifecycle}=entry;
 const out=[];
 if(!tr||!v||!Array.isArray(tr.choices)||!tr.choices.length||tr.selected!==0)return out;
 const base=tr.choices[0],protectedBase=tr.sequence===0||tr.freeHand===0;
 const valid=hypotheses.filter(h=>scope(h,v)&&h.t<t&&t-h.t<=TTL&&h.provenance==='tentative-observation'&&!records.some(r=>r.cue===h.cue&&r.at<at));
 for(const h of valid){
  if(valid.some(z=>z.cue===h.cue&&z.verb!==h.verb))continue;
  for(const o of v.objects.filter(o=>o.id!==h.source&&o.scene===v.scene&&o.motion==='still'&&Number.isFinite(o.count)&&o.count>0&&cue(o)===h.cue&&!tried.includes(o.id))){
   const left=distance(v.position,o.position),sameSourceVisible=v.objects.some(x=>x.id===h.source);
   const common={hypothesis:h,target:o.id,left,ageSeconds:(t-h.t)/60,sameSourceVisible};
   const bodyOK=bodyAllows(body,lifecycle)&&!protectedBase;
   const cand=tr.choices.flatMap((c,index)=>{
    if(!Number.isFinite(c.score)||index===tr.sequence||index===tr.freeHand)return [];
    if(left<=reach&&c.action?.targetId===o.id&&c.action?.type===h.verb)return [{index,c,kind:'contact'}];
    if(left>reach&&c.action?.type==='move'&&c.origin?.objectId===o.id&&c.origin.scene===v.scene&&Number.isFinite(c.origin.observedAt)&&c.origin.observedAt<=at&&eq(c.origin.position,o.position)&&point(c.action.target)&&left-distance(c.action.target,o.position)>20)return [{index,c,kind:'approach'}];
    return [];
   });
   if(!cand.length){out.push({...common,reason:'no-native-option'});continue;}
   for(const {index,c,kind} of cand){
    const gap=base.score-c.score;
    const reason=!bodyOK?'body-or-protected-native-veto':index===0?'already-native-choice':
     kind==='contact'&&base.action?.targetId!==o.id?'different-base-target':
     !(gap>0&&gap<CAP)?'outside-score-cap':'qualifying';
    out.push({...common,index,kind,gap,reason,base:structuredClone(base),choice:structuredClone(c)});
   }
  }
 }
 return out;
}
