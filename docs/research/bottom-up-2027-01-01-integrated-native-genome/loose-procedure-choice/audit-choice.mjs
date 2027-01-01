import fs from 'node:fs';import a from 'node:assert/strict';import {looseOrigin,ownCustody,sampleReceipt,attestProcedure} from './native-loose-port.mjs';import {createOwnLooseProcedureMemory} from './own-loose-procedure.mjs';import {attest} from './native-prediction-port.mjs';import {looseProcedureOpportunity} from './opportunity.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2])),key=x=>JSON.stringify(x),groups=new Map(),scopes=new Map(),counts={},gates=[],natural=[];
const origins=j.contacts.map(looseOrigin).filter(Boolean),custody=j.contacts.map(ownCustody).filter(Boolean);
for(const x of j.rows){const k=key(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
const samples=[...groups.values()].map(sampleReceipt).filter(Boolean),evidence=j.chainReceipts.map(x=>attestProcedure(x.record,origins,custody,samples,j.rows)).filter(Boolean),physical=j.contacts.map(c=>attest(c.actorId,c)).filter(Boolean),direct=j.chainReceipts.map(x=>x.record);
const timeline=[...evidence.map(e=>({at:e.feedback.recognizedAt,kind:'receive',e})),...j.menus.map(m=>({at:m.at,kind:'menu',m}))].sort((a,b)=>a.at-b.at||(a.kind==='menu'?-1:1));
let checks=0;
for(const x of timeline){
 if(x.kind==='receive'){
  const o=x.e.origin,s={actor:o.actor,session:o.session,epoch:o.epoch,scene:o.scene},k=key(s);let slot=scopes.get(k);
  if(!slot){let permit=null;const model=createOwnLooseProcedureMemory(s,(_,e)=>permit===e?e:null);slot={model,scope:s,used:false,receive(e){permit=e;try{return model.receive(e)}finally{permit=null;}}};scopes.set(k,slot);}
  a.ok(slot.receive(x.e));checks++;continue;
 }
 const m=x.m,body=j.menuBodies.find(b=>b.actor===m.view.actor&&b.t===m.t),slot=[...scopes.values()].find(s=>s.scope.actor===m.view.actor&&s.scope.epoch===m.view.epoch&&s.scope.scene===m.view.scene);
 if(!slot||!body){counts['no-earlier-procedure']=(counts['no-earlier-procedure']??0)+1;continue;}
 const z=looseProcedureOpportunity({...m,body:body.body,lifecycle:body.lifecycle},slot.scope,slot.model,direct,physical,j.decisions,slot.used);
 counts[z.reason]=(counts[z.reason]??0)+1;
 if(z.reason==='natural-incumbent-longer-path')natural.push({actor:m.view.actor,t:m.t,at:m.at,base:m.trace.choices[0].action});
 if(z.reason==='eligible-tentative'){gates.push({actor:m.view.actor,t:m.t,at:m.at,...z});slot.used=true;}
}
const out={checks,counts,gates,natural};fs.writeFileSync(process.argv[3],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
