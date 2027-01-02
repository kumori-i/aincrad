import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnCategoricalExpertJudgment} from './own-categorical-expert-judgment.mjs';
let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++};const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),summary=[];
 for(const p of d.heldGestureLive){
  const scenes=new Map(),make=scene=>{if(!scenes.has(scene)){let permit=null;const m=createOwnCategoricalExpertJudgment({...p.scope,scene},['raw','normalized'],(_,x)=>x===permit?x:null);scenes.set(scene,{m,receive(r){permit=r;try{return m.receive(r)}finally{permit=null}}});}return scenes.get(scene);};
  const ev=[...p.calibrations.map(c=>({t:c.end,kind:'own',c})),...p.queries.map(q=>({t:q.start,kind:'peer',q}))].sort((a,b)=>a.t-b.t||(a.kind==='peer'?-1:1));
  let n=0,alternative=0;for(const x of ev){
   if(x.kind==='own'){
    const c=x.c,r=p.templates.find(r=>r.event===c.event);ok(r&&r.paid>0&&r.motor===c.actual&&r.start===c.start&&r.end===c.end);
    const q={...p.scope,scene:c.scene,event:c.event,startTick:c.start,recognizedTick:c.end,paid:r.paid,truth:c.actual,forecasts:[{name:'raw',label:c.raw.reason==='tentative-own-pattern-match'?c.raw.motor:null},{name:'normalized',label:c.normalized.reason==='tentative-own-pattern-match'?c.normalized.motor:null}],provenance:'own-completed-categorical-calibration',authority:false};
    eq(make(c.scene).receive(q).reason,'retained-own-categorical-calibration');
   }else{
    const q=x.q,frame=d.heldHandlingFrames.find(y=>y.actor===q.actor&&y.t===q.start);ok(frame);const s={...p.scope,scene:frame.scene,t:q.start,authority:false},z=make(frame.scene).m.choose(s);eq(z.selected,q.expert.selected);eq(z.count,q.expert.count);eq(z.stats,q.expert.stats);n++;if(z.selected==='normalized')alternative++;
   }
  }
  for(const x of scenes.values())ok(x.m.inspect().length<=64);
  summary.push({actor:p.scope.actor,calibrations:p.calibrations.length,queries:n,alternative});
 }
 out.push({seed:d.site.ecologySeed,summary});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
