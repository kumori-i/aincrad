import fs from 'node:fs';import a from 'node:assert/strict';import {createRadialMemory,radialSegments,radialVector} from './radial-memory.mjs';import {ownMotionProof} from './own-motion-proof.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const path=process.argv[2]??'../native/unified-unified-shadow-0.json',j=read(path),groups=Object.groupBy(j.frames,x=>x.actor),counts={},own=[],peers=[],unqualified=[],rows=[];let checks=0;
for(const fs of Object.values(groups)){for(const channel of ['own','peer']){
 const r=radialSegments(fs,channel);for(const [k,v] of Object.entries(r.rejected))inc(counts,channel+':'+k,v);
 for(const z of r.segments){
  inc(counts,channel+':complete:'+z.source);
  if(channel==='peer'&&z.source!=='local')continue;
  const cs=j.contacts.filter(c=>c.actorId===z.peer&&['grasp','pull','strike'].includes(c.request.type)&&c.t>=z.begin&&c.t<z.first&&c.endTick>z.last&&c.endTick<=z.end&&c.dispatch.admitted&&!c.dispatch.threw&&c.completion.result.durationSeconds>0&&c.liveEvent?.details?.result?.handling?.source==='experienced'&&c.liveEvent.details.result.handling.activeActionSeconds===c.completion.result.durationSeconds&&c.liveExperiment?.actionId===c.completion.eventId);
  if(cs.length!==1){inc(counts,channel+':unqualified-complete');unqualified.push({channel,observer:z.observer,peer:z.peer,begin:z.begin,end:z.end,source:z.source,candidates:cs.length});continue;}
  const c=cs[0];
  if(channel==='own'){const proof=ownMotionProof(z,c);a(proof);checks++;if(radialVector(z.samples))own.push({segment:z,proof});else inc(counts,'own:constant-or-invalid');}
  else peers.push({segment:z,c});
 }
}}
for(const x of peers){
 const z=x.segment,mem=createRadialMemory(z.observer,z.epoch,z.scene),prior=own.filter(r=>r.segment.observer===z.observer&&r.segment.epoch===z.epoch&&r.segment.scene===z.scene&&r.segment.end<z.begin).sort((a,b)=>a.segment.end-b.segment.end);
 for(const r of prior){a(mem.remember(r.segment,r.proof).ok);checks++;}
 const before=mem.inspect(),all=mem.recognize(z),directed=mem.recognize(z,{directedOnly:true}),blank=createRadialMemory(z.observer,z.epoch,z.scene).recognize(z),masked=mem.recognize({...z,samples:[]});
 for(const r of [blank,masked]){a.equal(r.baseline.label,null);a.equal(r.calibrated.label,null);checks+=2;}a.deepEqual(mem.inspect(),before);checks++;
 const truth=x.c.request.type,status=p=>p.label===null?'abstained':p.label===truth?'correct':'wrong';
 for(const [k,r] of [['all',all],['directed',directed]]){inc(counts,k+':baseline:'+status(r.baseline));inc(counts,k+':calibrated:'+status(r.calibrated));if(r.calibrated.label!==null)a(r.calibrated.label===r.baseline.label);checks++;}
 rows.push({actor:z.observer,peer:z.peer,begin:z.begin,end:z.end,event:x.c.completion.eventId,truth,prior:before.map(r=>({label:r.label,event:r.event,end:r.end,source:r.source})),all,directed});
}
const out={checks,counts,unqualified,rows};fs.writeFileSync(process.argv[3]??'radial-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,counts,examples:rows.length,unqualified:unqualified.length},null,2));
