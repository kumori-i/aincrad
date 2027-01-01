import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './fresh/native-prediction-port.mjs';import {validatePaidReceipt} from './fresh/paid-receipt.mjs';import {cue,distance} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),norm=z=>structuredClone(z).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n;});
const s=read('../native-directed-live/fresh/seeded-directed-active-1.json'),j=read('fresh/seeded-lineage-1.json');let checks=0;const parity={};a.deepEqual(Object.keys(j).filter(k=>!['lineageReceipts','lineageOrigins','lineageWindows'].includes(k)).sort(),Object.keys(s).sort());checks++;
for(const f of Object.keys(s)){const x=f==='final'?norm(s[f]):s[f],y=f==='final'?norm(j[f]):j[f];a.deepEqual(y,x,f);checks++;parity[f]=hash(x);}
const unique=(v,id)=>{const xs=v.objects.filter(x=>x.id===id);return xs.length===1?xs[0]:null;},sameObject=(x,y)=>x&&y&&x.id===y.id&&x.scene===y.scene&&cue(x)&&cue(x)===cue(y)&&x.count===y.count&&x.motion==='still'&&y.motion==='still'&&distance(x.position,y.position)<1e-8;
const fail=reason=>({ok:false,reason}),counts={},qualified=[],unknown=[];
function releaseProof(c,origin){
 const v=validatePaidReceipt(origin.actor,c);if(!v.ok)return v;
 const x=unique(c.start,origin.output),y=unique(c.end,origin.output);
 if(v.req.type!=='release'||v.req.targetId!==origin.output||v.token.session!==origin.session||v.token.epoch!==origin.epoch||c.start.scene!==origin.scene||v.r.ok!==true||!c.start.inventory.includes(origin.output)||c.end.inventory.includes(origin.output)||!x||!y||cue(x)!==origin.outputCue||cue(y)!==origin.outputCue||x.count!==y.count)return fail('release-observation-or-custody');
 return {ok:true,token:v.token,clock:v.clock,loose:y};
}
function sampleProof(c,origin){
 const v=validatePaidReceipt(origin.actor,c);if(!v.ok)return v;
 const o=unique(c.start,origin.output),id=v.r.ingestionId;
 if(v.req.type!=='sample'||v.req.targetId!==origin.output||v.token.session!==origin.session||v.token.epoch!==origin.epoch||c.start.scene!==origin.scene||v.r.ok!==true||!c.start.inventory.includes(origin.output)||!o||cue(o)!==origin.outputCue||typeof id!=='string'||!id||c.liveExperiment.ingestionId!==id||c.liveEvent.details.result.ingestionId!==id)return fail('sample-ingestion-or-custody');
 return {ok:true,clock:v.clock,token:v.token,ingestion:id};
}
for(const w of j.lineageWindows){
 const o=w.origin,originContact=j.contacts.find(c=>c.actorId===o.actor&&c.completion.token.epoch===o.epoch&&c.completion.token.session===o.session&&c.completion.eventId===o.event),p=originContact&&attest(o.actor,originContact);
 const reject=reason=>{counts[reason]=(counts[reason]??0)+1;unknown.push({actor:o.actor,source:o.source,output:o.output,origin:o.event,release:w.releaseEvent,reason});};
 if(!p||p.effect!=='material-detached'||p.target!==o.source||p.cue!==o.sourceCue||p.motor!==o.motor||p.at!==o.at||originContact.completion.result.materialId!==o.output||!originContact.end.inventory.includes(o.output)||cue(unique(originContact.end,o.output))!==o.outputCue){reject('origin-unqualified');continue;}
 const r=j.lineageReceipts.find(c=>c.actorId===o.actor&&c.completion.token.epoch===o.epoch&&c.completion.eventId===w.releaseEvent),rp=r&&releaseProof(r,o);if(!rp?.ok){reject(rp?.reason??'release-missing');continue;}
 if(!w.graspDispatch){reject('no-later-own-regrasp');continue;}
 const g=j.contacts.find(c=>c.actorId===o.actor&&same(c.completion.token,w.graspDispatch.token)),gp=g&&attest(o.actor,g);
 if(!g||!gp||gp.effect!=='custody-acquired'||gp.target!==o.output||gp.cue!==o.outputCue||g.t!==w.graspDispatch.t||!same(g.start,w.graspDispatch.view)||g.start.inventory.includes(o.output)||!g.end.inventory.includes(o.output)){reject('grasp-unqualified');continue;}
 if(!w.samples.length||w.samples[0].t-r.endTick>15||g.t-w.samples.at(-1).t>15||w.samples[0].t<r.endTick||w.samples.at(-1).t>g.t){reject('incomplete-loose-boundary');continue;}
 let valid=true,prev=null;for(const v of w.samples){if(v.actor!==o.actor||v.epoch!==o.epoch||v.scene!==o.scene||!v.awake||v.held||!sameObject(v.object,rp.loose)||prev!==null&&v.t-prev!==15){valid=false;break;}prev=v.t;}
 if(!valid||!sameObject(unique(g.start,o.output),rp.loose)){reject('loose-visibility-or-appearance-gap');continue;}
 const nextRelease=j.lineageReceipts.filter(c=>c.actorId===o.actor&&c.completion.token.epoch===o.epoch&&c.request.type==='release'&&c.request.targetId===o.output&&c.t>g.endTick).sort((a,b)=>a.t-b.t)[0];
 const sample=j.lineageReceipts.filter(c=>c.actorId===o.actor&&c.completion.token.epoch===o.epoch&&c.request.type==='sample'&&c.request.targetId===o.output&&c.t>g.endTick&&(!nextRelease||c.t<nextRelease.t)).sort((a,b)=>a.t-b.t)[0],sp=sample&&sampleProof(sample,o);
 if(!sp?.ok){reject(sp?.reason??'sample-missing');continue;}
 const feedback=j.chainReceipts.filter(x=>x.record.actor===o.actor&&x.record.epoch===o.epoch&&x.record.session===o.session&&x.record.firstEvent===gp.event&&x.record.secondEvent===sample.completion.eventId&&x.record.ingestionId===sp.ingestion&&x.record.outputTarget===o.output&&x.record.sampledAt===sp.clock.endedAt);
 const retained=feedback.filter(x=>{const b=j.final.find(n=>n.id===o.actor&&n.epoch===o.epoch)?.physiology.feedback.find(f=>f.provenance==='sampled'&&f.id===x.record.feedbackId&&f.ingestionId===sp.ingestion&&f.actionId===x.record.secondEvent&&f.objectId===o.output&&f.effect===x.record.effect&&f.at===x.record.recognizedAt);return !!b;});
 if(!retained.length){reject('no-matched-retained-sampled-feedback');continue;}
 checks+=4;qualified.push({origin:o,release:{event:w.releaseEvent,t:r.t,end:r.endTick,paid:rp.clock.paidSeconds},samples:w.samples.length,regrasp:{event:gp.event,t:g.t,end:g.endTick,paid:gp.paid},sample:{event:sample.completion.eventId,t:sample.t,end:sample.endTick,ingestion:sp.ingestion,paid:sp.clock.paidSeconds},feedback:retained.map(x=>x.record),provenance:'own-origin-with-sampled-visible-interruption',uninterrupted:false});
}
const out={checks,exactFields:Object.keys(parity).length,parityHash:hash(parity),origins:j.lineageOrigins.length,releaseSampleReceipts:j.lineageReceipts.length,windows:j.lineageWindows.length,qualified,unknown,counts};
fs.writeFileSync('lineage-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,unknown:unknown.length},null,2));
