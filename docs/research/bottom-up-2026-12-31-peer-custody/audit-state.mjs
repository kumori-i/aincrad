import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {visibleCustodyTransition} from './visible-custody-transition.mjs';
import {cue} from './peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const panel=['social','fresh','native-holdout','native-prediction-fresh'].flatMap(dir=>read('../'+dir+'/panel.json').map((site,i)=>({dir,i,site})));
const motion=read('peer-custody-results.json'),runs=[];let fixture=null;
for(const {dir,i,site} of panel){
 const j=read('../'+dir+'/shadow-'+i+'.json');assert.deepEqual(j.site,site);
 const stats={},rows=[],groups=Object.groupBy(j.frames,x=>x.actor),previous=motion.runs.find(x=>x.dir===dir&&x.i===i);
 for(const [actor,frames] of Object.entries(groups)){
  const own=j.contacts.filter(c=>c.actorId===actor),detected=new Set(),trueCustody=j.contacts.filter(c=>c.actorId!==actor&&classifyTypedOutcome(c.actorId,c).effect==='custody-acquired');
  inc(stats,'all-peer-certified-custody',trueCustody.length);
  for(let k=1;k<frames.length;k++){
   const a=frames[k-1],b=frames[k],overlaps=own.filter(c=>c.t<=b.t&&c.endTick>a.t).map(c=>c.request.targetId),h=visibleCustodyTransition(a,b,overlaps);
   inc(stats,h.reason);
   if(h.reason!=='visible-custody-transition')continue;
   assert.equal(h.motor,null);
   assert.notEqual(visibleCustodyTransition(a,{...b,grips:null},overlaps).reason,h.reason);
   assert.notEqual(visibleCustodyTransition({...a,objects:[]},b,overlaps).reason,h.reason);
   assert.notEqual(visibleCustodyTransition(a,{...b,t:b.t+15},overlaps).reason,h.reason);
   inc(stats,'ablation-checks',3);
   const candidates=j.contacts.filter(c=>c.actorId===h.peer&&c.request.targetId===h.source&&c.endTick>a.t&&c.endTick<=b.t),c=candidates.length===1?candidates[0]:null;
   const p=c?classifyTypedOutcome(c.actorId,c):{ok:false,reason:'missing-or-ambiguous-contact'};
   const status=p.ok&&p.effect==='custody-acquired'?'certified-custody':p.ok?'wrong-effect':'unverified';
   if(status==='certified-custody')detected.add(c.completion.eventId);
   inc(stats,status);
   const prev=previous.rows.some(x=>x.hypothesis.observer===actor&&x.hypothesis.t===h.t&&x.hypothesis.source===h.source);
   const priorOwn=own.filter(c=>c.endTick<a.t).map(c=>classifyTypedOutcome(actor,c)).some(x=>x.ok&&x.effect==='custody-acquired'&&cue(x.evidence.sourceBefore)===h.cue);
   if(!priorOwn)inc(stats,'before-own-custody-same-cue');
   if(status==='certified-custody'&&!prev)inc(stats,'new-certified-state-observations');
   if(status==='certified-custody'&&!prev&&!priorOwn)inc(stats,'new-before-own-custody');
   rows.push({hypothesis:h,status,priorOwn,priorMotion:prev,truth:c?{event:c.completion.eventId,effect:p.ok?p.effect:p.reason,verb:c.request.type}:null});
   if(!fixture&&status==='certified-custody')fixture={a,b,overlaps};
  }
  inc(stats,'undetected-peer-certified-custody',trueCustody.length-detected.size);
 }
 runs.push({dir,i,inputHash:hash({frames:j.frames,contacts:j.contacts}),stats,rows});
}
const totals={};for(const r of runs)for(const [k,v] of Object.entries(r.stats))inc(totals,k,v);
fs.writeFileSync('state-results.json',JSON.stringify({totals,runs},null,2)+'\n');fs.writeFileSync('state-fixture.json',JSON.stringify(fixture,null,2)+'\n');
console.log(JSON.stringify(totals,null,2));
