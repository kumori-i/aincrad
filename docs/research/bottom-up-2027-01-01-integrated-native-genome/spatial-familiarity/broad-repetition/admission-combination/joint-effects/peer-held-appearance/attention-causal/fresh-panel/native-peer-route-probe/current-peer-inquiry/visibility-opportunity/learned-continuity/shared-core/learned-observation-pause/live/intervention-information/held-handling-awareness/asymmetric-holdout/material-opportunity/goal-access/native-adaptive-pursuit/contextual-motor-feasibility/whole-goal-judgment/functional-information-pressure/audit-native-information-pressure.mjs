import fs from 'node:fs';import a from 'node:assert/strict';import {createPrivateEpistemicRegulation} from './private-epistemic-regulation.mjs';
const all=[];let checks=0;const ok=x=>{a.ok(x);checks++;},eq=(x,y)=>{a.deepEqual(x,y);checks++;};
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),models=new Map(),key=s=>JSON.stringify([s.actor,s.session,s.epoch,s.scene]),get=s=>{const k=key(s);if(!models.has(k)){let permit=null;const m=createPrivateEpistemicRegulation({actor:s.actor,session:s.session,epoch:s.epoch,scene:s.scene},(_,r)=>r===permit?r:null);models.set(k,{m,receive(r){permit=r;try{return m.receive(r);}finally{permit=null;}}});}return models.get(k);};
 const ev=[...d.sourceQueries.map(x=>({t:x.t,kind:'query',x})),...d.sourceReceipts.map(x=>({t:x.t,kind:'receipt',x}))].sort((a,b)=>a.t-b.t||Number(a.kind==='receipt')-Number(b.kind==='receipt')),counts={},opens=[],resolutions=[],gate=[];
 const g=d.detailDecisions[0];
 for(const {kind,x} of ev){
  if(kind==='query'){const m=get(x.scope);for(const y of x.queries){
   const p=y.prediction,q=y.q;if(!p.unseenVisibleDetail||!p.basic?.count||!q.detail)continue;
   const event={...x.scope,event:'q:'+x.t+':'+y.index,target:q.source,cue:q.sourceCue,detail:q.detail,motor:q.motor,at:q.at,kind:'unresolved-observation',priorFamiliar:true,detailUnseen:true};
   const z=m.receive(event);counts[z.reason]=(counts[z.reason]??0)+1;
   if(z.reason==='unresolved-visible-difference')opens.push({t:x.t,event,pressure:z.pressure});
   if(g&&g.t===x.t&&g.actor===x.actor&&y.index===g.result.index){const reading=m.m.read({...x.scope,cue:q.sourceCue,detail:q.detail,motor:q.motor,at:q.at});gate.push({t:x.t,index:y.index,pressure:reading.pressure,detail:q.detail,motor:q.motor,target:q.source});}
   ok(z.authority===false);
  }}else{const r=x.record;if(!r.detail)continue;const m=get(r);
   const q={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene,cue:r.sourceCue,detail:r.detail,motor:r.motor,at:r.completedAt},before=m.m.read(q),event={...q,event:'r:'+r.event,target:r.source,kind:'resolved-own-outcome',paidVerified:true};
   const z=m.receive(event);counts[z.reason]=(counts[z.reason]??0)+1;if(z.reason==='resolved-by-own-observation'){eq(m.m.read(q).pressure,0);resolutions.push({t:x.t,event,before:before.pressure,after:z.pressure,outputCue:r.outputCue});}
  }
 }
 const r={seed:d.site.ecologySeed,arm:d.detailArm,counts,opens,resolutions,gate};all.push(r);console.log(JSON.stringify({seed:r.seed,arm:r.arm,counts:r.counts,opened:opens.length,resolved:resolutions.length,gate}));
}
const result={checks,lives:all};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,sites:all.length}));
