// Fixed generic social curiosity diagnostic: recognized peer handling
// of visually matching held material can make a new own motor trial
// plausible. Never assumes peer success or food meaning. Current native
// feasible menu, prior own experiments and bodily protections remain prior.
import fs from 'node:fs';import a from 'node:assert/strict';import {cue,bodyAllows} from './peer-cue.mjs';import {attest} from './native-prediction-port.mjs';
const keys=['actor','session','epoch','scene'],same=(s,x)=>x&&keys.every(k=>s[k]===x[k]),inc=(o,k)=>o[k]=(o[k]??0)+1,contact=new Set(['inspect_object','strike','pull','grasp']),motors=new Set(['inspect_object','strike','pull']);let checks=0;const ok=x=>{a.ok(x);checks++},eq=(x,y)=>{a.deepEqual(x,y);checks++};const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),memory=[],counts={},options=[];eq(d.proofDiagnostics.length,0);
 for(const p of d.heldGestureLive)for(const q of p.queries){
  if(q.prediction.reason!=='tentative-own-pattern-match'||!motors.has(q.prediction.motor))continue;
  const last=d.heldHandlingFrames.find(x=>x.actor===q.actor&&x.t===q.end),next=d.frames.find(x=>x.actor===q.actor&&x.t===q.end+15);
  ok(last?.peer.visibility==='handling'&&last.peer.item.id===q.target&&next?.peer.id===q.peer);
  const k=cue(last.peer.item),e=q.prediction.options[0].events;ok(k&&e.length>=2);
  for(const event of e)ok(p.templates.some(r=>r.event===event&&r.end<q.start&&r.motor===q.prediction.motor));
  memory.push({...p.scope,scene:last.scene,peer:q.peer,target:q.target,cue:k,motor:q.prediction.motor,t:next.t,at:next.at,ownEvidenceEvents:e,uncertain:true,authority:false,provenance:'recognized-visible-peer-gesture'});
 }
 // A real unprotected late native menu, the earliest experimental own
 // and observed-sample gates reached and abstained. Do not compete with
 // already useful own or endpoint-sample selection.
 for(const q of d.sampleQueries){
  const m=d.menus.find(y=>y.t===q.t&&y.view.actor===q.actor),b=d.menuBodies.find(y=>y.t===q.t&&y.actor===q.actor);
  if(!m||!b||q.reason==='eligible'||!m.actualMatch||m.need!=='understanding'||m.trace.selected!==0||m.trace.sequence===0||m.trace.freeHand===0||!bodyAllows(b.body,b.lifecycle)){inc(counts,'native-priority-or-existing-support');continue;}
  const sc=q.scope,base=m.trace.choices[0],v=m.view;
  if(!contact.has(base.action?.type)){inc(counts,'not-optional-contact');continue;}
  const baseObject=v.objects.find(x=>x.id===base.action.targetId&&x.scene===sc.scene),baseCue=cue(baseObject);
  const prior=d.contacts.filter(x=>x.actorId===q.actor&&x.endTick<q.t).map(x=>attest(q.actor,x)).filter(r=>same(sc,r));
  if(baseCue&&prior.some(r=>r.cue===baseCue&&r.motor===base.action.type&&['custody-acquired','material-detached'].includes(r.effect))){inc(counts,'preserve-known-base');continue;}
  const earlier=memory.filter(x=>same(sc,x)&&x.t<q.t&&q.t-x.t<=3600);
  if(!earlier.length){inc(counts,'no-current-recognized-peer-trial');continue;}
  // Prior attempts are keyed to visible prior identity/cue, not guessed.
  const attempts=d.decisions.filter(x=>x.actor===q.actor&&x.epoch===sc.epoch&&x.t<q.t&&motors.has(x.action?.type)).map(x=>{
   const menu=d.menus.find(y=>y.t===x.t&&y.view.actor===q.actor&&y.view.scene===sc.scene);
   if(!menu)return null;const o=menu.view.objects.find(y=>y.id===x.action.targetId&&y.scene===sc.scene);return {motor:x.action.type,target:x.action.targetId,cue:cue(o)};
  }).filter(Boolean);
  for(const [index,c] of m.trace.choices.entries()){
   if(index===0||index===m.trace.sequence||index===m.trace.freeHand||!motors.has(c.action?.type)||!v.inventory.includes(c.action.targetId))continue;
   const gap=base.score-c.score,os=v.objects.filter(x=>x.id===c.action.targetId&&x.scene===sc.scene),o=os[0],k=cue(o);
   if(os.length!==1||!k){inc(counts,'no-current-held-identity');continue;}
   const w=earlier.findLast(w=>w.motor===c.action.type&&w.target!==o.id&&w.cue===k);
   if(!w){inc(counts,'no-matching-recognized-cue-motor');continue;}
   if(attempts.some(x=>x.motor===c.action.type&&(x.target===o.id||x.cue===k||x.cue===null))||prior.some(x=>x.motor===c.action.type&&x.cue===k)){inc(counts,'prior-own-motor-on-cue');continue;}
   if(!(gap>0&&gap<1.5)){inc(counts,'not-existing-near-tie');continue;}
   inc(counts,'eligible-candidate-only');options.push({scope:sc,t:q.t,at:m.at,base:base.action,choice:c.action,index,gap,source:o.id,cue:k,witness:w,authority:false});
  }
 }
 out.push({seed:d.site.ecologySeed,arm:d.phenotypeArm,recognized:memory.length,counts,options});
}
const result={checks,analysisOnly:true,authority:false,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,arm:x.arm,recognized:x.recognized,counts:x.counts,options:x.options.length}))}));
