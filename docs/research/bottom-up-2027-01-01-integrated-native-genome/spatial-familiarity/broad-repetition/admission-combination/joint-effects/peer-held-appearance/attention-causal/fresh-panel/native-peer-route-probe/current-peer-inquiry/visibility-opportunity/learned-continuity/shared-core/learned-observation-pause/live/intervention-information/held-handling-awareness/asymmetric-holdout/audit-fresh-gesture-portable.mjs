import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createPrivateHeldGestureMemory} from './private-held-gesture-memory.mjs';
let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),out=[];
const offline=JSON.parse(fs.readFileSync(process.argv[3]));
for(let i=4;i<process.argv.length;i+=2){
 const d=JSON.parse(fs.readFileSync(process.argv[i])),b=JSON.parse(fs.readFileSync(process.argv[i+1]));eq(d.site,b.site);eq(d.plannedSeconds,1800);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const hashes={};for(const k of Object.keys(b)){let x=d[k],y=b[k];if(k==='final'){x=structuredClone(x);y=structuredClone(y);for(const v of [...x,...y]){ok(typeof v.discovery.changeMemory.worldId==='string');delete v.discovery.changeMemory.worldId;}}eq(x,y,k);hashes[k]=hash(y);}
 const ref=offline.out.find(o=>o.seed===d.site.ecologySeed);ok(ref);let recorded=0,matched=0,correct=0,wrong=0,abstained=0,unscored=0,learned=0;const trace=[];
 for(const p of d.heldGestureLive){
  const actor=p.scope.actor,stream=d.heldHandlingFrames.filter(x=>x.actor===actor),models=new Map(),tokens=new Map();
  const sceneModel=scene=>{if(!models.has(scene)){let permit=null;const sx={...p.scope,scene},memory=createPrivateHeldGestureMemory(sx,{attest:(_,r)=>r===permit?r:null});models.set(scene,{memory,remember(frames,r){permit=r;try{return memory.remember(frames,r)}finally{permit=null;}}});}return models.get(scene);};
  const events=[...p.templates.map(x=>({t:x.end,kind:'own',x})),...p.queries.flatMap(x=>[{t:x.start,kind:'begin',x},{t:x.end+15,kind:'finish',x}])].sort((a,b)=>a.t-b.t||({begin:0,finish:1,own:2}[a.kind]-{begin:0,finish:1,own:2}[b.kind]));
  for(const e of events){
   const r=e.x;
   if(e.kind==='own'){
    const rows=d.rows.filter(x=>same(x.row.token,r.token));const req=rows.find(x=>x.row.kind==='request'),disp=rows.find(x=>x.row.kind==='dispatch-return'),end=rows.find(x=>x.row.kind==='completion');ok(req&&disp&&end&&disp.row.admitted&&!disp.row.threw&&end.row.link==='exact-active-or-synchronous-request');eq(req.t,r.start);eq(end.t,r.end);eq(end.row.eventId,r.event);eq(end.row.result.durationSeconds,r.paid);eq(disp.row.normalizedRequest.type,r.motor);eq(disp.row.normalizedRequest.targetId,r.target);eq(r.actor,actor);
    const fs=stream.filter(x=>x.t>r.start&&x.t<r.end&&x.epoch===r.epoch&&x.scene===r.scene&&x.own.visibility==='handling'&&x.own.item.id===r.target).map(x=>({...x.own,t:x.t}));
    const model=sceneModel(r.scene),z=model.remember(fs,{...r,session:p.scope.session});ok(z.ok);eq(z.record.x,r.x);learned++;
   }else if(e.kind==='begin'){
    const first=stream.find(x=>x.t===r.start),before=stream.find(x=>x.t===r.start-15),prev=d.frames.find(x=>x.actor===actor&&x.t===r.start-15);ok(first&&before&&prev&&prev.peer?.id===r.peer);
    const model=sceneModel(first.scene),token=model.memory.beginPeer({...p.scope,scene:first.scene,peer:r.peer,target:r.target,start:r.start,before:{t:before.t,peer:prev.peer.id,visibility:before.peer.visibility}});ok(token);tokens.set(r,{model,token,scene:first.scene});
   }else{
    const {model,token,scene}=tokens.get(r),after=stream.find(x=>x.t===r.end+15),next=d.frames.find(x=>x.actor===actor&&x.t===r.end+15);ok(after&&next&&next.peer?.id===r.peer);
    const fs=stream.filter(x=>x.t>=r.start&&x.t<=r.end&&x.peer.visibility==='handling'&&x.peer.item.id===r.target).map(x=>({...x.peer,t:x.t}));
    const z=model.memory.finishPeer(token,{...p.scope,scene,peer:r.peer,target:r.target,end:r.end,frames:fs,after:{t:after.t,peer:next.peer.id,visibility:after.peer.visibility}});ok(z.ok);eq(z.prediction,r.prediction,'bounded core prediction');eq(z.ownEarlier,r.ownEarlier);recorded++;
    const old=ref.queries.find(x=>x.actor===actor&&x.peer===r.peer&&x.start===r.start&&x.end===r.end&&x.target===r.target);if(!old){unscored++;continue;}
    matched++;eq(z.prediction,old.prediction);eq(z.ownEarlier,old.ownEarlier);if(z.prediction.reason!=='tentative-own-pattern-match')abstained++;else if(z.prediction.motor===old.actual)correct++;else wrong++;trace.push({...r,truth:old.actual,truthEvent:old.truthEvent});
   }
  }
  for(const x of models.values())ok(x.memory.inspect().length<=64);
 }
 eq(matched,ref.queries.length);eq(learned,ref.counters['own-completed-templates']??0);eq(correct,ref.counters.correct??0);eq(wrong,ref.counters.incorrect??0);eq(abstained,ref.queries.length-correct-wrong);
 out.push({seed:d.site.ecologySeed,fields:Object.keys(b).length,hashes,learned,recorded,matched,correct,wrong,abstained,unscored,trace});
}
const result={checks,authority:false,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({seed,fields,learned,recorded,matched,correct,wrong,abstained,unscored})=>({seed,fields,learned,recorded,matched,correct,wrong,abstained,unscored}))}));
