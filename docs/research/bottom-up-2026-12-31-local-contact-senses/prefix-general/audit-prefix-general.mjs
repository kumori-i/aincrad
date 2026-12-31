import fs from 'node:fs';import a from 'node:assert/strict';import {radialSegments,radialVector} from './radial-memory.mjs';import {createPrefixMemory} from './prefix-memory.mjs';
import {prefixWindowsAny as prefixWindows} from './prefix-general.mjs';import {ownMotionProof} from './own-motion-proof.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const j=read(process.argv[2]??'../native/unified-unified-shadow-0.json'),groups=Object.groupBy(j.frames,x=>x.actor),counts={},own=[],rows=[],unqualified=[],screen=[];let checks=0;
for(const g of Object.values(groups))for(const z of radialSegments(g,'own').segments){
 const cs=j.contacts.filter(c=>c.actorId===z.peer&&['grasp','pull','strike'].includes(c.request.type)&&c.t>=z.begin&&c.t<z.first&&c.endTick>z.last&&c.endTick<=z.end&&c.dispatch.admitted&&!c.dispatch.threw&&c.completion.result.durationSeconds>0&&c.liveEvent?.details?.result?.handling?.source==='experienced'&&c.liveEvent.details.result.handling.activeActionSeconds===c.completion.result.durationSeconds&&c.liveExperiment?.actionId===c.completion.eventId);
 if(cs.length!==1){inc(counts,'own-unqualified');continue;}
 const proof=ownMotionProof(z,cs[0]);a(proof);checks++;
 if(radialVector(z.samples))own.push({segment:z,proof});else inc(counts,'own-constant');
}
for(const g of Object.values(groups)){
 const w=prefixWindows(g,'peer');for(const [k,n] of Object.entries(w.rejected))inc(counts,'boundary:'+k,n);
 for(const z of w.windows){
  inc(counts,'observed-window');inc(counts,'source:'+z.source);inc(counts,'onset:'+z.offsets.length+'-alignment');
  const cs=j.contacts.filter(c=>c.actorId===z.peer&&['grasp','pull','strike'].includes(c.request.type)&&c.t>=z.begin&&c.t<z.first&&c.endTick>z.last&&c.dispatch.admitted&&!c.dispatch.threw&&c.completion.result.durationSeconds>0&&c.liveEvent?.details?.result?.handling?.source==='experienced'&&c.liveEvent.details.result.handling.activeActionSeconds===c.completion.result.durationSeconds&&c.liveExperiment?.actionId===c.completion.eventId);
  if(cs.length!==1){inc(counts,'unqualified-window');unqualified.push({actor:z.observer,peer:z.peer,begin:z.begin,last:z.last,candidates:cs.length});continue;}
  const c=cs[0],mem=createPrefixMemory(z.observer,z.epoch,z.scene);
  const prior=own.filter(r=>r.segment.observer===z.observer&&r.segment.epoch===z.epoch&&r.segment.scene===z.scene&&r.segment.end<z.begin).sort((a,b)=>a.segment.end-b.segment.end);
  for(const r of prior){a(mem.remember(r.segment,r.proof));checks++;}
  const before=mem.inspect(),truth=c.request.type,first={},observations=[];
  for(let i=4;i<=z.samples.length;i++){
   const q={...z,last:z.samples[i-1].t,end:z.samples[i-1].t+15,samples:z.samples.slice(0,i)};a(q.last<c.endTick);checks++;
   const all=mem.recognize(q),directed=mem.recognize(q,{directedOnly:true});
   a.equal(createPrefixMemory(z.observer,z.epoch,z.scene).recognize(q).label,null);a.equal(mem.recognize({...q,samples:[]}).label,null);a.deepEqual(mem.inspect(),before);checks+=3;
   const status=x=>x.label===null?'abstained':x.label===truth?'correct':'wrong';
   for(const [mode,x] of [['all',all],['directed',directed]]){inc(counts,mode+':prefix:'+status(x));inc(counts,z.source+':'+mode+':prefix:'+status(x));if(x.label&&!first[mode])first[mode]={t:q.last,label:x.label,lead:(c.endTick-q.last)/60,status:status(x)};}
   observations.push({t:q.last,all,directed});
  }
  const status=x=>x?x.status:'abstained';inc(counts,'all:first:'+status(first.all));inc(counts,'directed:first:'+status(first.directed));inc(counts,z.source+':all:first:'+status(first.all));inc(counts,z.source+':directed:first:'+status(first.directed));
  if(j.site.seed===75800&&z.observer==='aster'&&z.first<6259&&z.last+15>=6259){const choice=observations.findLast(x=>x.t<6259);if(choice)screen.push({decision:6259,peer:z.peer,observedFirst:z.first,last:choice.t,all:choice.all,directed:choice.directed,validation:{actual:truth,completed:c.endTick,event:c.completion.eventId}});}
  rows.push({actor:z.observer,peer:z.peer,truth,event:c.completion.eventId,begin:z.begin,observedFirst:z.first,last:z.last,actualEnd:c.endTick,offsets:z.offsets,source:z.source,first,observations});
 }
}
const out={checks,counts,screen,unqualified,rows};fs.writeFileSync(process.argv[3]??'prefix-general-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,counts,screen,windows:rows.length,unqualified:unqualified.length},null,2));
