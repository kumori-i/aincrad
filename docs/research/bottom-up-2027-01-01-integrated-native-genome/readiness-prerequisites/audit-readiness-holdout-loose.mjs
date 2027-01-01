import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2])),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(key(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1;
a.equal(j.seconds,960);a.ok([74196,74197,74200].includes(j.site.ecologySeed));a.equal(j.proofDiagnostics.length,0);let checks=3;
const counts={},origins=[],grasps=[],samples=new Map(),groups=new Map(),bodyProofs=[];
for(const c of j.contacts){
 const r=c.completion?.result;
 if(r?.code==='piece_displaced'){
  inc(counts,'native-loose-release');const p=classifyTypedOutcome(c.actorId,c);
  if(!p.ok||p.effect!=='material-detached'||p.request.type!=='strike'||r.materialId!==undefined||p.successor!==r.resultObjectId||c.start.inventory.includes(p.successor)||c.end.inventory.includes(p.successor)||key(c.start.inventory)!==key(c.end.inventory)||!p.evidence.successor||!cue(p.evidence.successor)){inc(counts,'unqualified-loose-proof');continue;}
  const o={actor:p.actor,session:p.token.session,epoch:p.token.epoch,scene:c.start.scene,sequence:p.token.sequence,event:p.eventId,source:p.request.targetId,sourceCue:cue(p.evidence.sourceBefore),output:p.successor,outputCue:cue(p.evidence.successor),started:p.clock.startedAt,at:p.clock.endedAt,position:p.evidence.successor.position};
  origins.push(o);inc(counts,'visible-unheld-origin');checks++;
 }
 if(r?.code==='object_held'){const p=classifyTypedOutcome(c.actorId,c);if(p.ok&&p.effect==='custody-acquired')grasps.push({p,c});}
}
for(const x of j.rows){const k=key(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
for(const rows of groups.values()){
 const req=rows.filter(x=>x.row.kind==='request'),disp=rows.filter(x=>x.row.kind==='dispatch-return'),cs=rows.filter(x=>x.row.kind==='completion'&&x.row.request?.type==='sample');
 if(req.length!==1||disp.length!==1||cs.length!==1)continue;
 const b=req[0].row,d=disp[0].row,c=cs[0].row,t=c.token,r=c.result;
 if(!rows.every(x=>x.actorId===t.actor)||d.admitted!==true||d.threw!==false||c.link!=='exact-active-or-synchronous-request'||r?.ok!==true||r.code!=='SWALLOWED'||!r.ingestionId||!(r.durationSeconds>0&&r.durationSeconds<=c.end.at-b.start.at+1e-8)||!(b.recordSequence<d.recordSequence&&d.recordSequence<c.recordSequence)||key(d.normalizedRequest)!==key(c.request)||b.start.scene!==c.end.scene||b.start.epoch!==t.epoch||c.end.epoch!==t.epoch)continue;
 samples.set(key([t.actor,t.session,t.epoch,c.eventId]),{target:c.request.targetId,at:c.end.at,scene:c.end.scene,ingestion:r.ingestionId});
}
for(const x of j.chainReceipts){const r=x.record;if(r.firstMotor!=='grasp')continue;
 const g=grasps.find(g=>g.p.actor===r.actor&&g.p.token.session===r.session&&g.p.token.epoch===r.epoch&&g.p.eventId===r.firstEvent&&g.p.heldTarget===r.outputTarget&&g.p.clock.endedAt===r.acquiredAt&&r.sourceTarget===r.outputTarget);
 const s=samples.get(key([r.actor,r.session,r.epoch,r.secondEvent]));
 if(!g||!s||s.target!==r.outputTarget||s.at!==r.sampledAt||s.ingestion!==r.ingestionId||s.scene!==r.scene)continue;
 bodyProofs.push({r,g});checks++;
}
const paths=[],recoveries=[];
for(const o of origins){
 const sameScope=(p)=>p.actor===o.actor&&p.token.session===o.session&&p.token.epoch===o.epoch;
 const gs=grasps.filter(({p,c})=>sameScope(p)&&p.heldTarget===o.output&&p.clock.startedAt>o.at&&c.start.scene===o.scene&&cue(p.evidence.sourceBefore)===o.outputCue);
 if(!gs.length){inc(counts,'no-own-grasp');continue;}
 // If a peer or self already manipulated that piece between the release
 // and this grasp, the earlier simple three-stage route is not clean.
 const g=gs[0],between=j.rows.filter(x=>x.row.kind==='completion'&&x.row.result?.ok===true&&x.row.request?.targetId===o.output&&['grasp','release','pull','sample','catch'].includes(x.row.request.type)&&x.row.end.at>o.at&&x.row.end.at<g.p.clock.startedAt);
 if(between.length){inc(counts,'intervening-custody-or-consumption');continue;}
 const record={...o,grasp:{event:g.p.eventId,started:g.p.clock.startedAt,at:g.p.clock.endedAt,scope:g.p.token},delay:g.p.clock.startedAt-o.at};
 // Perception at both endpoints is exact. Additional own menus provide
 // sampled re-observations but never establish uninterrupted visibility.
 record.visibleAgain=j.menus.filter(m=>m.view.actor===o.actor&&m.view.epoch===o.epoch&&m.view.scene===o.scene&&m.at>o.at&&m.at<g.p.clock.startedAt&&m.view.objects.some(x=>x.id===o.output&&cue(x)===o.outputCue)).length;
 recoveries.push(record);inc(counts,'own-grasp-of-loose-successor');
 const effects=bodyProofs.filter(x=>x.r.actor===o.actor&&x.r.session===o.session&&x.r.epoch===o.epoch&&x.r.scene===o.scene&&x.r.firstEvent===g.p.eventId&&x.r.outputTarget===o.output&&x.r.recognizedAt>x.r.sampledAt);
 if(!effects.length){inc(counts,'no-exact-sampled-feedback');continue;}
 const sustained=effects.filter(x=>x.r.effect==='sustained'&&x.r.hunger==='easing'&&x.r.energy==='easing');
 if(!sustained.length){inc(counts,'no-sustained-body-relief');continue;}
 const path={...record,firstSample:sustained[0].r.sampledAt,firstRelief:sustained[0].r.recognizedAt,feedback:sustained.map(x=>({sample:x.r.secondEvent,ingestion:x.r.ingestionId,at:x.r.recognizedAt}))};paths.push(path);inc(counts,'own-three-action-sustained-path');
}
const later=origins.flatMap(o=>{
 const prior=paths.filter(p=>p.actor===o.actor&&p.session===o.session&&p.epoch===o.epoch&&p.scene===o.scene&&p.sourceCue===o.sourceCue&&p.source!==o.source&&p.firstRelief<o.started);
 if(!prior.length)return [];
 return [{actor:o.actor,source:o.source,at:o.started,output:o.output,prior:prior.map(p=>({source:p.source,at:p.firstRelief,output:p.output})),completed:paths.some(p=>p.output===o.output&&p.actor===o.actor)}];
});
counts.laterDifferentSourceAfterOwnRelief=later.length;counts.laterCompletedPaths=later.filter(p=>p.completed).length;
const techniques=j.final.map(n=>({actor:n.id,steps:n.discovery.techniques.map(t=>({source:t.sourceId,steps:t.steps?.map(x=>x.type),effect:t.effect,successes:t.successes}))}));
const result={seed:j.site.ecologySeed,checks,counts,origins,recoveries,paths,later,techniques,hash:hash([origins,paths,later])};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({seed:result.seed,checks,counts,paths,later,techniques},null,2));
