// Does the social-guided first personal sample feed a later own bodily
// procedure? Actual native endpoint and own recognized feedback only.
import fs from 'node:fs';import a from 'node:assert/strict';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const [reportPath,output,...paths]=process.argv.slice(2),report=JSON.parse(fs.readFileSync(reportPath)),out=[];
for(const path of paths){
 const d=JSON.parse(fs.readFileSync(path)),p=report.pairs.find(x=>x.seed===d.site.ecologySeed),arm=p?.arm.find(x=>x.arm===d.sampleArm);
 if(!arm)continue;
 for(const gate of arm.results){
  const initial=gate.firstPaid,actor=gate.q.actor;if(!initial){out.push({seed:p.seed,arm:d.sampleArm,actor,reason:'no-paid-sample'});continue;}
  const r=d.chainReceipts.find(x=>x.record.actor===actor&&x.record.ingestionId===initial.ingestion&&x.record.outputTarget===initial.target)?.record??null;
  if(r){eq(r.outputCue,initial.cue);eq(r.sampledAt,initial.sampledAt);}
  const bodyFeedback=initial.feedback.map(x=>({t:x.t,at:x.t/60,effect:x.feedback.effect,hunger:x.feedback.hunger,energy:x.feedback.energy,thirst:x.feedback.thirst}));
  const relief=bodyFeedback.find(x=>x.effect==='sustained'&&x.hunger==='easing'&&x.energy==='easing');
  const later=[];
  if(relief)for(const x of d.chainReceipts.filter(x=>x.record.actor===actor&&x.record.outputCue===initial.cue&&x.record.sampledAt>relief.at&&x.record.effect==='sustained'&&x.record.hunger==='easing'&&x.record.energy==='easing')){
   const z=x.record,done=d.rows.find(y=>y.actorId===actor&&y.row.kind==='completion'&&y.row.eventId===z.secondEvent&&y.row.token.session===z.session&&y.row.token.epoch===z.epoch),req=done?d.rows.find(y=>y.actorId===actor&&y.row.kind==='request'&&JSON.stringify(y.row.token)===JSON.stringify(done.row.token)):null;
   const dec=req?d.decisions.find(y=>y.actor===actor&&y.t===req.t&&y.action?.type==='sample'&&y.action.targetId===z.outputTarget):null;
   const fb=d.authenticBodyFeedback.find(y=>y.actor===actor&&y.authentic&&y.feedback.ingestionId===z.ingestionId&&y.feedback.actionId===z.secondEvent&&y.feedback.effect==='sustained');
   const transfer=d.digestiveTransfers.find(y=>y.event.actorId===actor&&y.event.target===z.outputTarget&&y.event.ingestion?.ingestionId===z.ingestionId&&y.event.portion?.energyKcal>0);
   if(!dec||!done||!done.row.result?.ok||done.row.result.code!=='SWALLOWED'||!fb||!transfer)continue;
   ok(z.sampledAt>initial.sampledAt);later.push({t:dec.t,at:dec.at,need:dec.need,target:z.outputTarget,source:z.sourceTarget,firstMotor:z.firstMotor,ingestion:z.ingestionId,sampledAt:z.sampledAt,recognizedAt:z.recognizedAt,sameOutput:z.outputTarget===initial.target});
  }
  out.push({seed:p.seed,arm:d.sampleArm,actor,initial:{target:initial.target,cue:initial.cue,sampledAt:initial.sampledAt,bodyFeedback,ownChain:r},later,firstFood:later.find(x=>x.need==='food')??null});
 }
}
fs.writeFileSync(output,JSON.stringify({checks,out,authority:false},null,2)+'\n');console.log(JSON.stringify(out.map(x=>({seed:x.seed,arm:x.arm,actor:x.actor,initial:x.initial?.sampledAt,body:x.initial?.bodyFeedback,ownChain:!!x.initial?.ownChain,later:x.later?.length,firstFood:x.firstFood}))));
