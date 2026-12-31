import fs from 'node:fs';import a from 'node:assert/strict';import {peerInquiry} from './peer-inquiry.mjs';import {createGeneralSpecificPredictor} from './general-specific.mjs';import {outcomes,attest} from '../../native-local-contact/native/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const result={sites:[],checks:0};
for(const site of [0,1]){
 const j=read(site===0?'../../native-local-contact/live-radial/unified-unified-shadow-0.json':'../../native-local-contact/holdout/unified-unified-shadow-1.json'),social=read('delayed-refusal-'+site+'-results.json'),newHyp=social.results.filter(x=>x.r.delayTicks>0).map(x=>social.hypotheses.find(h=>h.t===x.r.t&&h.observer===x.r.actor&&h.source===x.r.source)),counts={},offers=[],updates=[];
 const events=[...j.contacts].sort((a,b)=>a.endTick-b.endTick||a.completion.eventId-b.completion.eventId),models=new Map();let i=0;
 const get=s=>{const key=JSON.stringify([s.actor,s.session,s.epoch]);if(!models.has(key))models.set(key,createGeneralSpecificPredictor(s.actor,s.session,s.epoch,outcomes,attest));return models.get(key);};
 const timeline=[...j.menus.map((m,k)=>({kind:'menu',t:m.t,m,b:j.menuBodies[k]})),...social.results.map(({r})=>({kind:'social',t:r.t,r}))].sort((a,b)=>a.t-b.t||a.kind.localeCompare(b.kind));
 for(const x of timeline){
  while(i<events.length&&events[i].endTick<x.t){const c=events[i++],t=c.begin.token;get(t).receive(c);}
  if(x.kind==='social'){
   const r=x.r,model=get(r),memory=model.inspect(),q={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene,target:r.source,cue:r.cue,motor:r.motor,sequence:1+Math.max(0,...memory.map(e=>e.sequence)),at:r.at};
   const pred=model.predict(q),top=pred.hierarchical.probabilities.indexOf(Math.max(...pred.hierarchical.probabilities));
   const current=outcomes[top];inc(counts,current==='custody-acquired'?'own-current-already-favors-custody':'own-current-not-custody-top');updates.push({actor:r.actor,t:x.t,source:r.source,original:r.expected,observed:'custody-observed',current,probabilities:pred.hierarchical.probabilities,specificEvents:pred.hierarchical.specificEvents});result.checks++;continue;
  }
  const {m,b}=x;a.equal(m.t,b.t);a.equal(m.view.actor,b.actor);result.checks+=2;
  const tok=j.rows.findLast(r=>r.actorId===m.view.actor&&r.row.token.epoch===m.view.epoch&&r.t<=m.t)?.row.token;if(!tok)continue;
  const own=get(tok),entry={...m,body:b.body,lifecycle:b.lifecycle},history=j.decisions.filter(d=>d.actor===m.view.actor&&d.epoch===m.view.epoch&&d.t<m.t).slice(-512);
  const prior=j.stateHypotheses.filter(h=>h.observer===m.view.actor&&h.epoch===m.view.epoch&&h.scene===m.view.scene&&h.t<m.t&&m.t-h.t<=3600).slice(-16);
  const additional=newHyp.filter(h=>h.observer===m.view.actor&&h.epoch===m.view.epoch&&h.scene===m.view.scene&&h.t<m.t&&m.t-h.t<=3600&&!prior.some(p=>p.source===h.source&&p.peer===h.peer&&p.t===h.t));
  const before=peerInquiry(entry,own,tok,history,prior),after=peerInquiry(entry,own,tok,history,[...prior,...additional].sort((a,b)=>a.t-b.t).slice(-16));inc(counts,'before:'+before.reason);inc(counts,'after:'+after.reason);
  if(additional.length)inc(counts,'menus-with-new-delayed-observation');
  if(after.reason==='eligible'&&(before.reason!=='eligible'||before.index!==after.index)){offers.push({actor:m.view.actor,t:m.t,base:m.actual,before,after});}
 }
 result.sites.push({site,counts,updates,offers});
}
fs.writeFileSync('delayed-inquiry-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
