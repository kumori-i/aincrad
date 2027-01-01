import {historicalOption} from './fresh/historical-option.mjs';
import fs from 'node:fs';import a from 'node:assert/strict';
import {createLifetimeHistory} from './fresh/lifetime-history.mjs';import {createGeneralSpecificPredictor} from './fresh/general-specific.mjs';import {attest,outcomes} from './fresh/native-prediction-port.mjs';import {bodyAllows,cue,distance} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k)=>o[k]=(o[k]??0)+1,positive=r=>['custody-acquired','material-detached'].includes(r.effect),motors=new Set(['strike','pull','grasp']);
const j=read('fresh/fresh-unified-shadow-3.json'),counts={},candidates=[];let checks=0;
const portable=[];const ps=new Map(j.proposals.map(p=>[p.actor+':'+p.t,p]));
for(const actor of ['aster','mira']){
 const life='fixture-body:'+actor,transitions=j.boundaryTransitions.filter(x=>x.actor===actor),recovery=transitions.at(-1),initial={...transitions[0].scope,epoch:0,state:'awake'};
 let permit=null,transitionPermit=null;
 const mdl=createLifetimeHistory(initial,outcomes,(a0,x)=>a0===actor&&x===permit?x:null,(a0,l,from,x)=>a0===actor&&l===life&&x===transitionPermit?x:null);
 const contacts=j.contacts.filter(c=>c.actorId===actor).map(c=>({c,r:attest(actor,c)})).filter(x=>x.r).sort((a,b)=>a.c.endTick-b.c.endTick);
 function receive(x){const r={...x.r,life};permit=r;const z=mdl.receive(r);permit=null;a(z);checks++;}
 for(const x of contacts.filter(x=>x.r.epoch===0))receive(x);
 for(const t of transitions){const x={kind:t.kind,from:mdl.scope(),to:t.scope,at:t.event.at,continuity:true};transitionPermit=x;a(mdl.transition(x));transitionPermit=null;checks++;}
 const own=createGeneralSpecificPredictor(actor,recovery.scope.session,3,outcomes,attest),newContacts=contacts.filter(x=>x.r.epoch===3);
 for(const [k,m] of j.menus.entries()){
  if(m.view.actor!==actor||m.view.epoch!==3||m.t<=recovery.t)continue;
  while(newContacts.length&&newContacts[0].c.endTick<m.t){const x=newContacts.shift();receive(x);own.receive(x.c);}
  const body=j.menuBodies[k];a.equal(body.t,m.t);a.equal(body.actor,actor);checks+=2;
  const newRank=historicalOption({...m,body:body.body,lifecycle:body.lifecycle},own,{scope:mdl.scope,query:mdl.historical},j.decisions);if(newRank.reason==='eligible')portable.push({actor,t:m.t,baseAction:m.trace.choices[0].action,base:newRank.base,options:newRank.options.map(({choice,...q})=>q),existingGenome:ps.get(actor+':'+m.t)?.proposal.kind??null});
  const tr=m.trace,ba=tr.choices[0]?.action,o=m.view.objects.find(o=>o.id===ba?.targetId);inc(counts,'menus');
  if(!m.actualMatch||m.need!=='understanding'||!bodyAllows(body.body,body.lifecycle)||tr.selected!==0||tr.sequence===0||tr.freeHand===0){inc(counts,'priority');continue;}
  if(!motors.has(ba?.type)||!o||o.scene!==m.view.scene||o.motion!=='still'||o.count<=0||!cue(o)||distance(o.position,m.view.position)>80||m.view.inventory.includes(o.id)){inc(counts,'no-feasible-incumbent-motor');continue;}
  const rs=own.inspect(),p=ps.get(actor+':'+m.t);if(p){a.deepEqual(rs,p.priorOutcomes);checks++;}
  if(rs.some(r=>r.cue===cue(o)&&r.motor===ba.type&&positive(r))){inc(counts,'preserve-current-success');continue;}
  if(j.decisions.some(d=>d.actor===actor&&d.epoch===3&&d.t<m.t&&d.action?.targetId===o.id&&motors.has(d.action.type))){inc(counts,'already-tried-current-target');continue;}
  const q=motor=>({...mdl.scope(),target:o.id,cue:cue(o),motor,at:m.at,sequence:1+Math.max(0,...rs.map(r=>r.sequence))});
  function expectation(motor){
   const query=q(motor),z=mdl.historical(query),f=own.predict(query);
   const prior=z?.reason==='historical-own-evidence'?outcomes.map(l=>(1+z.evidence.filter(r=>r.effect===l).length)/(outcomes.length+z.evidence.length)):null;
   const prob=prior??f.hierarchical.probabilities;return {query,z,prob,positive:prob[outcomes.indexOf('material-detached')]+prob[outcomes.indexOf('custody-acquired')]};
  }
  const base=expectation(ba.type);const xs=[];
  for(let index=1;index<tr.choices.length;index++){
   const c=tr.choices[index],act=c.action,gap=tr.choices[0].score-c.score;
   if(index===tr.sequence||index===tr.freeHand||act?.targetId!==o.id||act.type===ba.type||!motors.has(act.type)||!(gap>0&&gap<1.5))continue;
   inc(counts,'near-tie-motor');const h=expectation(act.type);
   if(h.z?.reason!=='historical-own-evidence'){inc(counts,'candidate:'+h.z?.reason);continue;}
   if(!positive(h.z.evidence.at(-1))){inc(counts,'latest-history-not-positive');continue;}
   if(!(h.positive>base.positive)){inc(counts,'not-stronger-positive-expectation');continue;}
   xs.push({index,action:act,gap,expectation:h});
  }
  if(xs.length){inc(counts,'eligible-menu');candidates.push({actor,t:m.t,baseAction:ba,base,options:xs,existingGenome:p?.proposal.kind??null});}
 }
 mdl.close();own.close();
}
a.deepEqual(portable,candidates);a.deepEqual(candidates,read('history-options-results.json').candidates);checks+=2;const out={checks,counts,eligible:portable.length};fs.writeFileSync('history-option-parity-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
