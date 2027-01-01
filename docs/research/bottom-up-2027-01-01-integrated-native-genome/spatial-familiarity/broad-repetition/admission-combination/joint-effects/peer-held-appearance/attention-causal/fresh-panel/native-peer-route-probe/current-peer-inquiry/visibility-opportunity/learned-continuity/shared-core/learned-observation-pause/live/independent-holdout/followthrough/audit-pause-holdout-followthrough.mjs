import fs from 'node:fs';import a from 'node:assert/strict';import {observePeerNewHeldAppearance} from './peer-new-held-appearance.mjs';import {visibleCustodyTransition} from './visible-custody-transition.mjs';import {observedChange} from './peer-cue.mjs';import {attest} from './native-prediction-port.mjs';
const [proof,...runs]=process.argv.slice(3).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},key=JSON.stringify,same=(x,y)=>key(x)===key(y);
for(const d of runs){eq(d.site.ecologySeed,proof.seed);eq(d.proofDiagnostics.length,0);}
if(!proof.gate){const z={checks,seed:proof.seed,authority:false,gate:null,reason:'no-genuine-choice'};fs.writeFileSync(process.argv[2],JSON.stringify(z,null,2)+'\n');console.log(JSON.stringify(z));process.exit(0);}
const g=proof.gate,s=g.scope,start=g.t,end=start+300;
function evidence(d){
 const frames=d.frames.filter(f=>f.actor===s.actor&&f.epoch===s.epoch&&f.scene===s.scene&&f.t>=start&&f.t<=end),contacts=d.contacts.filter(c=>c.actorId===s.actor&&c.completion.token.epoch===s.epoch&&c.start.scene===s.scene),byToken=new Map(),events=[];
 for(const r of d.rows.filter(x=>x.actorId===s.actor&&x.row.token.session===s.session&&x.row.token.epoch===s.epoch)){const k=key(r.row.token);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(r);}
 const running=[];for(const rr of byToken.values()){const req=rr.find(x=>x.row.kind==='request'),dis=rr.find(x=>x.row.kind==='dispatch-return'),fin=rr.find(x=>x.row.kind==='completion'||x.row.kind==='censored');if(req?.row.start.scene===s.scene&&dis?.row.admitted&&!dis.row.threw&&['strike','pull','grasp','inspect_object'].includes(dis.row.normalizedRequest?.type)&&dis.row.normalizedRequest.targetId)running.push({start:dis.t,end:fin?.t??Infinity,target:dis.row.normalizedRequest.targetId});}
 for(let i=1;i<frames.length;i++){const a0=frames[i-1],b=frames[i];if(!a0.awake||!b.awake||!a0.peer?.id||a0.peer.id!==b.peer?.id||a0.ownLocalContact?.visibility==='radius'||b.ownLocalContact?.visibility==='radius')continue;
 const own=[...contacts.filter(c=>c.t<=b.t&&c.endTick>a0.t).map(c=>c.request.targetId),...running.filter(x=>x.start<=b.t&&x.end>b.t).map(x=>x.target)],types=[];
 const held=observePeerNewHeldAppearance(a0,b,own.length>0);if(held.reason==='new-visible-peer-held-item')types.push({type:'new-held-appearance',source:null,output:held.target,cue:held.cue});
 const custody=visibleCustodyTransition(a0,b,own);if(custody.reason==='visible-custody-transition')types.push({type:'same-source-custody',source:custody.source,cue:custody.cue});
 const change=observedChange(a0,b,own);if(change.reason==='visible-change-near-peer')types.push({type:'visible-source-change',source:change.source,cue:change.appearance});
 if(types.length)events.push({at:b.at,t:b.t,begin:a0.t,types});
 }
 const port=d.observedChangeLive.find(x=>same(x.scope,s));ok(port);const expected=port.witnesses.filter(w=>w.begin>=start&&w.end<=end);
 eq(events.map(e=>({begin:e.begin,end:e.t,types:e.types.map(x=>x.type)})),expected.map(e=>({begin:e.begin,end:e.end,types:e.types})));
 return {events,contacts};
}
const arms=runs.map(d=>({arm:d.pauseArm,...evidence(d)}));eq(arms[1].events,arms[2].events);
const extra=[];for(const e of arms[0].events)for(const c of e.types){const matching=arms[1].events.some(x=>x.types.some(y=>y.type===c.type&&y.cue===c.cue&&(c.source===null||y.source===c.source)));if(matching)continue;const results=[];
 for(const r of arms){
  const earlier=r.contacts.map(c0=>({c:c0,r:attest(s.actor,c0)})).filter(x=>x.r&&x.r.at<e.at&&x.r.cue===c.cue).map(x=>({target:x.r.target,motor:x.r.motor,effect:x.r.effect,paid:x.r.paid,at:x.r.at}));
  const later=r.contacts.filter(c0=>c0.t>e.t&&c0.t<=e.t+7200).map(c0=>({c:c0,r:attest(s.actor,c0)})).filter(x=>x.r&&(x.r.target===c.source||x.r.cue===c.cue)).map(x=>({t:x.c.t,target:x.r.target,cue:x.r.cue,motor:x.r.motor,effect:x.r.effect,paid:x.r.paid,at:x.r.at,event:x.r.event}));
  results.push({arm:r.arm,priorOwn:earlier,laterOwn:later});
 }
 extra.push({at:e.at,observed:c,arms:results,authority:false});
}
const result={checks,seed:proof.seed,authority:false,gate:{actor:s.actor,at:g.at},arms:arms.map(({arm,events})=>({arm,events})),extra,interpretation:extra.length?'additional personally witnessed cue, later associations descriptive':'no additional witnessed cue versus matched controls'};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
