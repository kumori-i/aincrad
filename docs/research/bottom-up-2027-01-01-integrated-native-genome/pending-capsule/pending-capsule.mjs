import {createProcedureExperience} from './source/src/procedure-experience.js';
import {validateLedgers} from './source/src/receipt-proof.js';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {validatePaidReceipt} from './paid-receipt.mjs';
import {cue} from './peer-cue.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),keys=['actor','session','epoch','scene'];
export function createPendingCapsule(scope){
 let pending=new Map(),seen=new Set(),lastRecognition=0,closed=false;
 const stats={registered:0,rejected:0,duplicate:0,evicted:0,recognized:0,unqualified:0,peak:0,peakBytes:0};
 function register(n,c,contacts){
  const reject=()=>{stats.rejected++;return null;};
  if(closed||n.id!==scope.actor||n.epoch!==scope.epoch||n.scene!==scope.scene||c.actorId!==scope.actor)return reject();
  const v=validatePaidReceipt(scope.actor,c);if(!v.ok||v.req.type!=='sample'||v.token.session!==scope.session||v.token.epoch!==scope.epoch||v.r.ok!==true||v.r.code!=='SWALLOWED'||!v.r.ingestionId||!c.start.inventory.includes(v.req.targetId))return reject();
  const id=v.r.ingestionId;if(c.liveExperiment.ingestionId!==id||c.liveEvent.details.result.ingestionId!==id)return reject();
  if(pending.has(id)){stats.duplicate++;return null;}
  const projection=createProcedureExperience(n);if(projection.status!=='assessed')return reject();
  const episodes=projection.episodes.filter(e=>e.proofStatus==='retained-direct-chain'&&e.acquisition&&e.samples.some(s=>s.actionId===c.completion.eventId&&s.ingestionId===id&&s.targetId===v.req.targetId&&s.at===v.clock.endedAt));
  if(episodes.length!==1)return reject();const e=episodes[0];
  const ac=contacts.filter(p=>p.actorId===scope.actor&&p.completion.token.session===scope.session&&p.completion.token.epoch===scope.epoch&&p.completion.eventId===e.acquisition.actionId);
  if(ac.length!==1)return reject();const p=classifyTypedOutcome(scope.actor,ac[0]);
  if(!p.ok||!['material-detached','custody-acquired'].includes(p.effect)||p.clock.endedAt!==e.acquisition.at||p.request.type!==e.acquisition.type||p.request.targetId!==e.acquisition.targetId||(p.effect==='material-detached'?p.successor:p.heldTarget)!==e.materialId||e.materialId!==v.req.targetId||p.token.sequence>=v.token.sequence||p.evidence.sourceBefore.scene!==scope.scene)return reject();
  const out=p.effect==='material-detached'?p.evidence.successor:p.evidence.sourceAfter;if(!out||out.id!==e.materialId||!cue(out)||!cue(p.evidence.sourceBefore))return reject();
  const q={...scope,sourceTarget:p.request.targetId,sourceCue:cue(p.evidence.sourceBefore),firstMotor:p.request.type,firstEvent:p.eventId,acquiredAt:p.clock.endedAt,outputTarget:e.materialId,outputCue:cue(out),secondMotor:'sample',secondEvent:c.completion.eventId,sampledAt:v.clock.endedAt,ingestionId:id,experiment:structuredClone(c.liveExperiment),event:structuredClone(c.liveEvent)};
  pending.set(id,q);if(pending.size>64){const old=pending.keys().next().value;pending.delete(old);for(const k of seen)if(k.startsWith(old+'|'))seen.delete(k);stats.evicted++;}
  stats.registered++;stats.peak=Math.max(stats.peak,pending.size);stats.peakBytes=Math.max(stats.peakBytes,JSON.stringify([...pending.values()]).length);return {record:Object.fromEntries(Object.entries(q).filter(([k])=>!['experiment','event'].includes(k))),proof:{acquisition:structuredClone(ac[0]),sample:structuredClone(c),bridge:structuredClone(n.memory.experience.filter(e=>e.id>=p.eventId&&e.id<=c.completion.eventId)),acquisitionExperiment:structuredClone(n.discovery.experiments.find(e=>e.actionId===p.eventId)),sampleExperiment:structuredClone(c.liveExperiment)}};
 }
 function observe(n){
  if(closed||n.id!==scope.actor||n.epoch!==scope.epoch||n.scene!==scope.scene)return [];
  const effects=n.discovery.effects.filter(e=>Number.isSafeInteger(e.proofEventId)&&e.proofEventId>lastRecognition&&e.at<=n.elapsed).sort((a,b)=>a.proofEventId-b.proofEventId),out=[];
  for(const effect of effects){
   lastRecognition=Math.max(lastRecognition,effect.proofEventId);const q=pending.get(effect.ingestionId),receipts=n.memory.experience.filter(x=>x.id===effect.proofEventId),receipt=receipts.length===1?receipts[0]:null;
   const k=effect.ingestionId+'|'+effect.effect;
   if(!q||seen.has(k)||!receipt||n.discovery.effects.filter(e=>e.proofEventId===effect.proofEventId).length!==1||n.discovery.effects.filter(e=>e.ingestionId===effect.ingestionId&&e.effect===effect.effect).length!==1){stats.unqualified++;continue;}
   const ledger=validateLedgers({now:n.elapsed,receiptsInput:[q.event,receipt],experimentsInput:[q.experiment],effectsInput:[effect]});
   if(ledger.effects.length!==1||!ledger.effects[0].valid||ledger.effects[0].sample.actionId!==q.secondEvent||receipt.at<=q.sampledAt||receipt.id<=q.secondEvent){stats.unqualified++;continue;}
   const r={...Object.fromEntries(Object.entries(q).filter(([k])=>!['experiment','event'].includes(k))),feedbackId:effect.id,recognitionEvent:receipt.id,recognizedAt:receipt.at,effect:effect.effect,hunger:effect.hunger,thirst:effect.thirst,energy:effect.energy,pain:effect.pain};
   const raw={acquisitionExperiment:n.discovery.experiments.some(e=>e.actionId===q.firstEvent),acquisitionEvent:n.memory.experience.some(e=>e.id===q.firstEvent),sampleExperiment:n.discovery.experiments.some(e=>e.actionId===q.secondEvent),sampleEvent:n.memory.experience.some(e=>e.id===q.secondEvent)};
   const ids=new Set(n.memory.experience.map(e=>e.id));raw.bridgeComplete=q.secondEvent-q.firstEvent<=400&&Array.from({length:q.secondEvent-q.firstEvent+1},(_,i)=>q.firstEvent+i).every(id=>ids.has(id));
   seen.add(k);stats.recognized++;out.push({record:structuredClone(r),raw,proof:{effect:structuredClone(effect),recognition:structuredClone(receipt)}});
  }
  return out;
 }
 return Object.freeze({register,observe,stats:()=>({...stats,pending:pending.size}),close(){closed=true;pending.clear();seen.clear();}});
}
