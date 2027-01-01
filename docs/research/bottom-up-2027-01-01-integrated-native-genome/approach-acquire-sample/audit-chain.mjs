import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {verifyMove} from './route-proof.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const j=JSON.parse(fs.readFileSync(process.argv[2])),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(key(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1;
a.equal(j.proofDiagnostics.length,0);let checks=1;const counts={},routes=[],proofs=[],samples=new Map(),groups=new Map(),body=[];
for(const m of j.moves){inc(counts,'route-attempts');if(['horizon-censored','not-admitted'].includes(m.outcome?.reason)){a.ok(!m.completion);inc(counts,'route-'+m.outcome.reason);checks++;continue;}const proof=verifyMove(m,DISCOVERY_RULES.reach);a.deepEqual(proof,m.outcome);checks++;
 if(proof.reason!=='reached'){inc(counts,'route-'+proof.reason);continue;}
 const src=m.choice.origin,o=m.entry.view.objects.find(x=>x.id===src.objectId&&x.scene===src.scene);
 if(!o||!cue(o)){inc(counts,'missing-route-cue');continue;}
 routes.push({actor:m.entry.view.actor,epoch:m.entry.view.epoch,session:m.completion.token.session,scene:m.entry.view.scene,at:m.entry.at,arrived:m.completion.end.at,source:src.objectId,cue:cue(o),end:m.end.position,routeEvent:m.completion.eventId,t:m.entry.t});inc(counts,'reached');
}
for(const c of j.contacts){const p=classifyTypedOutcome(c.actorId,c);if(p.ok&&['material-detached','custody-acquired'].includes(p.effect))proofs.push({contact:c,p});}
for(const x of j.rows){const k=key(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
for(const rows of groups.values()){
 const q=rows.filter(x=>x.row.kind==='request'),d=rows.filter(x=>x.row.kind==='dispatch-return'),c=rows.filter(x=>x.row.kind==='completion'&&x.row.request?.type==='sample');if(q.length!==1||d.length!==1||c.length!==1)continue;
 const b=q[0].row,r=d[0].row,e=c[0].row,t=e.token;
 if(!rows.every(x=>x.actorId===t.actor)||r.admitted!==true||r.threw!==false||e.link!=='exact-active-or-synchronous-request'||e.result?.ok!==true||e.result?.code!=='SWALLOWED'||!e.result.ingestionId||!(e.result.durationSeconds>0&&e.result.durationSeconds<=e.end.at-b.start.at+1e-8)||!(b.recordSequence<r.recordSequence&&r.recordSequence<e.recordSequence)||key(r.normalizedRequest)!==key(e.request)||b.start.scene!==e.end.scene||b.start.epoch!==t.epoch||e.end.epoch!==t.epoch)continue;
 samples.set(key([t.actor,t.session,t.epoch,e.eventId]),{scene:e.end.scene,at:e.end.at,object:e.request.targetId,ingestion:e.result.ingestionId});
}
for(const z of j.chainReceipts){const r=z.record;if(r.effect!=='sustained'||r.hunger!=='easing'||r.energy!=='easing')continue;inc(counts,'actual-sustained');
 const p=proofs.find(x=>x.p.actor===r.actor&&x.p.token.session===r.session&&x.p.token.epoch===r.epoch&&x.p.eventId===r.firstEvent&&x.p.request.targetId===r.sourceTarget&&x.p.request.type===r.firstMotor&&x.p.clock.endedAt===r.acquiredAt&&cue(x.p.evidence.sourceBefore)===r.sourceCue);
 const s=samples.get(key([r.actor,r.session,r.epoch,r.secondEvent]));
 if(!p||!s||s.scene!==r.scene||s.at!==r.sampledAt||s.object!==r.outputTarget||s.ingestion!==r.ingestionId){inc(counts,'unlinked-body-effect');continue;}
 body.push({r,p:p.p,contact:p.contact});checks++;
}
const paths=[],seen=new Set();
for(const {r,p,contact} of body){
 const candidates=routes.filter(v=>v.actor===r.actor&&v.session===r.session&&v.epoch===r.epoch&&v.scene===r.scene&&v.source===r.sourceTarget&&v.cue===r.sourceCue&&v.arrived<contact.start.elapsed&&contact.start.elapsed-v.arrived<=30&&Math.hypot(v.end.x-contact.start.position.x,v.end.y-contact.start.position.y)<=DISCOVERY_RULES.reach&&!j.decisions.some(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.at>v.arrived&&d.at<contact.start.elapsed&&['move','swim','climb'].includes(d.action.type)));
 if(!candidates.length){inc(counts,'no-reached-source-before-acquisition');continue;}
 const v=candidates.at(-1),k=key([r.actor,r.epoch,r.firstEvent]);if(seen.has(k)){inc(counts,'repeated-ingestion-same-acquisition');continue;}seen.add(k);
 const priorBody=body.filter(x=>x.r.actor===r.actor&&x.r.session===r.session&&x.r.epoch===r.epoch&&x.r.scene===r.scene&&x.r.sourceCue===r.sourceCue&&x.r.firstMotor===r.firstMotor&&x.r.sourceTarget!==r.sourceTarget&&x.r.recognizedAt<v.at).map(x=>({source:x.r.sourceTarget,first:x.r.firstEvent,recognized:x.r.recognizedAt}));
 const priorRoute=routes.filter(x=>x.actor===v.actor&&x.session===v.session&&x.epoch===v.epoch&&x.scene===v.scene&&x.cue===v.cue&&x.source!==v.source&&x.arrived<v.at).map(x=>({source:x.source,arrived:x.arrived,routeEvent:x.routeEvent}));
 paths.push({actor:r.actor,route:v,acquisition:{event:r.firstEvent,motor:r.firstMotor,source:r.sourceTarget,at:r.acquiredAt},sample:{event:r.secondEvent,output:r.outputTarget,at:r.sampledAt},feedback:r.recognizedAt,priorBody,priorRoute});
 inc(counts,'three-stage-path');if(priorBody.length&&priorRoute.length)inc(counts,'both-prior-skill-evidence');
}
const result={checks,seed:j.site.ecologySeed,seconds:j.seconds,counts,paths,routeHash:hash(routes)};fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:j.site.ecologySeed,counts},null,2));
