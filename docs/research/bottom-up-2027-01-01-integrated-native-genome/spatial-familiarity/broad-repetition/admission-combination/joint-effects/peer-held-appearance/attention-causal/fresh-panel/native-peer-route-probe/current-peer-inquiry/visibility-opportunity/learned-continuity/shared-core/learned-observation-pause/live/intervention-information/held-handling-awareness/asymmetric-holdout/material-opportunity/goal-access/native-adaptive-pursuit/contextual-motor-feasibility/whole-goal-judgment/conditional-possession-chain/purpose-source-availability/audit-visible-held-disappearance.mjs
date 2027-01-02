// Detect only observer-visible continuity/change of a held identity; the
// separate terminal audit is never part of candidate construction and
// cannot be a learner input. No claim that absence alone means consumed.
import fs from 'node:fs';import {cue} from './peer-cue.mjs';
const [out,...files]=process.argv.slice(2),lives=[],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),inc=(o,k)=>o[k]=(o[k]??0)+1;
for(const file of files){
 const d=JSON.parse(fs.readFileSync(file)),pose=new Map(d.heldHandlingFrames.map(x=>[x.actor+'|'+x.t,x.peer])),candidates=[],counts={};
 for(const actor of d.final.map(x=>x.id)){
  const xs=d.frames.filter(f=>f.actor===actor),seen=new Set();
  for(let i=3;i<xs.length;i++){
   const [a,b,c,e]=xs.slice(i-3,i+1),frames=[a,b,c,e];
   if(!frames.every(f=>f.awake&&f.peer&&f.peer.id===a.peer?.id&&f.scene===a.scene&&f.epoch===a.epoch)||frames.slice(1).some((f,j)=>f.t-frames[j].t!==15)||dist(a.position,e.position)>8||dist(a.peer.position,e.peer.position)>12)continue;
   const pa=pose.get(actor+'|'+a.t),pb=pose.get(actor+'|'+b.t),pc=pose.get(actor+'|'+c.t),pe=pose.get(actor+'|'+e.t);
   if(pa?.visibility!=='handling'||pb?.visibility!=='handling'||!pa.item?.id||pa.item.id!==pb.item?.id||!cue(pa.item)||cue(pa.item)!==cue(pb.item))continue;
   const id=pa.item.id,stillVisible=(f,p)=>p?.item?.id===id||f.objects.some(o=>o.id===id)||(f.grips??[]).some(g=>g.body?.id===id);
   if(stillVisible(c,pc)||stillVisible(e,pe)||!c.grips?.length||!e.grips?.length||[c,e].some(f=>f.grips.some(g=>g.visibility==='unknown')))continue;
   const key=actor+'|'+a.peer.id+'|'+id+'|'+b.t;if(seen.has(key))continue;seen.add(key);
   candidates.push({actor,peer:a.peer.id,scene:a.scene,epoch:a.epoch,id,cue:cue(pa.item),before:b.at,after:e.at,t:e.t,frames:frames.map(f=>({t:f.t,at:f.at,position:f.position,peer:f.peer,grips:f.grips,heldPose:pose.get(actor+'|'+f.t),visibleItem:f.objects.find(o=>o.id===id)??null}))});
  }
 }
 // Offline independent actual peer terminal records. The above candidate
 // builder never reads those private events.
 for(const c of candidates){const rs=d.rows.filter(x=>x.actorId===c.peer&&x.row.kind==='completion'&&x.row.request?.targetId===c.id&&x.row.end.scene===c.scene&&x.row.end.at>c.before-1e-8&&x.row.end.at<=c.after+1e-8),r=rs.find(x=>x.row.request.type==='sample'&&x.row.result.finishedMaterial===true&&x.row.result.ok),label=r?'finished-consumption':rs.length?'other-physical-result':'no-matching-terminal';inc(counts,label);c.audit={label,events:rs.map(x=>({event:x.row.eventId,type:x.row.request.type,result:x.row.result,at:x.row.end.at}))};}
 const finals=d.metabolicReceipts.filter(x=>x.request.type==='sample'&&x.receipt.result.finishedMaterial===true).length;
 lives.push({seed:d.site.ecologySeed,seconds:d.seconds,actualFinishedReceipts:finals,candidateCount:candidates.length,counts,candidates,note:'Visual continuity and disappearance are only tentative evidence. Peer terminal labels used solely for independent post hoc validation.'});
}
const z={lives};fs.writeFileSync(out,JSON.stringify(z,null,2)+'\n');console.log(JSON.stringify(lives.map(({seed,seconds,actualFinishedReceipts,candidateCount,counts})=>({seed,seconds,actualFinishedReceipts,candidateCount,counts}))));
