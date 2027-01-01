import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnStateTransitionMemory} from './own-state-transition.mjs';
let checks=0;const result=[];
for(const file of process.argv.slice(3)){
 const {results}=JSON.parse(fs.readFileSync(file));
 for(const site of results){
  const learners=new Map(),records=site.observed.slice().sort((x,y)=>x.observed-y.observed),preds=[];
  for(const r of records){
   const s={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene},k=JSON.stringify(s);
   if(!learners.has(k))learners.set(k,createOwnStateTransitionMemory(s,(_,x)=>x));
   const mem=learners.get(k),q={...s,target:r.target,cue:r.cue,motor:r.motor,t:r.t,before:r.before};
   const p=mem.predict(q);a.ok(p);a.equal(p.guaranteed,false);a.ok(p.selected.events.every(e=>e<r.event));checks+=3;
   preds.push({actor:r.actor,motor:r.motor,target:r.target,before:r.before,after:r.after,t:r.t,prediction:p.selected.after,general:p.general.after,context:p.context.after,specific:p.specific.after});
   const z=mem.receive(r);a.ok(z);a.equal(z.delta,r.after-r.before);checks+=2;
  }
  const stats={};for(const r of preds){const k=r.actor+'/'+r.motor,v=stats[k]??={n:0,predicted:0,correct:0,wrong:0,baselinePredicted:0,baselineCorrect:0,baselineWrong:0};v.n++;if(r.prediction!==null){v.predicted++;v[r.prediction===r.after?'correct':'wrong']++;}if(r.general!==null){v.baselinePredicted++;v[r.general===r.after?'baselineCorrect':'baselineWrong']++;}}
  result.push({seed:site.seed,stats,preds});
 }
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,result},null,2)+'\n');for(const x of result)console.log(x.seed,x.stats);
