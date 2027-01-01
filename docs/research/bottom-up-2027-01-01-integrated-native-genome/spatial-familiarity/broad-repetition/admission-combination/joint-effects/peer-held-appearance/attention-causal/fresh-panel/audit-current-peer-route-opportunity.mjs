// Prospective candidate opportunity, no social route policy. Use only
// prior actually observed peer position, native optional menu and own
// body protection. A geometric endpoint closer to a currently visible
// peer does not establish arrival, peer intent, or that they will stay.
import fs from 'node:fs';import a from 'node:assert/strict';import {bodyAllows,distance} from './peer-cue.mjs';
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},key=JSON.stringify,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const previous=new Map(),lastIndex=new Map(),body=new Map(d.menuBodies.map(x=>[key([x.actor,x.t]),x])),protectedSet=new Set([...d.proposals,...d.agencyOffers,...d.capacityOffers,...d.preparedOffers,...d.noveltyDecisions,...(d.jointChoices??[]),...(d.peerAppearanceSelections??[])].map(x=>key([x.actor,x.t]))),counts={},offers=[],inc=k=>counts[k]=(counts[k]??0)+1;
 for(const f of d.frames){if(!previous.has(f.actor))previous.set(f.actor,[]);previous.get(f.actor).push(f);}
 for(const m of d.menus){
  const v=m.view,list=previous.get(v.actor)??[];let i=lastIndex.get(v.actor)??-1;while(i+1<list.length&&list[i+1].t<m.t)i++;lastIndex.set(v.actor,i);const f=list[i];
  if(!f?.awake||!f.peer?.id||f.epoch!==v.epoch||f.scene!==v.scene||m.t-f.t>15||!point(f.peer.position)||!point(v.position)||distance(f.position,v.position)>1e-8)continue;
  inc('current-observed-peer-optional-menu');
  const b=body.get(key([v.actor,m.t])),tr=m.trace;if(!b||!bodyAllows(b.body,b.lifecycle)||m.need!=='understanding'||!m.actualMatch||tr.selected!==0||tr.sequence===0||tr.freeHand===0||protectedSet.has(key([v.actor,m.t]))){inc('preserve-body-or-native-priority');continue;}
  const left=distance(v.position,f.peer.position),base=tr.choices[0],prior=d.peerAppearanceObserved?.some(h=>h.observer===v.actor&&h.epoch===v.epoch&&h.scene===v.scene&&h.t<m.t&&h.peer===f.peer.id)??false;
  inc(left>80?'safe-far-visible-peer':'safe-near-visible-peer');if(prior)inc('own-prior-peer-appearance');
  const options=[];
  for(let i=1;i<tr.choices.length;i++){
   const c=tr.choices[i],gap=base.score-c.score;if(i===tr.sequence||i===tr.freeHand||c.action.type!=='move'||!point(c.action.target)||!(gap>0&&gap<1.5))continue;
   const dest=distance(c.action.target,f.peer.position);
   if(left>80?dest<=80&&left-dest>20:base.action.type==='move'&&point(base.action.target)&&distance(base.action.target,f.peer.position)>80&&dest<=80)options.push({index:i,action:c.action,gap,destinationDistance:dest,nearOrigin:c.origin??null});
  }
  if(base.action.type==='move'&&point(base.action.target)&&distance(base.action.target,f.peer.position)<=80){inc('ordinary-route-already-near-peer');continue;}
  if(options.length){inc(left>80?'existing-near-tie-peer-approach-endpoint':'existing-near-tie-retain-proximity-endpoint');offers.push({actor:v.actor,peer:f.peer.id,t:m.t,at:m.at,observedAt:f.at,priorOwnPeerAppearance:prior,distance:left,base:base.action,options,authority:false});}
  else inc('no-current-near-tie-peer-proximity-route');
 }
 out.push({seed:d.site.ecologySeed,arm:d.peerAppearanceArm??d.jointArm??null,counts,offers});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({offers,...r})=>({...r,offers:offers.length}))}));
