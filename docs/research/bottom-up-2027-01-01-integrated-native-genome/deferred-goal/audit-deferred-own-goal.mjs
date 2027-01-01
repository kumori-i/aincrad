import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createDeferredOwnGoalMemory} from './deferred-own-goal.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {attest} from './native-prediction-port.mjs';import {cue} from './peer-cue.mjs';
const key=JSON.stringify,inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const currentNeeds=b=>['hunger','energy','thirst'].filter(k=>({hunger:['peckish','hungry','ravenous','faint with hunger'],energy:['waning','low','depleted'],thirst:['dry mouth','thirsty','parched','desperate thirst']})[k].includes(b?.[k]));
const changed=new Set(['sample','release','grasp','pull','strike','catch']);
const out=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),counts={},formations=[],interruptions=[],opportunities=[],models=new Map(),activeScopes=new Map();
 const decisions=new Map(d.goalSnapshots.filter(x=>x.phase==='decision').map(x=>[x.actor+':'+x.t,x]));
 const bodies=new Map(d.menuBodies.map(x=>[x.actor+':'+x.t,x]));
 function get(s){
  const k=key(s),old=activeScopes.get(s.actor);
  if(old&&old!==k){models.get(old)?.model.close();models.delete(old);}
  activeScopes.set(s.actor,k);
  if(!models.has(k)){let fp=null,op=null;const model=createDeferredOwnGoalMemory(s,(a,x)=>a===s.actor&&x===fp?x:null,(a,x)=>a===s.actor&&x===op?x:null);
   models.set(k,{model,form(x,rows){fp=x;try{return model.form(x,rows)}finally{fp=null}},observe(x){op=x;try{return model.observe(x)}finally{op=null}}});
  }return models.get(k);
 }
 const chainPrior=(s,t)=>d.chainReceipts.filter(x=>x.t<t&&x.record.actor===s.actor&&x.record.session===s.session&&x.record.epoch===s.epoch&&x.record.scene===s.scene).map(x=>x.record);
 const events=[...d.menus.map(x=>({kind:'menu',t:x.t,x,actor:x.view.actor})),...d.goalSnapshots.map(x=>({kind:x.phase,t:x.t,x,actor:x.actor}))];
 const order={menu:0,decision:1,completion:2};events.sort((a,b)=>a.t-b.t||order[a.kind]-order[b.kind]);
 for(const {kind,t,x,actor} of events){
  const epoch=kind==='menu'?x.view.epoch:x.epoch,scene=kind==='menu'?x.view.scene:x.scene;
  const token=kind==='completion'?x.receipt?.token:d.rows.findLast(y=>y.actorId===actor&&y.t<=t)?.row.token;
  if(!token||token.epoch!==epoch){inc(counts,'scope-uncertain');continue;}
  const s={actor,session:token.session,epoch,scene},slot=get(s),chains=chainPrior(s,t);
  if(kind==='completion'){
   const c=d.contacts.find(c=>c.actorId===actor&&c.endTick===t&&c.completion.eventId===x.receipt?.eventId&&c.completion.token.session===s.session&&c.completion.token.epoch===s.epoch);
   // Actual paid acquisition plus the native individually learned run has
   // advanced to sample of its held result. No goal formed by assertion.
   if(c&&x.run&&x.technique){
    const p=classifyTypedOutcome(actor,c),output=p.ok&&(p.effect==='material-detached'?p.evidence.successor:p.effect==='custody-acquired'?p.evidence.sourceAfter:null);
    const step=x.technique.steps?.[x.run.cursor];
    if(output?.id&&x.inventory.includes(output.id)&&x.run.materialId===output.id&&step?.type==='sample'){
     const dec=decisions.get(actor+':'+c.t);
     const r={...s,target:output.id,cue:cue(output),source:c.request.targetId,sourceCue:cue(p.evidence.sourceBefore),motor:c.request.type,techniqueId:x.run.techniqueId,startedAt:x.run.startedAt,event:p.eventId,t,at:p.clock.endedAt,paid:p.clock.paidSeconds,held:true,nextMotor:'sample',needs:currentNeeds(dec?.body)};
     const z=slot.form(r,chains);
     inc(counts,z?'formed':'formation-insufficient');if(z){eq(z.originEvent,p.eventId);formations.push(z);}
    }
   }
   const req=d.rows.find(y=>y.actorId===actor&&y.row.kind==='request'&&key(y.row.token)===key(token)),dispatch=d.rows.find(y=>y.actorId===actor&&y.row.kind==='dispatch-return'&&key(y.row.token)===key(token)),dec=req?decisions.get(actor+':'+req.t):null;
   const paid=!!(dispatch?.row.admitted&&!dispatch.row.threw&&x.receipt?.result?.durationSeconds>0);
   const changedTarget=changed.has(x.action?.type)?x.action.targetId:null;
   for(const z of slot.observe({...s,t,at:x.at,held:x.inventory,need:dec?.need??null,event:x.receipt?.eventId,paid,changedTarget})) {inc(counts,z.phase);if(z.phase==='suspended')interruptions.push({scope:s,...z});}
  }else if(kind==='decision'){
   for(const z of slot.observe({...s,t,at:x.at,held:x.inventory,need:x.need,paid:false,changedTarget:changed.has(x.action?.type)?x.action.targetId:null}))inc(counts,z.phase);
  }else{
   const b=bodies.get(actor+':'+t),dec=decisions.get(actor+':'+t);
   if(!b||!dec||!x.actualMatch||x.need!=='understanding'||!slot.model.inspect().some(g=>g.phase==='suspended'))continue;
   const existing=[...d.proposals,...d.agencyOffers,...d.capacityOffers,...d.preparedOffers].some(y=>y.actor===actor&&y.t===t);
   const own=d.contacts.filter(c=>c.actorId===actor&&c.endTick<t).map(c=>attest(actor,c)).filter(r=>r&&r.session===s.session&&r.epoch===s.epoch&&r.scene===s.scene);
   const q={...s,t,at:x.at,held:x.view.inventory,objects:x.view.objects.map(o=>({id:o.id,cue:cue(o)})),body:b.body,lifecycle:b.lifecycle,trace:x.trace,nativeRunActive:!!dec.run};
   const r=slot.model.query(q,chains,existing,own);eq(r.authority,false);inc(counts,'query:'+r.reason);if(r.reason==='eligible-deferred-purpose'){ok(r.goal.interruptions.some(z=>z.t<t));opportunities.push({q,result:r});}
  }
 }
 out.push({seed:d.site.ecologySeed,arm:d.needArm,counts,formations,interruptions,opportunities,finalHash:createHash('sha256').update(key([...models].map(([k,v])=>({k,goals:v.model.inspect()})))).digest('hex')});
 console.log(JSON.stringify({seed:d.site.ecologySeed,arm:d.needArm,counts,formations:formations.length,interruptions:interruptions.length,opportunities:opportunities.length}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
