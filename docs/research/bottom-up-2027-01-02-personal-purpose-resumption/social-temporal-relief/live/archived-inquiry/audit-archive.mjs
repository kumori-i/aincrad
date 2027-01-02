import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {createPrivateHypothesisArchive} from './host/private-hypothesis-archive.mjs';
import {appraiseArchivedReliefInquiry} from './host/archived-relief-inquiry.mjs';
import {relevantNeeds} from '../../../../../../dna/experimental/body-relevance.mjs';
const [out,file,host]=process.argv.slice(2),d=JSON.parse(zlib.gunzipSync(fs.readFileSync(file))),{bodyAllows}=await import('file://'+host+'/peer-cue.mjs'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),models=new Map(),counts={};let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
function port(s){const k=JSON.stringify(s);if(!models.has(k))models.set(k,createPrivateHypothesisArchive(s,(_,x)=>x));return models.get(k);}
const stream=[...d.hypothesisArchiveRecords.map(x=>({kind:'learn',x})),...d.archivedReliefOffers.map(x=>({kind:'query',x}))].sort((a,b)=>a.x.t-b.x.t||(a.kind===b.kind?0:a.kind==='query'?-1:1));
for(const {x,kind} of stream){
 const s=x.scope,m=port(s);
 if(kind==='learn'){
  const z=d.socialReliefOffers.find(z=>z.actor===x.actor&&z.t===x.t&&z.q.peer===x.e.peer&&z.qualified?.reason==='tentative-continuous-visible-source');ok(z,'strict own visible continuity and prior timing');const c=z.qualified.candidate,w=c.witnesses[0],e={...s,identity:'observed-relief:'+x.t+':'+z.q.peer,kind:'visible-relief-source',source:c.target,cue:w.cue,peer:z.q.peer,at:z.q.at,possible:c.possibleAxes,tentative:true,guaranteed:false,provenance:z.qualified.reason};eq(e,x.e);eq(m.receive(e),x.accepted);
 }else{
  const q=x.args,menu=d.menus.find(y=>y.view.actor===x.actor&&y.t===x.t),b=d.menuBodies.find(y=>y.actor===x.actor&&y.t===x.t);ok(menu&&b&&menu.actualMatch&&menu.need==='understanding');eq(q.view,menu.view);eq(q.choices,menu.trace.choices);eq(q.at,menu.at);eq(q.sequence,menu.trace.sequence);eq(q.freeHand,menu.trace.freeHand);eq(q.bodySafe,bodyAllows(b.body,b.lifecycle));eq(q.currentNeeds,relevantNeeds(b.body));eq(q.priorTargets,[...new Set(d.decisions.filter(y=>y.actor===x.actor&&y.epoch===s.epoch&&y.t<x.t&&y.action?.targetId).map(y=>y.action.targetId))]);
  const z=appraiseArchivedReliefInquiry(s,q,m);eq(z,x.result);counts[z.reason]=(counts[z.reason]??0)+1;
  if(x.prospective){const y=d.archivedReliefDecisions.find(y=>y.actor===x.actor&&y.t===x.t);ok(y);eq(y.actual,q.choices[x.selected].action);eq(y.need,'understanding');eq(x.selected,d.archivedReliefArm==='active'?x.result.index:0);if(d.archivedReliefArm==='memory-withheld'){const blank=createPrivateHypothesisArchive(s,()=>null);eq(appraiseArchivedReliefInquiry(s,q,blank),x.withheld);blank.close();}}
 }
}
eq(d.proofDiagnostics,[]);const r={seed:d.site.ecologySeed,rawSha256:d.rawSha256,arm:d.archivedReliefArm,checks,retained:d.hypothesisArchiveRecords.length,offers:d.archivedReliefOffers.length,counts,actualChoices:d.archivedReliefDecisions.length};fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r));
