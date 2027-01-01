import fs from 'node:fs';import {createHash} from 'node:crypto';import a from 'node:assert/strict';import {recognizeVisibleNoChange} from './peer-visible-no-change.mjs';import {attest} from './native-prediction-port.mjs';import {cue,bodyAllows} from './peer-cue.mjs';
const results=[];let checks=0;
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),frames=Object.groupBy(d.frames,x=>x.actor),counts={},records=[],allObservations=[];
 for(const r of d.radialFull){
  const fr=frames[r.actor]?.filter(f=>f.t>=r.begin&&f.t<=r.t)??[],token=d.rows.findLast(x=>x.actorId===r.actor&&x.t<r.begin&&x.row.token.epoch===fr[0]?.epoch)?.row.token;
  if(!token){counts['no-own-scope']=(counts['no-own-scope']??0)+1;continue;}
  const s={actor:r.actor,session:token.session,epoch:token.epoch,scene:r.scene};
  // Own action episodes are from the observer's own capture/decisions,
  // including synchronous failures; no peer receipt is provided to inference.
  const ownEpisodes=d.contacts.filter(x=>x.actorId===s.actor&&x.completion.token.session===s.session&&x.completion.token.epoch===s.epoch&&x.start.scene===s.scene).map(x=>({actor:s.actor,epoch:s.epoch,scene:s.scene,target:x.request.targetId,start:x.t,end:x.endTick}));
  ownEpisodes.push(...d.decisions.filter(x=>x.actor===s.actor&&x.epoch===s.epoch&&x.t>=r.begin&&x.t<=r.t&&x.action?.targetId).map(x=>({actor:s.actor,epoch:s.epoch,scene:s.scene,target:x.action.targetId,start:x.t,end:x.t})));
  const proposal=recognizeVisibleNoChange(s,r,fr,ownEpisodes);counts[proposal.reason]=(counts[proposal.reason]??0)+1;a.equal(proposal.authority,false);checks++;
  allObservations.push({actor:r.actor,t:r.t,begin:r.begin,peer:r.peer,...proposal});
  if(proposal.reason!=='visible-no-change')continue;
  const p=proposal.record;
  // Only this post-prediction validator accesses actual peer motor/target and
  // certified physical result. Complete observer motion can still be wrong.
  const actual=d.contacts.filter(x=>x.actorId===p.peer&&x.t>=p.begin&&x.t<=p.begin+15&&x.endTick>=p.t-15&&x.endTick<=p.t&&x.start?.scene===p.scene),
    truth=actual.length===1?attest(p.peer,actual[0]):null;
  const correct=truth?truth.target===p.source&&truth.cue===p.cue&&truth.motor===p.motor&&truth.effect==='observed-nondetachment':null;
  const ownBefore=d.contacts.filter(x=>x.actorId===s.actor&&x.endTick<p.t).map(x=>attest(s.actor,x)).filter(x=>x&&x.session===s.session&&x.epoch===s.epoch&&x.scene===s.scene).slice(-64);
  const sameCue=ownBefore.filter(x=>x.cue===p.cue&&x.motor===p.motor),sameTarget=sameCue.filter(x=>x.target===p.source);
  const menus=[];
  for(const m of d.menus.filter(x=>x.view.actor===p.actor&&x.view.epoch===p.epoch&&x.view.scene===p.scene&&x.t>p.t&&x.at<=p.at+60)){
   const b=d.menuBodies.find(x=>x.actor===p.actor&&x.t===m.t),base=m.trace.choices[m.trace.selected];
   if(m.trace.selected!==0||m.trace.sequence===0||m.trace.freeHand===0||!bodyAllows(b?.body,b?.lifecycle)||base.action.type!==p.motor||base.action.targetId!==p.source||!m.view.objects.some(o=>o.id===p.source&&cue(o)===p.cue&&o.count===p.sourceCount))continue;
   const earlier=d.contacts.filter(x=>x.actorId===p.actor&&x.endTick<m.t).map(x=>attest(p.actor,x)).filter(x=>x&&x.session===s.session&&x.epoch===s.epoch&&x.scene===s.scene).slice(-64);
   if(earlier.some(x=>x.target===p.source&&x.motor===p.motor))continue;
   const alternatives=m.trace.choices.map((c,index)=>({index,...c,gap:base.score-c.score})).filter(x=>x.index>0&&x.index!==m.trace.freeHand&&x.index!==m.trace.sequence&&x.action.targetId===p.source&&x.action.type!==p.motor&&x.gap>0&&x.gap<1.5&&earlier.some(r=>r.cue===p.cue&&r.motor===x.action.type&&r.target!==p.source&&['material-detached','custody-acquired'].includes(r.effect)));
   menus.push({t:m.t,at:m.at,actual:m.actual,offeredAlternatives:alternatives.map(x=>({action:x.action,gap:x.gap})),occupied:m.view.inventory.length});
  }
  records.push({record:p,validation:truth?{target:truth.target,motor:truth.motor,effect:truth.effect,event:truth.event,correct}:null,priorOwnMatching:sameCue.map(x=>({target:x.target,event:x.event,effect:x.effect})),priorSameTarget:sameTarget.length,menus});
 }
 if(d.noChangeObservations){a.deepEqual(allObservations,d.noChangeObservations,'all actual live full-motion observations');checks++;for(const actor of Object.keys(d.noChangeStats)){a.deepEqual(records.filter(x=>x.record.actor===actor).map(x=>x.record).slice(-64),d.noChangeStats[actor].records,'actual private retained observations');checks++;}}
 const summary={actualLive:d.noChangeObservations!==undefined,seed:d.site.ecologySeed,counts,observations:records.length,correct:records.filter(x=>x.validation?.correct===true).length,wrong:records.filter(x=>x.validation?.correct===false).length,uncertain:records.filter(x=>!x.validation).length,newExactTarget:records.filter(x=>x.validation?.correct===true&&x.priorSameTarget===0).length,newCueMotor:records.filter(x=>x.validation?.correct===true&&!x.priorOwnMatching.length).length,matchingMenus:records.reduce((s,x)=>s+x.menus.length,0),supportedAlternativeMenus:records.reduce((s,x)=>s+x.menus.filter(y=>y.offeredAlternatives.length).length,0)};
 results.push({summary,records,allObservationsHash:createHash('sha256').update(JSON.stringify(allObservations)).digest('hex')});console.log(JSON.stringify(summary));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,results,authority:false},null,2)+'\n');
