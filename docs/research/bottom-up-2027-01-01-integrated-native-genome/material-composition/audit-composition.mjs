import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {classifyTypedOutcome} from './typed-outcome.mjs';import {bodyAllows,cue,distance} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';import {composeMaterialHypothesis} from './composition.mjs';
import {compositionOpportunity,projectPhysical} from './composition-opportunity.mjs';
const key=x=>JSON.stringify(x),inc=(o,k)=>o[k]=(o[k]??0)+1,hash=x=>createHash('sha256').update(key(x)).digest('hex');
const paths=['../native-seeded-long/fresh/seeded-long-0.json','../native-seeded-habitat/fresh/seeded-admission-withheld-1.json','../native-repeated-source/fresh/repeated-admission-withheld-0.json','../native-repeated-source/fresh/repeated-admission-withheld-1.json'];
const results=[];let checks=0;
const scope=(c)=>({actor:c.actorId,session:c.completion.token.session,epoch:c.completion.token.epoch,scene:c.start.scene});
const same=(q,r)=>['actor','session','epoch','scene'].every(k=>q[k]===r[k]);
const acqMotors=['pull','grasp'],motors=['inspect_object','strike','pull','grasp'],disrupt=['sample','release','catch','pull','grasp','strike'],positive=r=>r.held&&['material-detached','custody-acquired'].includes(r.effect);
for(const path of paths){
 const j=JSON.parse(fs.readFileSync(path)),physical=[],body=[],counts={},gates=[],temporal=[],contactByEvent=new Map(),sampleByEvent=new Map(),rows=new Map();
 a.equal(j.proofDiagnostics.length,0);checks++;
 for(const c of j.contacts){
  const k=key([c.actorId,c.completion.token.session,c.completion.token.epoch,c.completion.eventId]);a(!contactByEvent.has(k));checks++;contactByEvent.set(k,c);
  const x=classifyTypedOutcome(c.actorId,c);if(!x.ok||!motors.includes(x.request.type))continue;
  const out=x.effect==='material-detached'?x.evidence.successor:x.effect==='custody-acquired'?x.evidence.sourceAfter:null,held=!!out&&c.end.inventory.includes(out.id);
  physical.push({...scope(c),t:c.t,endTick:c.endTick,startedAt:x.clock.startedAt,at:x.clock.endedAt,event:x.eventId,target:x.request.targetId,cue:cue(x.evidence.sourceBefore),motor:x.request.type,effect:x.effect,outputTarget:out?.id??null,outputCue:cue(out),held});
 }
 for(const x of j.rows){const k=key(x.row.token);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(x);}
 for(const rs of rows.values()){
  const bs=rs.filter(x=>x.row.kind==='request'),ds=rs.filter(x=>x.row.kind==='dispatch-return'),cs=rs.filter(x=>x.row.kind==='completion'&&x.row.request?.type==='sample');
  if(bs.length!==1||ds.length!==1||cs.length!==1)continue;
  const b=bs[0].row,d=ds[0].row,c=cs[0].row,r=c.result,t=c.token;
  if(!rs.every(x=>x.actorId===t.actor)||d.admitted!==true||d.threw!==false||c.link!=='exact-active-or-synchronous-request'||r?.ok!==true||r.code!=='SWALLOWED'||!r.ingestionId||!(r.durationSeconds>0&&r.durationSeconds<=c.end.at-b.start.at+1e-8)||!(b.recordSequence<d.recordSequence&&d.recordSequence<c.recordSequence)||key(d.normalizedRequest)!==key(c.request)||b.start.scene!==c.end.scene||b.start.epoch!==t.epoch||c.end.epoch!==t.epoch)continue;
  const k=key([t.actor,t.session,t.epoch,c.eventId]);a(!sampleByEvent.has(k));checks++;sampleByEvent.set(k,{actor:t.actor,session:t.session,epoch:t.epoch,scene:b.start.scene,target:c.request.targetId,ingestion:r.ingestionId,startedAt:b.start.at,at:c.end.at,sequence:t.sequence});
 }
 for(const x of j.chainReceipts){
  const r=x.record,k=key([r.actor,r.session,r.epoch,r.secondEvent]),sample=sampleByEvent.get(k),p=physical.find(p=>same(r,p)&&p.event===r.firstEvent);
  const f=j.final.find(n=>n.id===r.actor&&n.epoch===r.epoch)?.physiology.feedback.find(z=>z.provenance==='sampled'&&z.id===r.feedbackId&&z.ingestionId===r.ingestionId&&z.actionId===r.secondEvent&&z.objectId===r.outputTarget&&z.effect===r.effect&&z.at===r.recognizedAt);
  if(!p||!positive(p)||p.target!==r.sourceTarget||p.cue!==r.sourceCue||p.motor!==r.firstMotor||p.at!==r.acquiredAt||p.outputTarget!==r.outputTarget||p.outputCue!==r.outputCue||!sample||!same(r,sample)||sample.target!==r.outputTarget||sample.ingestion!==r.ingestionId||sample.at!==r.sampledAt||!(p.at<=sample.startedAt&&sample.startedAt<sample.at) ){inc(counts,'unlinked-feedback');continue;}
  inc(counts,f?'corroborated-final-feedback':'not-retained-final-feedback');
  a(x.t/60>=r.recognizedAt-1e-6&&x.t/60<=r.recognizedAt+1e-6);checks++;body.push(r);inc(counts,'linked-feedback');
 }
 a.deepEqual(j.contacts.map(projectPhysical).filter(Boolean),physical);checks++;
 for(const r of body){
  if(r.effect!=='sustained'||r.hunger!=='easing'||r.energy!=='easing')continue;
  const p=physical.find(p=>same(r,p)&&p.event===r.firstEvent);
  const q={...r,at:p.startedAt,needs:['hunger','energy']},hyp=composeMaterialHypothesis(physical,body,q);
  if(hyp.reason==='composed-material-hypothesis'){temporal.push({actor:r.actor,source:r.sourceTarget,firstEvent:r.firstEvent,secondEvent:r.secondEvent,acquired:r.acquiredAt,recognized:r.recognizedAt,mode:'before-acquisition',outputCue:hyp.outputCue,hypothesis:hyp});continue;}
  const sample=sampleByEvent.get(key([r.actor,r.session,r.epoch,r.secondEvent]));
  const held=composeMaterialHypothesis(physical,body,{...q,at:sample.startedAt,heldTarget:r.outputTarget,outputCue:r.outputCue,acquisitionEvent:r.firstEvent});
  if(held.reason==='composed-material-hypothesis')temporal.push({actor:r.actor,source:r.sourceTarget,firstEvent:r.firstEvent,secondEvent:r.secondEvent,acquired:r.acquiredAt,recognized:r.recognizedAt,mode:'after-acquisition-before-sample',outputCue:held.outputCue,hypothesis:held});
 }
 for(const m of j.menus){
  const b=j.menuBodies.find(x=>x.t===m.t&&x.actor===m.view.actor),v=m.view,tr=m.trace,base=tr.choices[0],act=base.action;
  inc(counts,'menus');
  if(!m.actualMatch||m.need!=='understanding'||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!bodyAllows(b?.body,b?.lifecycle)||!relevantNeeds(b.body).length||!motors.includes(act.type)){inc(counts,'priority-or-scope');continue;}
  const session=j.contacts.find(c=>c.actorId===v.actor&&c.completion.token.epoch===v.epoch&&c.t<m.t)?.completion.token.session;
  if(!session){inc(counts,'no-scope');continue;}
  const q={actor:v.actor,session,epoch:v.epoch,scene:v.scene,at:m.at,needs:relevantNeeds(b.body)};
  const own=physical.filter(p=>same(q,p)&&p.at<m.at).slice(-64),obj=v.objects.filter(o=>o.id===act.targetId),o=obj[0];
  if(obj.length!==1||o.scene!==v.scene||!cue(o)){inc(counts,'no-visible-target');continue;}
  const earlier=j.decisions.filter(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<m.t);
  if(own.some(p=>p.cue===cue(o)&&p.motor===act.type&&positive(p))){inc(counts,'preserve-incumbent');continue;}
  const held=v.inventory.includes(o.id);
  if(!held&&(o.motion!=='still'||!(o.count>0)||distance(o.position,v.position)>80)){inc(counts,'not-local-source');continue;}
  let acq=null;
  if(held){
   if(!['inspect_object','strike'].includes(act.type)){inc(counts,'held-incumbent');continue;}
   acq=own.filter(p=>positive(p)&&p.outputTarget===o.id&&p.outputCue===cue(o)&&acqMotors.includes(p.motor)).at(-1);
   if(!acq||earlier.some(d=>d.t>acq.endTick&&d.action.targetId===o.id&&disrupt.includes(d.action.type))){inc(counts,'held-continuity');continue;}
  }
  let options=0;
  for(let i=1;i<tr.choices.length;i++){
   const c=tr.choices[i],gap=base.score-c.score,a=c.action;
   if(i===tr.sequence||i===tr.freeHand||a.targetId!==o.id||a.type===act.type||!(gap>0&&gap<1.5)||!(held?a.type==='sample':acqMotors.includes(a.type)))continue;
   options++;
   if(!held&&earlier.some(d=>d.action.targetId===o.id&&d.action.type===a.type)){inc(counts,'already-tried-motor');continue;}
   const query={...q,sourceTarget:held?acq.target:o.id,sourceCue:held?acq.cue:cue(o),firstMotor:held?acq.motor:a.type,secondMotor:'sample',...(held?{heldTarget:o.id,outputCue:cue(o),acquisitionEvent:acq.event}:{})};
   const hyp=composeMaterialHypothesis(physical,body,query);inc(counts,hyp.reason);if(hyp.reason!=='composed-material-hypothesis')continue;
   gates.push({t:m.t,at:m.at,actor:v.actor,mode:held?'held-continuation':'acquisition',target:o.id,index:i,gap,base:base.action,choice:a,query,hypothesis:hyp});
  }
  if(!options)inc(counts,'no-near-tie');
 }
 const actual=j.menus.flatMap(m=>{const b=j.menuBodies.find(x=>x.t===m.t&&x.actor===m.view.actor),c=j.contacts.find(c=>c.actorId===m.view.actor&&c.completion.token.epoch===m.view.epoch&&c.t<m.t);return c?compositionOpportunity({...m,body:b?.body,lifecycle:b?.lifecycle},scope(c),physical,body,j.decisions):[];});
 a.deepEqual(actual,gates);checks++;
 results.push({path,checks,physical:physical.length,body:body.length,counts,temporal,gates,hash:hash({physical,body})});
 console.log(path,JSON.stringify({physical:physical.length,body:body.length,counts,temporal:temporal.length,gates:gates.length}));
}
fs.writeFileSync('results.json',JSON.stringify({checks,results},null,2)+'\n');
