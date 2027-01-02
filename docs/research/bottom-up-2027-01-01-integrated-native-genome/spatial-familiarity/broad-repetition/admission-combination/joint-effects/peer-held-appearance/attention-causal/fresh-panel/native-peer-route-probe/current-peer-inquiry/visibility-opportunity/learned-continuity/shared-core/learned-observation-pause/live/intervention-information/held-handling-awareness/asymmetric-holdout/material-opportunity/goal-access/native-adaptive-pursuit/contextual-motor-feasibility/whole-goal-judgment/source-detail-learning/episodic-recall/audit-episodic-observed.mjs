import fs from 'node:fs';import a from 'node:assert/strict';import {createPrivateObservedSourceOutput} from './private-observed-source-output.mjs';import {createPrivateSourceOutputMemory} from './private-source-output-memory.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
let checks=0;const ok=x=>{a.ok(x);checks++;},eq=(x,y)=>{a.deepEqual(x,y);checks++;},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),all=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),scopes=d.heldGestureLive.map(x=>x.scope),own=[];
 for(const c of d.contacts){const p=classifyTypedOutcome(c.actorId,c);if(!p.ok||!['material-detached','custody-acquired'].includes(p.effect))continue;const source=c.start.objects.find(o=>o.id===c.request.targetId),output=p.effect==='material-detached'?p.evidence.successor:p.evidence.sourceAfter;if(!source||!output||!cue(source)||!cue(output))continue;
  const scope={actor:c.actorId,session:c.begin.token.session,epoch:c.begin.token.epoch,scene:c.start.scene};own.push({scope,reach:dist(c.start.position,source.position),endTick:c.endTick,startTick:c.t,effect:p.effect,event:String(p.eventId),source:source.id,sourceCue:cue(source),detail:typeof source.appearance.details==='string'&&source.appearance.details?source.appearance.details:null,motor:c.request.type,output:output.id,outputCue:cue(output),startedAt:p.clock.startedAt,completedAt:p.clock.endedAt,paid:p.clock.paidSeconds});
 }
 const observed=[],counts={};const reason=k=>counts[k]=(counts[k]??0)+1;
 for(const s0 of scopes){const fs=d.frames.filter(f=>f.actor===s0.actor&&f.epoch===s0.epoch),actor=s0.actor;
  for(let i=1;i<fs.length-1;i++){const b=fs[i-1],n=fs[i],after=fs[i+1];
   if(!b.awake||!n.awake||!after.awake||b.scene!==n.scene||n.scene!==after.scene||n.t-b.t!==15||after.t-n.t!==15||!b.peer||n.peer?.id!==b.peer.id||after.peer?.id!==b.peer.id||dist(b.position,n.position)>1e-6||dist(n.position,after.position)>1e-6||b.peerMotor?.visibility!=='pose')continue;
   const changes=b.objects.filter(x=>x.count>0).flatMap(x=>{const y=n.objects.find(o=>o.id===x.id);return y&&same(x.position,y.position)&&cue(x)===cue(y)&&y.count===x.count-1?[{x,y}]:[]});
   if(changes.length!==1){if(changes.length>1)reason('ambiguous-decrement');continue;}
   reason('visible-single-source-decrement');const {x:source,y:remaining}=changes[0];
   const outputs=n.objects.filter(o=>o.count>0&&o.motion==='still'&&cue(o)&&o.id!==source.id&&!b.objects.some(q=>q.id===o.id)&&dist(o.position,source.position)<=1e-6&&after.objects.some(q=>q.id===o.id&&cue(q)===cue(o)&&same(q.position,o.position))&&!(n.grips??[]).some(g=>g.visibility==='occupied'&&g.body?.id===o.id));
   if(outputs.length!==1){reason('no-unique-persistent-co-located-output');continue;}
   const out=outputs[0],priorReach=own.filter(r=>r.scope.actor===actor&&r.scope.session===s0.session&&r.scope.epoch===s0.epoch&&r.scope.scene===b.scene&&r.endTick<b.t);
   if(!priorReach.length||dist(b.peer.position,source.position)>Math.max(...priorReach.map(x=>x.reach))+1e-6){reason('outside-earlier-own-reach');continue;}
   // Observer knows its own action history; never infer from peer's request.
   const ownOverlap=d.contacts.some(c=>c.actorId===actor&&c.request.targetId===source.id&&c.t<=n.t&&c.endTick>b.t)||d.decisions.some(c=>c.actor===actor&&c.action?.targetId===source.id&&c.t>b.t&&c.t<=n.t);
   if(ownOverlap){reason('own-operation-overlap');continue;}
   const visible=d.menus.filter(m=>m.view.actor===actor&&m.view.epoch===s0.epoch&&m.view.scene===b.scene&&m.t<=n.t&&n.t-m.t<=600&&m.view.objects.some(o=>o.id===source.id&&cue(o)===cue(source))).at(-1),appearance=visible?.view.objects.find(o=>o.id===source.id)?.appearance,detail=typeof appearance?.details==='string'&&appearance.details?appearance.details:null;
   const e={actor,session:s0.session,epoch:s0.epoch,scene:b.scene,event:String(n.t)+':'+source.id,peer:b.peer.id,source:source.id,sourceCue:cue(source),detail,output:out.id,outputCue:cue(out),at:after.at,continuous:true,provenance:'visible-cochange-not-own-experience'};
   // Native peer outcome only for separate ground-truth assessment.
   const actual=own.find(y=>y.scope.actor===b.peer.id&&y.scope.scene===b.scene&&y.effect==='material-detached'&&y.endTick>b.t&&y.endTick<=n.t&&y.source===source.id&&y.output===out.id)??null;
   const label=d.contacts.find(c=>c.actorId===b.peer.id&&c.endTick>b.t&&c.endTick<=n.t&&c.request.targetId===source.id&&c.completion.result?.ok&&[c.completion.result.resultObjectId,c.completion.result.materialId].includes(out.id))??null;
   observed.push({r:e,t:n.t,priorReach:priorReach.map(x=>({event:x.event,reach:x.reach})),detailSeenTick:visible?.t??null,actual:actual&&{source:actual.source,output:actual.output,outputCue:actual.outputCue,event:actual.event},label:label&&{source:label.request.targetId,event:label.completion.eventId,motor:label.request.type,terminal:label.completion.result.code}});
   reason('retained-candidate');
  }
 }
 const models=new Map(),selfModels=new Map(),k=s=>JSON.stringify([s.actor,s.session,s.epoch,s.scene]),factory=(db,scope,make)=>{const t=k(scope);if(!db.has(t)){let permit=null;const m=make(scope,(_,e)=>e===permit?e:null);db.set(t,{m,receive(e){permit=e;try{return m.receive(e);}finally{permit=null;}}});}return db.get(t);};
 const events=[],queries=[],oldQueries=[],episodicQueries=[];for(const w of observed)events.push({at:w.r.at,kind:'observed',w});for(const r of own.filter(r=>r.effect==='material-detached')){events.push({at:r.startedAt,kind:'query',r},{at:r.completedAt,kind:'self',r});}
 events.sort((a,b)=>a.at-b.at||({query:0,self:1,observed:2}[a.kind]-{query:0,self:1,observed:2}[b.kind]));
 for(const e of events){if(e.kind==='observed'){eq(factory(models,e.w.r,createPrivateObservedSourceOutput).receive(e.w.r).reason,'retained-tentative-observed-source-output');continue;}
  const r=e.r,s=r.scope,self=factory(selfModels,s,createPrivateSourceOutputMemory);
  if(e.kind==='self'){const out={...s,event:r.event,source:r.source,sourceCue:r.sourceCue,detail:r.detail,motor:r.motor,output:r.output,outputCue:r.outputCue,startedAt:r.startedAt,completedAt:r.completedAt,paid:r.paid};eq(self.receive(out).reason,'retained-own-source-output');continue;}
  const q={...s,source:r.source,sourceCue:r.sourceCue,detail:r.detail,motor:r.motor,at:r.startedAt},ownP=self.m.read(q),episode=self.m.readEpisodic(q),obs=factory(models,s,createPrivateObservedSourceOutput),peerP=obs.m.read(q),durable=obs.m.readConsolidated(q);
  if(episode.reason==='own-source-episodic-expectation'){
    eq(episode.authority,false);eq(episode.availability,'unknown');for(const id of episode.events){const prev=self.m.inspect().find(x=>x.event===id);ok(prev&&prev.completedAt<q.at&&prev.actor===s.actor&&prev.source===q.source&&prev.motor===q.motor);}
    episodicQueries.push({actor:s.actor,at:q.at,t:r.startTick,source:r.source,motor:r.motor,actual:r.outputCue,episode,own:ownP,correct:episode.top===r.outputCue,ownDetailCorrect:ownP.detail?.top===r.outputCue});
  }
  if(durable.reason==='consolidated-observed-source-output'){
    eq(peerP.reason,'no-prior-visible-relation');eq(durable.availability,'unknown');eq(durable.authority,false);ok(durable.newestSeconds>300);
    for(const id of durable.options.flatMap(x=>x.events)){const prev=obs.m.inspect().find(x=>x.event===id);ok(prev&&prev.at<q.at&&prev.actor===s.actor);}
    oldQueries.push({actor:s.actor,t:r.startTick,at:r.startedAt,source:r.source,detail:r.detail,own:ownP,episode,durable,actual:r.outputCue,correct:durable.top===r.outputCue,ownDetailCorrect:ownP.detail?.top===r.outputCue});
  }else eq(durable,peerP);
  if(peerP.reason==='tentative-observed-source-output'){
   for(const id of peerP.options.flatMap(x=>x.events)){const prev=obs.m.inspect().find(x=>x.event===id);ok(prev&&prev.at<q.at&&prev.actor===s.actor);}
   queries.push({actor:s.actor,t:r.startTick,at:r.startedAt,source:r.source,detail:r.detail,own:ownP,peer:peerP,actual:r.outputCue,correct:peerP.top===r.outputCue,ownCoarseCorrect:ownP.basic?.top===r.outputCue});
  }
 }
 const uncertain=queries.filter(x=>x.own.unseenVisibleDetail),r={seed:d.site.ecologySeed,arm:d.detailArm??d.routeArm,counts,observations:observed.length,strictVerified:observed.filter(w=>w.actual).length,consistentTerminal:observed.filter(w=>w.label).length,detailVisible:observed.filter(w=>w.r.detail).length,ownQueries:queries.length,peerCorrect:queries.filter(q=>q.correct).length,ownUncertainQueries:uncertain.length,peerCorrectWhenOwnDetailUnseen:uncertain.filter(x=>x.correct).length,ownCoarseCorrectWhenDetailUnseen:uncertain.filter(x=>x.ownCoarseCorrect).length,observed,queries,oldQueries,episodicQueries};all.push(r);console.log(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k])=>!['observed','queries','oldQueries','episodicQueries'].includes(k)))));
}
const total={checks,lives:all.length,episodicQueries:all.reduce((s,l)=>s+l.episodicQueries.length,0),episodicCorrect:all.reduce((s,l)=>s+l.episodicQueries.filter(x=>x.correct).length,0),episodicAbstractCorrect:all.reduce((s,l)=>s+l.episodicQueries.filter(x=>x.ownDetailCorrect).length,0),oldOwnEpisodeCorrect:all.reduce((s,l)=>s+l.oldQueries.filter(x=>x.episode.top===x.actual).length,0),oldQueries:all.reduce((s,l)=>s+l.oldQueries.length,0),oldCorrect:all.reduce((s,l)=>s+l.oldQueries.filter(x=>x.correct).length,0),oldOwnDetailCorrect:all.reduce((s,l)=>s+l.oldQueries.filter(x=>x.ownDetailCorrect).length,0)};for(const k of ['observations','strictVerified','consistentTerminal','detailVisible','ownQueries','peerCorrect','ownUncertainQueries','peerCorrectWhenOwnDetailUnseen','ownCoarseCorrectWhenDetailUnseen'])total[k]=all.reduce((s,x)=>s+x[k],0);fs.writeFileSync(process.argv[2],JSON.stringify({total,lives:all},null,2)+'\n');console.log(JSON.stringify(total));
