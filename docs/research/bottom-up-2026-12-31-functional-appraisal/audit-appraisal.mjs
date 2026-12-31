import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createFunctionalAppraisal,APPRAISAL_RULES} from './functional-appraisal.mjs';import {attest,outcomes} from '../native-long-life/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),channels=Object.keys(APPRAISAL_RULES.halfLives),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,scope=x=>({actor:x.actor,session:x.session,epoch:x.epoch,scene:x.scene});
const paths=[
 ...['unified-active','unified-shadow'].map(mode=>({cohort:'long-site0',mode,path:'../native-long-life/unified-'+mode+'-0.json'})),
 ...['unified-active','unified-shadow'].map(mode=>({cohort:'enriched-site1',mode,path:'../native-opportunity-enriched/unified-'+mode+'-1.json'})),
 ...[0,1].map(i=>({cohort:'sparse-site'+i,mode:'unified-shadow',path:'../native-unified/unified-unified-shadow-'+i+'.json'})),
 ...['apple','berry'].map(law=>({cohort:'body-variant-'+law,mode:'unified-shadow',path:'../native-body-variation/'+law+'-law/unified-unified-shadow-0.json'}))
];const agency=read('../native-agency-displacement/agency-results.json');let checks=0;const runs=[];
for(const p of paths){
 const j=read(p.path),observed=agency.runs.find(r=>r.cohort===p.cohort&&r.mode===p.mode),events=[],stats={},scopeMap=new Map(),contact=new Map(j.contacts.map(c=>[JSON.stringify(c.completion.token),c]));
 a.equal(j.proofDiagnostics.length,0);checks++;
 for(const f of j.forecasts){
  const c=contact.get(JSON.stringify(f.token)),r=c?attest(f.actorId,c):null;
  if(!r){inc(stats,'unknown-forecast');continue;}
  a.equal(r.startedAt,f.query.at);a.equal(r.target,f.query.target);a.equal(r.actor,f.query.actor);a(r.at>f.query.at);checks+=4;
  const k=outcomes.indexOf(r.effect),p0=f.prediction.hierarchical.probabilities[k];a(k>=0&&p0>0&&p0<=1);checks++;
  events.push({...scope(r),at:r.at,channel:'predictionSurprise',identity:'contact:'+r.event,strength:1-p0,proof:{event:r.event,predictionAt:f.query.at,effect:r.effect,probability:p0}});inc(stats,'certified-forecast');
 }
 for(const x of j.chainReceipts){
  const r=x.record;a(r.recognizedAt>r.sampledAt&&r.recognitionEvent>r.secondEvent);checks++;
  const s=scope(r),id='ingestion:'+r.ingestionId,proof={ingestion:r.ingestionId,recognitionEvent:r.recognitionEvent,effect:r.effect,pain:r.pain};
  if(['hunger','thirst','energy'].some(k=>r[k]==='easing'))events.push({...s,at:r.recognizedAt,channel:'bodilyRelief',identity:id,strength:1,proof});
  if(r.effect==='discomfort'||['aching','hurting'].includes(r.pain))events.push({...s,at:r.recognizedAt,channel:'bodilyConcern',identity:id,strength:1,proof});
 }
 if(observed){for(const x of observed.actors)for(const e of x.episodes){
  const before=j.rows.filter(r=>r.actorId===e.actor&&r.row.token?.epoch===e.epoch&&r.t<=e.observedAt),sessions=[...new Set(before.map(r=>r.row.token.session))];
  if(sessions.length!==1){inc(stats,'agency-scope-gap');continue;}
  a(e.actor===x.actor&&e.cause==='unknown'&&e.provenance==='own-observed-discrepancy');checks++;
  events.push({actor:e.actor,session:sessions[0],epoch:e.epoch,scene:e.scene,at:e.observedAt/60,channel:'controlDiscrepancy',identity:'episode:'+e.id,strength:1,proof:{observedAt:e.observedAt,initialNet:e.initialNet,windowHash:e.windowHash}});
 }}
 events.sort((a,b)=>a.at-b.at||a.actor.localeCompare(b.actor)||a.channel.localeCompare(b.channel)||a.identity.localeCompare(b.identity));
 const coexisting=[],peaks={},examples=[],received=[];
 for(const e of events){
  const sc=scope(e),key=JSON.stringify(sc);
  if(!scopeMap.has(key)){const make=()=>createFunctionalAppraisal(sc,(_,e)=>e);scopeMap.set(key,{full:make(),blank:make(),masked:Object.fromEntries(channels.map(k=>[k,make()])),receivedIds:new Set()});}
  const m=scopeMap.get(key),z=m.full.receive(e);
  if(!z){inc(stats,'deduplicated:'+e.channel);continue;}
  received.push({actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene,event:e.identity,at:e.at,channel:e.channel,proof:e.proof,after:z.after});
  inc(stats,'received:'+e.channel);a(z.after[e.channel]>=z.before[e.channel]&&z.after[e.channel]<=1);checks++;
  for(const k of channels){if(k!==e.channel){a.equal(z.after[k],z.before[k]);checks++;}peaks[k]=Math.max(peaks[k]??0,z.after[k]);a.equal(m.blank.inspect(e.at)[k],0);checks++;}
  for(const mask of channels){if(mask!==e.channel)a(m.masked[mask].receive(e));const x=m.masked[mask].inspect(e.at);a.equal(x[mask],0);checks++;for(const k of channels)if(k!==mask){a(Math.abs(x[k]-z.after[k])<1e-12);checks++;}}
  const id=e.identity;if(e.channel==='bodilyConcern'&&m.receivedIds.has('bodilyRelief:'+id)&&z.after.bodilyRelief>0&&z.after.bodilyConcern>0){inc(stats,'own-coexisting-relief-concern');coexisting.push({actor:e.actor,at:e.at,ingestion:id,after:z.after,proof:e.proof});}
  m.receivedIds.add(e.channel+':'+id);
 }
 runs.push({cohort:p.cohort,mode:p.mode,agencyInput:observed?'verified-onsets':'not-audited-omitted',stats,peaks,coexisting,scopeCount:scopeMap.size,eventHash:hash(received),first:received.slice(0,2),last:received.slice(-2)});
}
const out={checks,runs};fs.writeFileSync('appraisal-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,runs:runs.map(({cohort,mode,agencyInput,stats,peaks,coexisting})=>({cohort,mode,agencyInput,stats,peaks,coexisting:coexisting.length,firstCoexistence:coexisting[0]??null}))},null,2));
