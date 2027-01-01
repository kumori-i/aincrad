// Audit all actual paid contact receipts and observer-visible effects in the
// two pre-frozen rich sites. Host truth is used only after observation to
// validate it; no inference or policy receives it.
import fs from 'node:fs';
import a from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {attest} from './native-prediction-port.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {cue,bodyAllows,distance} from './peer-cue.mjs';
import {visibleCustodyTransition} from './visible-custody-transition.mjs';
import {observedChange} from './peer-cue.mjs';
import {carriedChange} from './carried-presentation.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),positive=x=>['material-detached','custody-acquired'].includes(x.effect);
const motor=x=>['pull','grasp','strike'].includes(x);
let checks=0;
const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
function analyse(d){
 eq(d.plannedSeconds,3600);eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);
 const typed=d.contacts.flatMap(c=>{const r=attest(c.actorId,c);return r?[{...r,t:c.t,endTick:c.endTick}]:[]});
 const frs=Object.groupBy(d.frames,f=>f.actor),events=[];
 const ownPrior=(h)=>typed.filter(r=>r.actor===h.observer&&r.epoch===h.epoch&&r.scene===h.scene&&r.endTick<h.t);
 const bodies=new Map(d.menuBodies.map(b=>[b.actor+':'+b.t,b]));
 for(const [kind,hs] of [['custody',d.stateHypotheses],['detachment',d.hypotheses.map(h=>({...h.q,body:h.body?.body,prediction:h.prediction,segment:h.segment,cue:h.q.appearance,begin:h.q.t-15}))]]){
  for(const h of hs){
   const f=frs[h.observer].find(x=>x.t===h.t),p=frs[h.observer].find(x=>x.t===h.t-15);
   ok(p&&f&&p.peer?.id===h.peer&&f.peer?.id===h.peer);
   const overlapping=d.contacts.filter(c=>c.actorId===h.observer&&c.t<=h.t&&c.endTick>h.t-15).map(c=>c.request.targetId);
   const inferred=kind==='custody'?visibleCustodyTransition(p,f,overlapping):observedChange(p,f,overlapping);
   if(kind==='custody')eq(inferred,h);
   else {eq(inferred.reason,'visible-change-near-peer');eq(inferred.source,h.source);eq(inferred.appearance,h.cue);eq(carriedChange(inferred,p,f).reason,'observed-source-and-new-carried-body');}
   const truth=typed.filter(r=>r.actor===h.peer&&r.scene===h.scene&&r.endTick>h.t-15&&r.endTick<=h.t&&r.target===h.source&&r.cue===h.cue&&r.effect===(kind==='custody'?'custody-acquired':'material-detached')).filter(r=>{
    const raw=d.contacts.find(c=>c.actorId===r.actor&&c.completion?.token?.session===r.session&&c.completion?.eventId===r.event);
    const proof=raw?classifyTypedOutcome(r.actor,raw):null,output=proof?.ok&&(kind==='custody'?proof.evidence.sourceAfter:proof.evidence.successor);
    return output?.id===h.body?.id&&cue(output)===cue(h.body);
   });
   const r=truth.length===1?truth[0]:null;
   const prior=ownPrior(h),known=prior.some(q=>q.cue===h.cue&&positive(q));
   const exactPrior=prior.some(q=>q.target===h.source&&positive(q));
   const matchMotor=h.prediction?.label??null;
   const motorConfirmed=matchMotor&&r?matchMotor===r.motor:null;
   // We count actual later opportunity menus, not hypothetical forced
   // choices. Untouched, visible same-cue source, before first own success,
   // within the same memory TTL; distinguish contact from approach.
   const firstOwn=typed.find(q=>q.actor===h.observer&&q.epoch===h.epoch&&q.scene===h.scene&&q.endTick>h.t&&q.cue===h.cue&&positive(q))??null;
   const firstOwnIsNewTarget=!!firstOwn&&firstOwn.target!==h.source&&!d.decisions.some(d0=>d0.actor===h.observer&&d0.epoch===h.epoch&&d0.t<firstOwn.t&&d0.action?.targetId===firstOwn.target&&motor(d0.action.type));
   const menuCandidates=[];
   for(const m of d.menus.filter(m=>m.view.actor===h.observer&&m.view.epoch===h.epoch&&m.view.scene===h.scene&&m.t>h.t&&m.t<=h.t+3600&&(!firstOwn||m.t<=firstOwn.t))){
    const b=bodies.get(h.observer+':'+m.t),base=m.trace.choices[m.trace.selected];
    if(!base||!m.actualMatch||!bodyAllows(b?.body,b?.lifecycle))continue;
    const opts=m.trace.choices.flatMap((c,index)=>{
     const o=m.view.objects.find(x=>x.id===(c.action?.targetId??c.origin?.objectId)&&x.id!==h.source&&x.scene===h.scene&&x.motion==='still'&&x.count>0&&cue(x)===h.cue);
     if(!o||d.decisions.some(q=>q.actor===h.observer&&q.epoch===h.epoch&&q.t<m.t&&q.action?.targetId===o.id&&motor(q.action.type)))return [];
     const close=distance(m.view.position,o.position)<=80;
     const type=close&&motor(c.action?.type)?'contact':!close&&c.action?.type==='move'&&c.origin?.objectId===o.id?'approach':null;
     if(!type)return [];
     return [{index,type,target:o.id,motor:c.action.type,selected:index===m.trace.selected,gap:base.score-c.score,sameMotor:matchMotor!==null&&c.action.type===matchMotor}];
    });
    if(opts.length)menuCandidates.push({t:m.t,at:m.at,actual:m.actual,protected:m.trace.sequence===m.trace.selected||m.trace.freeHand===m.trace.selected,options:opts});
   }
   events.push({kind,observer:h.observer,peer:h.peer,epoch:h.epoch,scene:h.scene,t:h.t,at:h.at,source:h.source,cue:h.cue,truth:r,known,exactPrior,matchMotor,motorConfirmed,firstOwn,firstOwnIsNewTarget,menuCandidates});
  }
 }
 const actors=d.final.map(n=>{
  const rows=typed.filter(x=>x.actor===n.id),frames=frs[n.id]??[],seen=frames.filter(f=>f.peer),contacts=rows.filter(positive);
  const body=d.bodySamples.filter(x=>x.actor===n.id).at(-1)?.body??null;
  const reuse=[];
  for(const r of contacts){const q=contacts.find(x=>x.cue===r.cue&&x.motor===r.motor&&x.target!==r.target&&x.epoch===r.epoch&&x.session===r.session&&x.scene===r.scene&&x.endTick<r.t);if(q)reuse.push({prior:q,actual:r});}
  const proposals=d.proposals.filter(p=>p.actor===n.id).map(p=>({t:p.t,kind:p.proposal.kind??null,mechanism:p.proposal.mechanism??p.proposal.proposal?.mechanism??null,module:p.proposal.assemblyModule??null,actual:p.actual,selected:p.selected}));
  return {actor:n.id,seconds:n.elapsed,body,decisions:d.decisions.filter(x=>x.actor===n.id).length,
   visibleFrames:seen.length,totalFrames:frames.length,certifiedContacts:rows.length,paidPositive:contacts.length,distinctPositiveTargets:new Set(contacts.map(x=>x.target)).size,crossTargetReuse:reuse,
   certifiedHungerRelief:d.authenticBodyFeedback.filter(x=>x.actor===n.id&&x.feedback.effect==='sustained'&&x.feedback.hunger==='easing'&&x.feedback.energy==='easing').length,
   storedObservationStats:d.socialStats[n.id]?.stats??null,proposals};
 });
 return {site:d.site.ecologySeed,arm:d.thermalArm,seconds:d.seconds,contactsHash:hash(typed),events,actors,radialFull:d.radialFull.length,radialPrefix:d.radialPrefix.length,socialPredictions:d.socialPredictions.length,socialRegistered:d.socialRegistered.length,socialObserved:d.socialObserved.length,noChange:d.noChangeObservations.length};
}
const cases=[];for(const file of process.argv.slice(3))cases.push(analyse(JSON.parse(fs.readFileSync(file))));
const report={checks,authority:false,scope:'observer-only events post-validated by actual paid peer receipts; later choices are correlational, never causally attributed to observation without a separate matched ablation',cases};
fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
for(const c of cases)console.log(JSON.stringify({site:c.site,arm:c.arm,seconds:c.seconds,events:c.events.length,validated:c.events.filter(e=>e.truth).length,novel:c.events.filter(e=>e.truth&&!e.known).length,novelOtherOption:c.events.filter(e=>e.truth&&!e.known&&e.menuCandidates.length).length,novelLaterOwn:c.events.filter(e=>e.truth&&!e.known&&e.firstOwn).length,novelLaterNewTarget:c.events.filter(e=>e.truth&&!e.known&&e.firstOwnIsNewTarget).length,radialFull:c.radialFull,radialPrefix:c.radialPrefix,socialPredictions:c.socialPredictions,socialRegistered:c.socialRegistered,socialObserved:c.socialObserved,actors:c.actors.map(({crossTargetReuse,proposals,...x})=>({...x,crossTargetReuse:crossTargetReuse.length,proposals:proposals.length}))}));
