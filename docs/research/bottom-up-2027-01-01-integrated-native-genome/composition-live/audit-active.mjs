import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),s=read('composition-selection.json'),w=read('fresh/repeated-composition-shadow-1.json'),j=read('fresh/repeated-composition-active-1.json');
let checks=0;
a.deepEqual(j.site,w.site);a.equal(j.seconds,w.seconds);a.equal(j.proofDiagnostics.length,0);a(j.proposals.every(x=>x.selected===0));checks+=4;
const prior={},before=x=>(x.endTick??x.t??x.observedAt??x.q?.t)<s.t;
for(const f of ['decisions','rows','contacts','bodySamples','frames','menus','chainReceipts','proposals','motionReceipts','agencyOffers','archiveForecasts','radialFull','radialPrefix']){const x=w[f].filter(before);a.deepEqual(j[f].filter(before),x,f);prior[f]=hash(x);checks++;}
const gates=j.compositionOffers.filter(x=>x.activated);a.equal(gates.length,1);a.equal(j.compositionActivated,true);const p=Object.fromEntries(Object.entries(gates[0]).filter(([k])=>!['actual','need','selected','activated'].includes(k)));a.deepEqual(p,s);a.deepEqual(gates[0].actual,s.choice);a.equal(gates[0].selected,s.index);checks+=5;
let i=0;while(i<Math.min(j.decisions.length,w.decisions.length)&&same(j.decisions[i],w.decisions[i]))i++;
a.equal(j.decisions[i].t,s.t);a.equal(w.decisions[i].t,s.t);a.equal(j.decisions[i].actor,s.actor);a.deepEqual(j.decisions[i].action,s.choice);a.deepEqual(w.decisions[i].action,s.base);checks+=5;
function describe(r){
 const gate=r.decisions.find(d=>d.t===s.t&&d.actor===s.actor),groups=new Map(),samples=[];
 for(const x of r.rows){const k=JSON.stringify(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
 for(const rs of groups.values()){
  const req=rs.filter(x=>x.row.kind==='request'),disp=rs.filter(x=>x.row.kind==='dispatch-return'),finish=rs.filter(x=>x.row.kind==='completion'&&x.row.request?.type==='sample'&&x.row.request.targetId===s.target);
  if(req.length!==1||disp.length!==1||finish.length!==1||req[0].t<s.t||req[0].actorId!==s.actor)continue;
  const b=req[0].row,d=disp[0].row,c=finish[0].row,t=c.token;
  if(t.actor!==s.actor||t.session!==s.query.session||t.epoch!==s.query.epoch||d.admitted!==true||d.threw!==false||!same(c.request,d.normalizedRequest)||c.link!=='exact-active-or-synchronous-request'||!(b.recordSequence<d.recordSequence&&d.recordSequence<c.recordSequence)||b.start.scene!==c.end.scene||!(c.result.durationSeconds>0&&c.result.durationSeconds<=c.end.at-b.start.at+1e-8))continue;
  const f=r.chainReceipts.filter(x=>{const z=x.record;return z.actor===s.actor&&z.session===t.session&&z.epoch===t.epoch&&z.secondEvent===c.eventId&&z.ingestionId===c.result.ingestionId&&z.outputTarget===s.target;}).map(x=>x.record);
  const native=r.final.find(n=>n.id===s.actor&&n.epoch===t.epoch)?.physiology.feedback.filter(z=>z.provenance==='sampled'&&z.ingestionId===c.result.ingestionId&&z.actionId===c.eventId&&z.objectId===s.target)??[];
  const priorAcq=r.contacts.find(c=>c.actorId===s.actor&&c.completion.eventId===s.query.acquisitionEvent);
  samples.push({t:req[0].t,at:b.start.at,completion:c.end.at,event:c.eventId,result:c.result,priorAcquisition:priorAcq?.completion.result??null,chainFeedback:f,nativeFeedback:native});
 }
 const beforeFirstSample=r.decisions.filter(d=>d.actor===s.actor&&d.t>=s.t&&d.t<(samples[0]?.t??Infinity)&&d.action.targetId===s.target);
 return {gate,samples,beforeFirstSample,final:r.bodySamples.filter(x=>x.t===r.seconds*60).map(x=>({actor:x.actor,body:x.body}))};
}
const out={checks,selection:s,prior,first:{index:i,shadow:w.decisions[i],active:j.decisions[i]},shadow:describe(w),active:describe(j)};
fs.writeFileSync('active-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,first:out.first,shadow:{samples:out.shadow.samples,final:out.shadow.final},active:{samples:out.active.samples,final:out.active.final}},null,2));
