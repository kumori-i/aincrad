import fs from 'node:fs';import a from 'node:assert/strict';
import {extractSegments} from './motion-segments.mjs';import {ownMotionProof} from './own-motion-proof.mjs';
import {readGeometry} from './motion-memory.mjs';import {reconsider} from './deferred-recognition.mjs';
import {validateNativeEvidence} from './native-evidence.mjs';import {classifyNativeOutcome} from './native-counterevidence.mjs';import {cue} from './peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),sites=[];
for(const i of read('panel.json').keys()){
 const j=read('shadow-'+i+'.json'),rows=[];
 for(const h of j.hypotheses){
  const q=h.q,seg=h.segment;
  if(!seg||h.prediction.label!==null||h.prediction.reason!=='insufficient-own-classes'||j.accepted.some(r=>r.actor===q.observer&&r.cue===q.appearance&&r.at<=q.at))continue;
  // Keep only exact own experience; never use a peer receipt in reconsider().
  const own=extractSegments(j.frames.filter(f=>f.actor===q.observer),'ownMotor').segments.flatMap(s=>{
   const pairs=j.contacts.filter(c=>c.actorId===q.observer).map(c=>ownMotionProof(s,c)).filter(Boolean);
   if(pairs.length!==1)return [];
   const p=pairs[0],v=readGeometry(s.samples);if(!v)return [];
   return [{observer:s.observer,epoch:s.epoch,scene:s.scene,end:s.end,event:p.event,label:p.command,vector:v}];
  });
  const positive=j.accepted.find(r=>r.actor===q.observer&&r.cue===q.appearance&&r.at>q.at);
  const priorSceneExit=j.frames.find(f=>f.actor===q.observer&&f.t>q.t&&(f.epoch!==q.epoch||f.scene!==q.scene))?.t??Infinity;
  const firstPositiveTick=positive?.t??Infinity;
  const until=Math.min(q.t+3600,firstPositiveTick-1,priorSceneExit-1);
  const nowList=[q.t+1,...own.map(x=>x.end+1).filter(t=>t>q.t+1&&t<=until)].sort((a,b)=>a-b);
  let found=null;
  for(const now of nowList){
   if(now>until)continue;
   const result=reconsider(seg,own,now);if(result.label!==null){
    // Exact proven contrary result on same cue/verb prevents tentative retention.
    // Only completed own receipts available strictly before formation.
    const contrary=j.contacts.filter(c=>c.actorId===q.observer&&c.endTick<now&&c.end.scene===q.scene&&c.end.epoch===q.epoch).map(c=>classifyNativeOutcome(c.actorId,c)).filter(p=>p.ok&&p.kind==='unchanged'&&cue(p.evidence.sourceBefore)===q.appearance&&p.request.type===result.label);
    found={...result,priorContrary:contrary.length};break;
   }
  }
  const truth=j.contacts.filter(c=>c.actorId===q.peer&&c.request.targetId===q.source&&c.endTick>q.t-15&&c.endTick<=q.t).map(c=>validateNativeEvidence(c.actorId,c)).filter(x=>x.ok&&x.successor===h.body.body.id);
  a.equal(truth.length,1);
  if(found){a.ok(found.ownEnd<found.formedAt);a.ok(found.formedAt<=until);a.equal(found.label,truth[0].request.type);}
  rows.push({actor:q.observer,source:q.source,observedTick:q.t,truth:truth[0].request.type,firstPositiveTick:positive?.t??null,found});
 }
 sites.push({i,rows});
}
const summary={sites,total:sites.flatMap(x=>x.rows).length,recognized:sites.flatMap(x=>x.rows).filter(x=>x.found).length,retentionPossible:sites.flatMap(x=>x.rows).filter(x=>x.found&&x.found.priorContrary===0).length};
fs.writeFileSync('deferred-summary.json',JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
