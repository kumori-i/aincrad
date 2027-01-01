// Predict actual personally paid swallowing outcome, not menu offer. Prior
// own completed action only; body context is what the actor sensed at the
// actual request, never raw mass, provenance count, or hidden threshold.
import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnReadinessMemory} from './own-readiness.mjs';import {cue} from './peer-cue.mjs';
const key=x=>JSON.stringify(x),results=[];let checks=0;
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path)),menus=new Map(d.menus.filter(m=>m.actualMatch&&m.need==='understanding').map(m=>[key([m.view.actor,m.t]),m])),body=new Map(d.menuBodies.map(x=>[key([x.actor,x.t]),x.body])),req=new Map(d.rows.filter(x=>x.row.kind==='request').map(x=>[key(x.row.token),x]));
 const evidence=[],reasons={};const skip=k=>{reasons[k]=(reasons[k]??0)+1;};
 for(const x of d.metabolicReceipts){
  if(x.request.type!=='sample'||!(x.receipt.result.durationSeconds>0))continue;
  const r=x.receipt,request=req.get(key(r.token));if(!request||request.t>=x.t){skip('not-ordered-paid');continue;}
  const m=menus.get(key([x.actor,request.t])),b=body.get(key([x.actor,request.t]));
  if(!m||!b||key(m.actual)!==key(x.request)||!m.view.inventory.includes(x.request.targetId)){skip('no-own-request-menu');continue;}
  const target=m.view.objects.find(o=>o.id===x.request.targetId&&o.scene===m.view.scene),c=cue(target);
  if(!c||!(target.count>0)){skip('no-actual-held-cue');continue;}
  if(r.result.code==='DIGESTIVE_EVIDENCE_BUSY'){skip('accounting-backpressure-not-physical');continue;}
  if(!['SWALLOWED','TOO_FULL','CANNOT_SWALLOW'].includes(r.result.code)){skip('other-cause');continue;}
  const scope={actor:x.actor,session:r.token.session,epoch:r.token.epoch,scene:m.view.scene};
  evidence.push({scope,t:request.t,completed:x.t,target:x.request.targetId,cue:c,motor:'sample',y:r.result.code==='SWALLOWED',digestion:b.digestion,hunger:b.hunger,occupied:String(m.view.inventory.length),code:r.result.code,event:r.eventId});
 }
 // Requests and completions independently timestamped. At same tick,
 // predict all requests before receiving any current outcome.
 const visits=[...evidence.map(x=>({t:x.t,type:'query',x})),...evidence.map(x=>({t:x.completed,type:'receive',x}))].sort((a,b)=>a.t-b.t||(a.type===b.type?0:a.type==='query'?-1:1));
 const models=new Map(),seen=new Set(),predictions={};
 for(const v of visits){
  for(const feature of ['digestion','hunger','occupied']){
   const x=v.x,context=x[feature];if(typeof context!=='string')continue;
   const k=key([x.scope,feature]);if(!models.has(k))models.set(k,createOwnReadinessMemory(x.scope,(_,z)=>z));const mem=models.get(k);
   if(v.type==='query'){
    const qk=key([k,x.target,x.cue,context]);if(seen.has(qk))continue;seen.add(qk);
    const z=mem.predict({...x.scope,t:v.t,target:x.target,cue:x.cue,context,motor:x.motor});
    // A query at the exact timestamp of prior completion is evaluated before
    // receipt, so no same-tick label leaks into it.
    a.ok(z);checks++;
    const p={actor:x.scope.actor,t:v.t,event:x.event,target:x.target,context,actual:Number(x.y),baseline:z.baseline.p,selected:z.selected,tentative:z.tentative,contextual:z.contextual.p};
    (predictions[x.scope.actor+'/'+feature]??=[]).push(p);
   }else{a.equal(mem.receive({...x.scope,t:v.t,context,rows:[{target:x.target,cue:x.cue,motor:x.motor,available:x.y}]}),1);checks++;}
  }
 }
 const stats={};for(const [k,rs] of Object.entries(predictions)){
  const err=field=>rs.reduce((n,r)=>n+(r[field]-r.actual)**2,0)/rs.length,paired=rs.filter(r=>r.tentative!==null),ctx={};for(const r of rs){const z=ctx[r.context]??={n:0,success:0};z.n++;z.success+=r.actual;}
  stats[k]={n:rs.length,positive:rs.filter(r=>r.actual).length,contexts:ctx,baselineBrier:err('baseline'),selectedBrier:err('selected'),contextualBrier:err('contextual'),paired:paired.length,correct:paired.filter(r=>r.tentative===r.actual).length,wrong:paired.filter(r=>r.tentative!==r.actual).length};
 }
 results.push({seed:d.site.ecologySeed,arm:d.residueArm,seconds:d.seconds,evidence:evidence.length,outcomes:evidence.reduce((s,x)=>(s[x.code]=(s[x.code]??0)+1,s),{}),reasons,stats});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,results},null,2)+'\n');console.log(JSON.stringify({checks,results},null,2));
