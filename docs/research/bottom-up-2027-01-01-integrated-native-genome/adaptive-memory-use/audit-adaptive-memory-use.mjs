import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './fresh/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=x=>JSON.stringify(x);
const s=read('../native-mixed-opportunity/fresh/habitat-admission-withheld-1.json'),j=read('fresh/habitat-attention-memory-active-1.json'),w=read('fresh/habitat-attention-memory-withheld-1.json');let checks=0;
for(const r of [j,w]){a.equal(r.seconds,480);a.deepEqual(r.site,s.site);a.equal(r.proofDiagnostics.length,0);a(r.proposals.every(p=>p.selected===0));checks+=4;}
const hashes={};a.deepEqual(Object.keys(w).filter(k=>k!=='extraSamples').sort(),Object.keys(s).sort());checks++;
for(const f of Object.keys(s).filter(k=>k!=='final')){a.deepEqual(w[f],s[f],f+' withheld');hashes[f]=hash(s[f]);checks++;}
const norm=z=>structuredClone(z).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n;});a.deepEqual(norm(w.final),norm(s.final));checks++;hashes.final=hash(norm(s.final));
const stats=r=>{const extra=r.extraSamples.filter(x=>!x.baseReuse),applied=extra.filter(x=>x.applied),ids=new Set(extra.flatMap(x=>x.objects.map(o=>x.actor+':'+o.id)));return {allSamples:r.extraSamples.length,extra:extra.length,applied:applied.length,distinctOwnExtraTargets:ids.size,extraNewTargets:new Set(extra.flatMap(x=>x.objects.filter(o=>x.prior[o.id]===null).map(o=>x.actor+':'+o.id))).size,decisions:r.decisions.length,contacts:r.contacts.length};};
a(w.extraSamples.every(x=>!x.applied));a(j.extraSamples.every(x=>x.applied===!x.baseReuse));checks+=2;
let k=0;while(k<Math.min(j.decisions.length,w.decisions.length)&&same(j.decisions[k],w.decisions[k]))k++;
const different=j.decisions.length!==w.decisions.length||k<Math.min(j.decisions.length,w.decisions.length);
let first=null;
if(different){
 const ac=j.decisions[k]??null,bc=w.decisions[k]??null,t=Math.min(ac?.t??Infinity,bc?.t??Infinity);
 const before=x=>(x.endTick??x.t??x.observedAt??x.q?.t)<t,prior={};
 // These are physical behavior/sensing streams, not individual memory
 // snapshots or menus, which can legitimately differ before choice.
 for(const f of ['decisions','rows','contacts','bodySamples','frames']){const b=w[f].filter(before);a.deepEqual(j[f].filter(before),b,f+' prior physical');prior[f]=hash(b);checks++;}
 const describe=(r,d)=>{
  if(!d)return null;const menu=r.menus.find(m=>m.t===d.t&&m.view.actor===d.actor),target=d.action.targetId;
  const samples=r.extraSamples.filter(x=>x.actor===d.actor&&x.t<=d.t&&!x.baseReuse&&x.objects.some(o=>o.id===target)).slice(-4);
  const c=r.contacts.find(c=>c.actorId===d.actor&&c.t===d.t),proof=c&&attest(d.actor,c),rows=r.rows.filter(x=>x.actorId===d.actor&&x.t===d.t).map(x=>x.row);
  return {decision:d,menu:menu?{actual:menu.actual,position:menu.view.position,object:menu.view.objects.find(o=>o.id===target)??null}:null,extraTargetObservations:samples.map(x=>({t:x.t,applied:x.applied,prior:x.prior[target],object:x.objects.find(o=>o.id===target)})),nativeDispatch:rows.find(x=>x.kind==='dispatch-return')?.result??null,physical:proof?.effect??'unknown',proof:proof??null,completion:c?.completion??null};
 };
 first={index:k,t,active:describe(j,ac),withheld:describe(w,bc),prior};
}
const out={checks,withheldExactFields:Object.keys(hashes).length,withheldHash:hash(hashes),stats:{active:stats(j),withheld:stats(w)},first,firstDecisionIndex:k};
fs.writeFileSync('adaptive-memory-use-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,stats:out.stats,first:first?{t:first.t,active:first.active?.decision,withheld:first.withheld?.decision,activePhysical:first.active?.physical,withheldPhysical:first.withheld?.physical}:null},null,2));
