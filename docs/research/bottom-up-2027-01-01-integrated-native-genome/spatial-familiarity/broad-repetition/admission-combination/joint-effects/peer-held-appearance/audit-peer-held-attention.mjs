// Read-only test: can a separately observed new peer-held appearance
// direct tentative inspection of an unfamiliar similar *other* visible
// object? No known peer source, action, benefit, or transferred skill.
// Reuse the existing optional body/near-tie inspection convention.
import fs from 'node:fs';import a from 'node:assert/strict';import {bodyAllows,cue,distance} from './peer-cue.mjs';import {attest} from './native-prediction-port.mjs';
const [peerFile,...paths]=process.argv.slice(3);const data=JSON.parse(fs.readFileSync(peerFile));eqCount(data.out.length,paths.length);
let checks=0;function eqCount(x,y){a.deepEqual(x,y);}
const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},key=JSON.stringify,positive=r=>['custody-acquired','material-detached'].includes(r.effect),motor=new Set(['inspect_object','grasp','pull','strike','catch']);
const out=[];
for(let i=0;i<paths.length;i++){
 const d=JSON.parse(fs.readFileSync(paths[i])),p=data.out[i];eq(d.site.ecologySeed,p.seed);eq(d.proofDiagnostics.length,0);
 const byBody=new Map(d.menuBodies.map(x=>[key([x.actor,x.t]),x])),protectedSet=new Set([...d.proposals,...d.agencyOffers,...d.capacityOffers,...d.preparedOffers,...d.noveltyDecisions,...(d.jointChoices??[])].map(x=>key([x.actor,x.t])));
 const owned=d.contacts.map(c=>({tick:c.endTick,r:attest(c.actorId,c)})).filter(x=>x.r);
 const reasons={},offers=[],seen=new Set(),inc=k=>reasons[k]=(reasons[k]??0)+1;
 for(const m of d.menus){
  const v=m.view,tr=m.trace,b=byBody.get(key([v.actor,m.t]));
  const hs=p.events.filter(h=>h.observer===v.actor&&h.epoch===v.epoch&&h.scene===v.scene&&h.t<m.t&&m.t-h.t<=3600&&h.at<m.at&&h.uncertain&&h.source===null&&h.motor===null);
  if(!hs.length)continue;
  if(!b||!bodyAllows(b.body,b.lifecycle)||m.need!=='understanding'||!m.actualMatch||tr.selected!==0||tr.sequence===0||tr.freeHand===0||protectedSet.has(key([v.actor,m.t]))){inc('preserve-priority');continue;}
  const base=tr.choices[0],act=base.action;if(!motor.has(act?.type)||!Number.isFinite(base.score)){inc('no-optional-native-contact');continue;}
  const visible=id=>{const xs=v.objects.filter(o=>o.id===id),x=xs[0];return xs.length===1&&x.scene===v.scene&&x.motion==='still'&&x.count>0&&cue(x)&&distance(v.position,x.position)<=80&&!v.inventory.includes(id)?x:null;};
  const origin=visible(act.targetId);if(!origin){inc('base-not-visible');continue;}
  const earlier=owned.filter(x=>x.tick<m.t&&x.r.actor===v.actor&&x.r.epoch===v.epoch&&x.r.scene===v.scene).map(x=>x.r);
  if(earlier.some(r=>r.cue===cue(origin)&&r.motor===act.type&&positive(r))){inc('preserve-own-known-base');continue;}
  const novel=hs.filter(h=>!earlier.some(r=>r.cue===h.cue&&positive(r)));if(!novel.length){inc('own-already-knows-appearance');continue;}
  if(novel.some(h=>h.cue===cue(origin))){inc('ordinary-already-investigates-cue');continue;}
  const options=[];
  for(let c=1;c<tr.choices.length;c++){
   const q=tr.choices[c],gap=base.score-q.score;if(c===tr.sequence||c===tr.freeHand||q.action?.type!=='inspect_object'||q.action.targetId===act.targetId||!(gap>0&&gap<1.5))continue;
   const o=visible(q.action.targetId);if(!o)continue;
   if(d.decisions.some(x=>x.actor===v.actor&&x.epoch===v.epoch&&x.t<m.t&&motor.has(x.action?.type)&&x.action.targetId===o.id))continue;
   const h=novel.findLast(h=>h.cue===cue(o)&&h.target!==o.id);if(!h)continue;
   ok(h.t<m.t&&h.at<m.at);eq(h.source,null);eq(h.motor,null);options.push({index:c,gap,action:q.action,object:o.id,cue:cue(o),hypothesis:h});
  }
  options.sort((x,y)=>x.gap-y.gap||x.index-y.index);
  if(options.length){inc('tentative-native-inspection-near-tie');const q=options[0],id=key([v.actor,v.epoch,v.scene,q.object]);if(!seen.has(id)){seen.add(id);offers.push({actor:v.actor,t:m.t,at:m.at,base:base.action,option:q,authority:false});}}
  else inc('no-novel-native-inspection');
 }
 out.push({seed:p.seed,arm:p.arm,observed:p.events.length,reasons,distinctOffers:offers.length,offers});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({offers,...r})=>r)}));
