import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {features,predict} from './private-held-gesture.mjs';
let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),out=[];
const offline=JSON.parse(fs.readFileSync(process.argv[3]));
for(let i=4;i<process.argv.length;i+=2){
 const d=JSON.parse(fs.readFileSync(process.argv[i])),b=JSON.parse(fs.readFileSync(process.argv[i+1]));eq(d.site,b.site);eq(d.plannedSeconds,900);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const hashes={};for(const k of Object.keys(b)){let x=d[k],y=b[k];if(k==='final'){x=structuredClone(x);y=structuredClone(y);for(const v of [...x,...y]){ok(typeof v.discovery.changeMemory.worldId==='string');delete v.discovery.changeMemory.worldId;}}eq(x,y,k);hashes[k]=hash(y);}
 const ref=offline.out.find(o=>o.seed===d.site.ecologySeed);ok(ref);let recorded=0,matched=0,correct=0,wrong=0,abstained=0,unscored=0,learned=0;const trace=[];
 for(const p of d.heldGestureLive){
  const actor=p.scope.actor,stream=d.heldHandlingFrames.filter(x=>x.actor===actor);
  const own=[];
  const rs=new Map();for(const x of d.rows.filter(y=>y.actorId===actor)){const k=key(x.row.token);if(!rs.has(k))rs.set(k,[]);rs.get(k).push(x);}
  for(const x of rs.values()){
   const req=x.find(z=>z.row.kind==='request'),disp=x.find(z=>z.row.kind==='dispatch-return'),end=x.find(z=>z.row.kind==='completion');if(!req||!disp?.row.admitted||disp.row.threw||!end||!end.row.result.durationSeconds||end.row.result.durationSeconds<=0)continue;
   const interval={actor,epoch:req.row.token.epoch,scene:req.row.start.scene,start:req.t,end:end.t,event:end.row.eventId,motor:disp.row.normalizedRequest.type,target:disp.row.normalizedRequest.targetId,paid:end.row.result.durationSeconds,token:req.row.token};
   const fs=stream.filter(x=>x.t>interval.start&&x.t<interval.end&&x.epoch===interval.epoch&&x.scene===interval.scene&&x.own.visibility==='handling'&&x.own.item.id===interval.target);if(fs.length<4||fs.some((v,i)=>i&&v.t-fs[i-1].t!==15)||fs[0].t-interval.start>15||interval.end-fs.at(-1).t>15)continue;
   const x0=features(fs.map(v=>v.own));if(x0)own.push({...interval,x:x0});
  }
  eq(p.templates,own,'exact earlier own templates');learned+=own.length;
  for(const q of p.queries){
   recorded++;const x=stream.filter(x=>x.t>=q.start&&x.t<=q.end&&x.peer.visibility==='handling'&&x.peer.item.id===q.target);ok(x.length>=4);ok(x.every((v,i)=>!i||v.t-x[i-1].t===15));
   const sensorBefore=d.frames.find(f=>f.actor===actor&&f.t===q.start-15),sensorAfter=d.frames.find(f=>f.actor===actor&&f.t===q.end+15);eq(sensorBefore.peer.id,q.peer);eq(sensorAfter.peer.id,q.peer);
   const earlier=own.filter(t=>t.end<q.start&&t.epoch===x[0].epoch&&t.scene===x[0].scene).slice(-64);eq(q.ownEarlier,earlier.length);eq(q.prediction,predict(earlier,features(x.map(v=>v.peer))),'online template snapshot prediction');
   const r=ref.queries.find(r=>r.actor===actor&&r.peer===q.peer&&r.start===q.start&&r.end===q.end&&r.target===q.target);
   if(!r){unscored++;continue;}
   matched++;eq(q.prediction,r.prediction);eq(q.ownEarlier,r.ownEarlier);
   if(q.prediction.reason!=='tentative-own-pattern-match')abstained++;else if(q.prediction.motor===r.actual)correct++;else wrong++;
   trace.push({...q,actual:r.actual,truthEvent:r.truthEvent});
  }
 }
 eq(matched,ref.queries.length,'all complete evaluated offline observations reproduced');eq(learned,ref.counters['own-completed-templates']);eq(correct,ref.counters.correct);eq(wrong,ref.counters.incorrect??0);eq(abstained,ref.queries.length-correct-wrong);
 out.push({seed:d.site.ecologySeed,fields:Object.keys(b).length,hashes,learned,recorded,matched,correct,wrong,abstained,unscored,trace});
}
const result={checks,authority:false,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({seed,fields,learned,recorded,matched,correct,wrong,abstained,unscored})=>({seed,fields,learned,recorded,matched,correct,wrong,abstained,unscored}))}));
