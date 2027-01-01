import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './native-prediction-port.mjs';import {cue} from './peer-cue.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},out=[];
for(let i=3;i<process.argv.length;i+=2){const d=JSON.parse(fs.readFileSync(process.argv[i])),p=JSON.parse(fs.readFileSync(process.argv[i+1]));eq(p.out.length,1);eq(p.out[0].seed,d.site.ecologySeed);const records=[];
 for(const actor of p.out[0].results)for(const x of actor.opportunities){
  const m=d.menus.find(m=>m.view.actor===x.actor&&m.t===x.t);ok(m?.actualMatch);eq(m.actual,x.baseAction);
  const q=d.peerRouteQueries.find(q=>q.actor===x.actor&&q.t===x.t);ok(q);
  const earlier=d.contacts.filter(c=>c.actorId===x.actor&&c.endTick<x.t).map(c=>attest(x.actor,c)).filter(r=>r&&r.session===q.scope.session&&r.epoch===q.scope.epoch&&r.scene===q.scope.scene&&r.at<q.at);
  function evidence(action){const target=m.view.objects.find(v=>v.id===action.targetId&&v.scene===q.scope.scene);if(!target)return {known:false,appearance:null,positive:[]};const k=cue(target);const r=earlier.filter(e=>e.target!==target.id&&e.cue===k&&e.motor===action.type&&['material-detached','custody-acquired'].includes(e.effect));return {known:r.length>0,appearance:k,positive:r.map(e=>({target:e.target,motor:e.motor,effect:e.effect,event:e.event,at:e.at}))};}
  const base=evidence(x.baseAction),candidate=evidence(x.candidateAction),reason=base.known&&!candidate.known?'preserve-generalizable-own-physical-effect':base.known&&candidate.known?'both-earlier-physical-support':!base.known&&candidate.known?'alternative-has-earlier-physical-support':'no-earlier-physical-effect-support';
  records.push({actor:x.actor,t:x.t,horizon:x.horizon,baseAction:x.baseAction,candidateAction:x.candidateAction,base,candidate,reason,authority:false});
 }
 out.push({seed:d.site.ecologySeed,arm:d.pauseArm??'ordinary-baseline',records});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(r=>({seed:r.seed,records:r.records.map(x=>({actor:x.actor,t:x.t,reason:x.reason,basePositive:x.base.positive.length,candidatePositive:x.candidate.positive.length}))}))}));
