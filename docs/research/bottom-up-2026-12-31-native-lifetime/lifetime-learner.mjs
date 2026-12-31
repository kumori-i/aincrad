// Opt-in individual developmental research assembly. One private genome
// instance per individual/capture epoch. No task reward or shared memory.
import {createGeneralSpecificPredictor} from './general-specific.mjs';
import {outcomes,attest,fromStart} from './native-prediction-port.mjs';
import {createPeerCustodyMemory} from './peer-custody-memory.mjs';
import {createSocialObserver} from './social-observer.mjs';
import {bodyAllows,cue,distance} from './peer-cue.mjs';
import {custodyOpportunity} from './custody-opportunity.mjs';
import {candidate as persistence} from './decision-regulation.mjs';
import {opportunity as uncertainty} from './predictive-curiosity.mjs';
import {peerInquiry} from './peer-inquiry.mjs';
import {peerAttention} from './peer-attention.mjs';
import {directRank} from './direct-rank.mjs';
export const LIFETIME_RULES=Object.freeze({attemptLimit:512,contactLimit:64,nearTie:1.5,reach:80});
const motors=new Set(['grasp','pull','strike']),positive=r=>['material-detached','custody-acquired'].includes(r.effect);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function typed(rs){return rs.map(r=>({...r,verb:r.motor,kind:positive(r)?'change':'unchanged',paidSeconds:r.paid}));}
export function detachReuse(entry,records,attempts){
 const {trace:tr,view:v,t}=entry,base=tr.choices[0],target=v.objects.find(o=>o.id===base.action?.targetId);
 if(!motors.has(base.action.type)||!target||target.scene!==v.scene||target.motion!=='still'||!(target.count>0)||!cue(target)||distance(v.position,target.position)>80||v.inventory.includes(target.id))return {reason:'not-visible-feasible'};
 const own=records.filter(r=>r.cue===cue(target));
 if(own.some(r=>r.motor===base.action.type&&positive(r)))return {reason:'preserve-known-success'};
 if(attempts.some(d=>d.t<t&&d.action?.targetId===target.id&&motors.has(d.action.type)))return {reason:'previous-motor-contact'};
 const options=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||!motors.has(c.action?.type)||c.action.targetId!==target.id||!(gap>0&&gap<1.5))continue;
  const evidence=own.filter(r=>r.motor===c.action.type).at(-1);
  if(evidence?.effect!=='material-detached'||evidence.target===target.id)continue;
  options.push({reason:'eligible',index:i,gap,choice:structuredClone(c),evidence:structuredClone(evidence)});
 }
 return options.sort((a,b)=>a.gap-b.gap||a.index-b.index)[0]??{reason:'no-detachment-supported-near-tie'};
}
export function createLifetimeLearner(actor,session,epoch,{peerEnabled=true}={}){
 const scope={actor,session,epoch},model=createGeneralSpecificPredictor(actor,session,epoch,outcomes,attest);
 const peer=createPeerCustodyMemory(actor);let motion=createSocialObserver(actor);
 let attempts=[],contacts=[],previous=null,closed=false;
 let peaks={own:0,attempts:0,contacts:0,peer:0,motion:0};
 const inScope=x=>x?.actor===actor&&x.epoch===epoch;
 const ownBefore=(scene,at)=>model.inspect().filter(r=>r.scene===scene&&r.at<at);
 function receive(c){
  if(closed||c?.actorId!==actor||c.completion?.token?.session!==session||c.completion.token.epoch!==epoch||!Number.isSafeInteger(c.t)||!Number.isSafeInteger(c.endTick)||c.endTick<c.t||contacts.at(-1)?.completion.token.sequence>=c.completion.token.sequence)return null;
  // Retain only a bounded recent own contact window for motor perception.
  contacts.push(structuredClone(c));if(contacts.length>LIFETIME_RULES.contactLimit)contacts.shift();
  peaks.contacts=Math.max(peaks.contacts,contacts.length);
  const r=model.receive(c);peaks.own=Math.max(peaks.own,model.inspect().length);return r;
 }
 function noteDecision(d){
  if(closed||!inScope(d)||!Number.isSafeInteger(d.t)||!d.action||attempts.at(-1)?.t>=d.t)return false;
  attempts.push(structuredClone(d));if(attempts.length>LIFETIME_RULES.attemptLimit)attempts.shift();
  peaks.attempts=Math.max(peaks.attempts,attempts.length);return true;
 }
 function step(frame,ownActive=[]){
  if(closed||!inScope(frame)||!Number.isSafeInteger(frame.t)||previous&&frame.t<=previous.t||ownActive.some(c=>c.actorId!==actor||c.begin?.token?.epoch!==epoch||c.begin?.token?.session!==session))return null;
  const overlaps=previous?[...contacts.filter(c=>c.t<=frame.t&&c.endTick>previous.t),...ownActive.filter(c=>c.t<=frame.t)].map(c=>c.request.targetId):[];
  const state=peer.step(frame,overlaps),observed=motion.step(frame,contacts,ownActive);previous={t:frame.t,scene:frame.scene};
  peaks.peer=Math.max(peaks.peer,peer.inspect().length);peaks.motion=Math.max(peaks.motion,motion.own().length);
  return {state,observed};
 }
 function forecast(c){
  if(closed||c?.actorId!==actor)return null;
  const q=fromStart(c);
  return q&&q.session===session&&q.epoch===epoch?{query:q,prediction:model.predict(q)}:null;
 }
 function propose(entry){
  const {view:v,trace:tr,t,at,body,lifecycle}=entry??{};
  if(closed||!inScope(v)||!Number.isSafeInteger(t)||!Number.isFinite(at)||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!bodyAllows(body,lifecycle)||!Array.isArray(tr.choices)||tr.choices.length<2||tr.choices.some(c=>!Number.isFinite(c.score)||!c.action))return {reason:'priority-or-scope'};
  const own=ownBefore(v.scene,at),rs=typed(own),history=attempts.filter(d=>d.t<t);
  // Only facts personally observed by this actor protect an established choice.
  const incumbent=tr.choices[0],a=incumbent.action,target=v.objects.find(o=>o.id===a.targetId);
  if(target&&own.some(r=>r.cue===cue(target)&&r.motor===a.type&&positive(r)))return {reason:'preserve-known-success'};
  const hypotheses=peerEnabled?peer.available(v,t):[],cues=peerEnabled?motion.recent(t):[];
  const choices=[
   ['custody-reuse',custodyOpportunity(entry,rs,history)],
   ['detach-reuse',detachReuse(entry,own,history)],
   ['peer-motion',directRank({...entry,records:rs,tried:[...new Set([...entry.tried??[],...history.map(d=>d.action.targetId).filter(Boolean)])]},cues)],
   ['predictive-curiosity',uncertainty(entry,model,scope,history)],
   ['peer-inquiry',peerInquiry(entry,model,scope,history,hypotheses)],
   ['peer-attention',peerAttention(entry,model,scope,history,hypotheses)],
   ['persistence',persistence(entry,rs,history)]
  ].filter(([name,p])=>p&&(p.reason==='eligible'||name==='peer-motion'&&Number.isInteger(p.index)));
  const valid=choices.filter(([,p])=>p.index>0&&p.index<tr.choices.length&&p.index!==tr.sequence&&p.index!==tr.freeHand&&same(p.choice,tr.choices[p.index])&&p.gap>0&&p.gap<LIFETIME_RULES.nearTie);
  if(!valid.length)return {reason:'no-proposal'};
  // Authored arbitration, not an evolved value function: known positive
  // technique first (least native score sacrifice), then visual motor match,
  // uncertain firsthand predictions, tentative peer inquiry/attention and
  // persistence last. Never sum scores or invent a new outside action.
  const reuse=valid.filter(([name])=>name==='custody-reuse'||name==='detach-reuse').sort((a,b)=>a[1].gap-b[1].gap||a[1].index-b[1].index);
  const [mechanism,p]=reuse[0]??valid[0];
  return {reason:'eligible',mechanism,index:p.index,gap:p.gap,choice:structuredClone(p.choice),proposal:structuredClone(p),coeligible:valid.map(([name,z])=>({mechanism:name,index:z.index,gap:z.gap}))};
 }
 return Object.freeze({receive,noteDecision,step,forecast,propose,inspect:()=>model.inspect(),stats:()=>structuredClone({peaks,own:model.inspect().length,attempts:attempts.length,contacts:contacts.length,peer:peer.inspect().length,motion:motion?.own().length??0}),close(){closed=true;model.close();peer.close();motion=null;attempts=[];contacts=[];previous=null;}});
}
