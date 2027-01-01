import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './fresh/native-prediction-port.mjs';import {cue} from './fresh/peer-cue.mjs';
const panel=JSON.parse(fs.readFileSync('seeded-panel.json')),key=x=>JSON.stringify(x),inc=(o,k)=>o[k]=(o[k]??0)+1,carcass='["still furry body","brown and dark red","fur and exposed soft tissue"]',flesh='["irregular","dark red","soft and fibrous"]',results=[];let checks=0;
for(let i=0;i<panel.length;i++){
 const path='fresh/seeded-admission-withheld-'+i+'.json';if(!fs.existsSync(path)){results.push({i,status:'pending'});continue;}
 const j=JSON.parse(fs.readFileSync(path)),counts={},links=[],unknown=[],actors=[];
 const rows=new Map();for(const x of j.rows){const k=key(x.row.token);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(x);}
 const samples=new Map();for(const rs of rows.values()){
  const finish=rs.find(x=>x.row.kind==='completion'&&x.row.request?.type==='sample'),d=rs.find(x=>x.row.kind==='dispatch-return'),b=rs.find(x=>x.row.kind==='request');
  if(!finish||!d||!b||d.row.admitted!==true||d.row.threw!==false||finish.row.result?.ok!==true||!finish.row.result.ingestionId||!(finish.row.result.durationSeconds>0)||finish.row.link!=='exact-active-or-synchronous-request'||d.row.normalizedRequest?.targetId!==finish.row.request.targetId||!(b.row.recordSequence<d.row.recordSequence&&d.row.recordSequence<finish.row.recordSequence))continue;
  const r=finish.row;samples.set(key([finish.actorId,r.token.session,r.token.epoch,r.eventId]),{t:finish.t,actor:finish.actorId,session:r.token.session,epoch:r.token.epoch,event:r.eventId,target:r.request.targetId,at:r.end.at,ingestion:r.result.ingestionId});
 }
 for(const x of j.chainReceipts){
  const r=x.record,c=j.contacts.find(c=>c.actorId===r.actor&&c.completion.token.epoch===r.epoch&&c.completion.eventId===r.firstEvent),p=c&&attest(r.actor,c),s=samples.get(key([r.actor,r.session,r.epoch,r.secondEvent])),f=j.final.find(n=>n.id===r.actor&&n.epoch===r.epoch)?.physiology.feedback.find(z=>z.provenance==='sampled'&&z.id===r.feedbackId&&z.ingestionId===r.ingestionId&&z.actionId===r.secondEvent&&z.objectId===r.outputTarget&&z.effect===r.effect&&z.at===r.recognizedAt);
  const good=p&&p.target===r.sourceTarget&&p.cue===r.sourceCue&&p.motor===r.firstMotor&&p.at===r.acquiredAt&&['material-detached','custody-acquired'].includes(p.effect)&&s&&s.target===r.outputTarget&&s.ingestion===r.ingestionId&&s.at===r.sampledAt&&f;
  if(!good){unknown.push({actor:r.actor,first:r.firstEvent,second:r.secondEvent,feedback:r.feedbackId,proof:!!p,sample:!!s,feedbackMatch:!!f});continue;}
  const acqDecision=j.decisions.find(d=>d.actor===r.actor&&d.t===c.t),sampleDecision=j.decisions.find(d=>d.actor===r.actor&&d.action.type==='sample'&&d.action.targetId===r.outputTarget&&d.t<s.t&&d.at<r.sampledAt&&r.sampledAt-d.at<=3.5+1e-6);
  a(acqDecision);a.equal(acqDecision.action.targetId,r.sourceTarget);a.equal(acqDecision.action.type,r.firstMotor);checks+=3;
  inc(counts,r.effect);if(r.sourceCue===carcass&&r.outputCue===flesh)inc(counts,'carcass:'+r.effect);
  links.push({...r,acqDecision,sampleDecision:sampleDecision??null,paidAcquisition:p.paid,physical:p.effect});
 }
 for(const n of j.final){
  const own=links.filter(r=>r.actor===n.id&&r.epoch===n.epoch&&r.sourceCue===carcass&&r.outputCue===flesh&&r.effect==='sustained'&&r.hunger==='easing'&&r.energy==='easing'),first=own[0]??null;
  if(!first){actors.push({actor:n.id,first:null});continue;}
  const technique=n.discovery.techniques.find(t=>t.sourceId===first.sourceTarget&&t.effect==='sustained'&&t.at===first.recognizedAt&&t.steps[0].type===first.firstMotor&&t.steps[1].type==='sample');
  const laterFood=j.decisions.filter(d=>d.actor===n.id&&d.epoch===n.epoch&&d.at>first.recognizedAt&&d.need==='food'&&d.action.targetId===first.sourceTarget&&d.action.type===first.firstMotor);
  const later=laterFood.map(d=>{
   const c=j.contacts.find(c=>c.actorId===n.id&&c.t===d.t),p=c&&attest(n.id,c),output=c?.completion.result.materialId,sample=j.decisions.find(z=>z.actor===n.id&&z.at>d.at&&z.need==='food'&&z.action.type==='sample'&&z.action.targetId===output),feedback=own.filter(r=>r.firstEvent===c?.completion.eventId&&r.outputTarget===output);
   return {decision:d,physical:p?.effect??'unknown',output:output??null,sample:sample??null,confirmedLaterRelief:feedback.map(r=>({ingestion:r.ingestionId,recognized:r.recognizedAt,feedbackId:r.feedbackId}))};
  });
  actors.push({actor:n.id,first,technique:technique??null,later});
 }
 results.push({i,status:'observed',counts,links,unknown,actors,final:j.bodySamples.filter(b=>b.t===480*60).map(b=>({actor:b.actor,body:b.body}))});
}
const out={checks,results};fs.writeFileSync('food-discovery-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,results:results.map(r=>({...r,links:r.links?.length,unknown:r.unknown?.length,actors:r.actors?.map(x=>({actor:x.actor,first:x.first?{source:x.first.sourceTarget,need:x.first.acqDecision.need,acquired:x.first.acquiredAt,recognized:x.first.recognizedAt}:null,technique:x.technique?.id,later:x.later}))}))},null,2));
