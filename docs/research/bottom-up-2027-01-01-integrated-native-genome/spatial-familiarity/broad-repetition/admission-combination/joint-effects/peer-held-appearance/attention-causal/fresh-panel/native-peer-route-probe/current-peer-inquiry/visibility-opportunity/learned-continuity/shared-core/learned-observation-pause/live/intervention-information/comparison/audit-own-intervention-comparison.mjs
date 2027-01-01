import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnInterventionInformationMemory} from './own-intervention-information.mjs';import {compareOwnInterventionInformation} from './compare-own-intervention-information.mjs';
const key=JSON.stringify,same=(x,y)=>key(x)===key(y),out=[];let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},inc=(o,k)=>o[k]=(o[k]??0)+1;
const safe=b=>b&&b.overall==='settled'&&['content','peckish'].includes(b.hunger)&&b.thirst==='quenched'&&['steady','waning'].includes(b.energy)&&b.thermal==='comfortable'&&['easy breathing','breathing hard'].includes(b.stamina)&&['fresh','tired'].includes(b.fatigue)&&['alert','drowsy'].includes(b.sleepiness)&&b.pain==='none'&&b.sleep==='awake',allowed=new Set(['move','inspect_object','strike','pull','grasp','catch']);
for(let i=3;i<process.argv.length;i+=2){
 const d=JSON.parse(fs.readFileSync(process.argv[i])),proof=JSON.parse(fs.readFileSync(process.argv[i+1]));eq(d.site.ecologySeed,proof.seed);eq(proof.authority,false);
 const qBy=new Map(d.peerRouteQueries.map(q=>[key([q.actor,q.t]),q])),mBy=new Map(d.menus.map(m=>[key([m.view.actor,m.t]),m])),results=[];
 for(const p of proof.scopes){if(!p.counts)continue;const live=d.interventionLive.find(x=>same(x.scope,p.scope)),s=p.scope,h=p.horizon;ok(live);const records=live.records.filter(x=>x.horizon===h).map(x=>x.record),predictions=live.predictions.filter(x=>x.horizon===h);let allowedReceipt=null;
  const mem=createOwnInterventionInformationMemory(s,h,(_,x)=>allowedReceipt===x?x:null),counts={menus:0,safeMenus:0,alternativeTypes:0,attemptedAlternatives:0,byReason:{}},timeline=[],opportunities=[];
  for(const r of records)timeline.push({t:r.recognizedTick,kind:'learn',r});
  for(const v of predictions)timeline.push({t:v.t,kind:'query',v});
  timeline.sort((a,b)=>a.t-b.t||(a.kind===b.kind?0:a.kind==='query'?-1:1));
  for(const e of timeline){
   if(e.kind==='learn'){allowedReceipt=e.r;const z=mem.receive(e.r);allowedReceipt=null;eq(z.reason,'retained-own-completed-intervention');continue;}
   const v=e.v,q=qBy.get(key([s.actor,v.t])),m=mBy.get(key([s.actor,v.t]));ok(q&&m.actualMatch);eq(m.actual.type,v.action);counts.menus++;
   const query={...s,t:v.t,source:v.source,context:v.context,observed:true,action:v.action},base=mem.predict(query);eq(base,v.prediction);
   const target=q.base.action.targetId??q.base.origin?.objectId??null,known=!!target&&m.records.some(x=>x.actor===s.actor&&x.session===s.session&&x.epoch===s.epoch&&x.at<q.at&&x.target===target&&x.kind==='change'&&(q.base.action.type==='move'||x.verb===q.base.action.type));
   const protectedChoice=q.protected||!safe(q.body)||!same(m.actual,q.base.action)||!allowed.has(m.actual.type);if(!protectedChoice&&!known)counts.safeMenus++;
   const byType=new Map();for(const x of m.trace.choices){if(x.action.type===v.action||!allowed.has(x.action.type))continue;const prior=byType.get(x.action.type);if(!prior||prior.score<x.score)byType.set(x.action.type,x);}
   for(const [action,opt] of byType){counts.alternativeTypes++;const candidate=mem.predict({...query,action});if(candidate.reason==='own-intervention-information-estimate'&&base.reason==='own-intervention-information-estimate')counts.attemptedAlternatives++;
    const z=compareOwnInterventionInformation(base,candidate,{protectedChoice,knownUseful:known,nativeGap:q.base.score-opt.score});eq(z.authority,false);inc(counts.byReason,z.reason);
    if(z.reason==='candidate-own-information-dominance'){const later=records.find(r=>r.decisionTick===v.t);opportunities.push({actor:s.actor,t:v.t,horizon:h,baseAction:m.actual,candidateAction:opt.action,z,incumbentWitness:later?.eventOccurred??null,authority:false});}
   }
  }
  results.push({actor:s.actor,horizon:h,counts,opportunities});
 }
 out.push({seed:d.site.ecologySeed,arm:d.pauseArm??'ordinary-baseline',results});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(r=>({seed:r.seed,arm:r.arm,results:r.results.map(x=>({actor:x.actor,horizon:x.horizon,counts:x.counts,opportunities:x.opportunities.length}))}))}));
