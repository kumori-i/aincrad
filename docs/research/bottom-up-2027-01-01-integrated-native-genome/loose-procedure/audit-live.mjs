import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {looseOrigin,ownCustody,sampleReceipt,attestProcedure} from './native-loose-port.mjs';import {createOwnLooseProcedureMemory} from './own-loose-procedure.mjs';import {cue} from './peer-cue.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2])),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(key(x)).digest('hex'),groups=new Map(),origin=j.contacts.map(looseOrigin).filter(Boolean),custody=j.contacts.map(ownCustody).filter(Boolean);
for(const x of j.rows){const k=key(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
const samples=[...groups.values()].map(sampleReceipt).filter(Boolean),scopes=new Map(),out=[],missing=0;let checks=0;
for(const x of j.chainReceipts){
 const r=x.record,e=attestProcedure(r,origin,custody,samples,j.rows.filter(v=>v.actorId===r.actor));
 if(!e)continue;
 const s={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene},k=key(s);let slot=scopes.get(k);
 if(!slot){slot=createOwnLooseProcedureMemory(s,(_,v)=>v);scopes.set(k,slot);}
 const v=slot.receive(e);a.ok(v);out.push({t:x.t,record:v});checks++;
}
a.deepEqual(j.looseRecords,out);checks++;
const conservative=out.filter(x=>attestProcedure(x.record.feedback,origin,custody,samples,j.rows)!==null);const unsupported=out.length-conservative.length;
const expectedQueries=[];
for(const m of j.menus){
 const available=out.filter(x=>x.t<m.t&&x.record.actor===m.view.actor&&x.record.epoch===m.view.epoch&&x.record.scene===m.view.scene&&x.record.feedback.recognizedAt<m.at).slice(-64);
 if(!available.length)continue;
 const session=available[0].record.session,options=[];
 for(let index=0;index<m.trace.choices.length;index++){
  const c=m.trace.choices[index],object=m.view.objects.find(o=>o.id===c.action?.targetId&&o.scene===m.view.scene);if(!object||!cue(object)||m.view.inventory.includes(object.id))continue;
  const prior=available.map(x=>x.record).filter(r=>r.session===session&&r.origin.source!==object.id&&r.origin.sourceCue===cue(object)&&r.origin.motor===c.action.type&&r.feedback.effect==='sustained'&&r.feedback.hunger==='easing'&&r.feedback.energy==='easing');
  if(prior.length)options.push({index,choice:structuredClone(c),prior:prior.map(r=>({source:r.origin.source,output:r.origin.output,at:r.feedback.recognizedAt,steps:r.steps}))});
 }
 if(options.length)expectedQueries.push({actor:m.view.actor,session,epoch:m.view.epoch,scene:m.view.scene,t:m.t,at:m.at,selected:m.trace.selected,options});
}
a.deepEqual(j.looseQueries,expectedQueries);checks++;
const clean=new Set(conservative.map(({record:r})=>key([r.actor,r.session,r.epoch,r.origin.source,r.origin.output,r.feedback.recognizedAt]))),support={allConservative:0,mixed:0,ambiguousOnly:0};
for(const q of expectedQueries)for(const o of q.options){const n=o.prior.filter(r=>clean.has(key([q.actor,q.session,q.epoch,r.source,r.output,r.at]))).length;support[n===o.prior.length?'allConservative':n===0?'ambiguousOnly':'mixed']++;}
const result={checks,records:out.length,conservative:conservative.length,withoutConservativeProof:unsupported,queries:expectedQueries.length,queryOptions:expectedQueries.reduce((n,q)=>n+q.options.length,0),support,recordHash:hash(out),queryHash:hash(expectedQueries)};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
