import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './fresh/native-prediction-port.mjs';import {cue} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1,s=read('../native-seeded-habitat/fresh/seeded-admission-withheld-0.json'),j=read('fresh/seeded-long-0.json'),cutoff=480*60;
let checks=0;a.equal(j.seconds,960);a.deepEqual(j.site,s.site);a.equal(j.proofDiagnostics.length,0);checks+=3;const prefix={};
for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals']){
 const xs=j[f].filter(x=>(x.endTick??x.t??x.observedAt??x.q?.t)<=cutoff);a.deepEqual(xs,s[f],f);checks++;prefix[f]=hash(xs);
}
a.deepEqual(j.appraisalEvents.filter(e=>e.at<=480+1e-8),s.appraisalEvents);checks++;
for(const p of j.proposals){a.equal(p.selected,0);a.deepEqual(p.actual,p.base.action);checks+=2;}
const chains=j.chainReceipts.map(x=>x.record),counts={},newSources=[],repeatSources=[],lateCarcassMenus=[],actorStats=[];
const carcass='["still furry body","brown and dark red","fur and exposed soft tissue"]';
for(const m of j.menus.filter(m=>m.t>cutoff)){
 const cs=m.view.objects.filter(o=>cue(o)===carcass);if(cs.length){inc(counts,'visible-carcass-menu');lateCarcassMenus.push({t:m.t,actor:m.view.actor,targets:cs.map(o=>o.id),actual:m.actual});}
}
for(const d of j.decisions.filter(x=>x.t>cutoff)){inc(counts,'decision:'+d.action.type);if(d.need==='food')inc(counts,'food:'+d.action.type);}
for(const c of j.contacts.filter(x=>x.t>cutoff)){const p=attest(c.actorId,c);inc(counts,'physical:'+(p?.effect??'unknown'));}
for(const r of chains.filter(r=>r.recognizedAt>480)){
 inc(counts,'body:'+r.effect);if(r.sourceCue===carcass)inc(counts,'carcass:'+r.effect);
 if(r.effect!=='sustained'||r.hunger!=='easing'||r.energy!=='easing'||r.acquiredAt<=480)continue;
 const prior=chains.filter(x=>x.actor===r.actor&&x.epoch===r.epoch&&x.session===r.session&&x.sourceCue===r.sourceCue&&x.firstMotor===r.firstMotor&&x.effect==='sustained'&&x.hunger==='easing'&&x.energy==='easing'&&x.recognizedAt<r.acquiredAt);
 if(!prior.length)continue;
 const c=j.contacts.find(c=>c.actorId===r.actor&&c.completion.eventId===r.firstEvent&&c.completion.token.epoch===r.epoch),p=c&&attest(r.actor,c),d=c&&j.decisions.find(d=>d.actor===r.actor&&d.t===c.t);
 if(!p||!d||p.target!==r.sourceTarget||p.cue!==r.sourceCue||p.motor!==r.firstMotor||p.at!==r.acquiredAt)continue;
 const rec={actor:r.actor,source:r.sourceTarget,cue:r.sourceCue,motor:r.firstMotor,firstEvent:r.firstEvent,acquisition:d,feedback:r.recognizedAt,effect:r.effect,prior:prior.map(x=>({source:x.sourceTarget,first:x.firstEvent,recognized:x.recognizedAt}))};
 if(prior.every(x=>x.sourceTarget!==r.sourceTarget))newSources.push(rec);else repeatSources.push(rec);checks++;
}
for(const n of j.final){const old=s.final.find(x=>x.id===n.id);actorStats.push({actor:n.id,epoch:n.epoch,oldTechniques:old.discovery.techniques,finalTechniques:n.discovery.techniques,finalArchive:j.archiveStats[n.id]?.stats,finalExperimentCount:n.discovery.experiments.length});}
const out={checks,prefixFields:Object.keys(prefix).length+1,prefixHash:hash(prefix),counts,ecologySummary:j.ecologySummary,lateCarcassMenus,newSources,repeatSources,actorStats,final:j.bodySamples.filter(b=>b.t===960*60).map(b=>({actor:b.actor,body:b.body,epoch:b.epoch,lifecycle:b.lifecycle,position:b.position}))};
fs.writeFileSync('seeded-long-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,lateCarcassMenus:lateCarcassMenus.length,newSources:newSources.length,repeatSources:repeatSources.length,actorStats:actorStats.map(x=>({actor:x.actor,oldTechniques:x.oldTechniques.length,finalTechniques:x.finalTechniques.length,finalArchive:x.finalArchive,finalExperimentCount:x.finalExperimentCount}))},null,2));
