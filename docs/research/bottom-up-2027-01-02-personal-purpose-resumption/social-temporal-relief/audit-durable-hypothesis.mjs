// Evaluate memory retrieval at later actually visible cue opportunities;
// source hypothesis was produced only by strict prior own timing and
// continuous observer sensor evidence. No future peer ground truth used.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {createPrivateHypothesisArchive} from './host/private-hypothesis-archive.mjs';
const [out,resultFile,...files]=process.argv.slice(2),rr=JSON.parse(fs.readFileSync(resultFile)),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),cue=o=>o?.appearance?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null,dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),reports=[];
for(const file of files){
 const d=read(file),r=rr.find(x=>x.rawSha256===d.rawSha256);a.ok(r);const scopes=new Map(),events=[];
 for(const p of r.records.filter(x=>x.strict.proposed&&x.strict.coverage.complete)){
  const c=p.read.candidate,w=c.witnesses[0],scope=Object.fromEntries(['actor','session','epoch','scene'].map(k=>[k,w[k]]));
  events.push({t:p.t,kind:'learn',scope,row:{...scope,identity:'observed-relief:'+p.t+':'+p.peer,kind:'visible-relief-source',source:c.target,cue:w.cue,peer:p.peer,at:p.at,possible:c.possibleAxes,tentative:true,guaranteed:false,provenance:'tentative-continuous-visible-source'}});
 }
 const slots=new Map();for(const e of events){const k=JSON.stringify(e.scope);if(!slots.has(k)){const m=createPrivateHypothesisArchive(e.scope,(_,x)=>x);slots.set(k,{scope:e.scope,model:m});}}
 for(const m of d.menus){const s=[...slots.values()].find(x=>x.scope.actor===m.view.actor&&x.scope.epoch===m.view.epoch&&x.scope.scene===m.view.scene)?.scope;if(s)events.push({t:m.t,kind:'menu',scope:s,m});}
 events.sort((a,b)=>a.t-b.t||(a.kind===b.kind?0:a.kind==='menu'?-1:1));
 const recalls=[],learned=[],counts={};for(const e of events){const s=e.scope,p=slots.get(JSON.stringify(s)).model;if(e.kind==='learn'){const z=p.receive(e.row);a.equal(z.reason,'retained-private-hypothesis');learned.push(e.row);continue;}
  const m=e.m;
  for(const o of m.view.objects.filter(x=>x.scene===s.scene&&x.count>0&&x.motion==='still'&&cue(x)&&!m.view.inventory.includes(x.id))){
   const z=p.recall({...s,at:m.at,target:o.id,cue:cue(o),kind:'visible-relief-source',present:true});if(z.reason!=='tentative-recalled-hypothesis')continue;
   a.equal(z.authority,false);a.equal(z.guaranteed,false);
   const near=dist(o.position,m.view.position)<=80,freshIdentity=!d.decisions.some(x=>x.actor===s.actor&&x.epoch===s.epoch&&x.t<m.t&&x.action?.targetId===o.id),offered=m.trace.choices.some((c,i)=>i>0&&i!==m.trace.sequence&&i!==m.trace.freeHand&&c.action?.targetId===o.id&&c.action.type==='inspect_object'&&m.trace.choices[0].score-c.score>=0&&m.trace.choices[0].score-c.score<=1.5);
   recalls.push({actor:s.actor,t:m.t,at:m.at,object:o.id,cue:cue(o),near,novel:freshIdentity,offered,earlierHypothesis:z});
  }
 }
 const old=recalls.filter(x=>x.earlierHypothesis.newestSeconds>180),oldReach=old.filter(x=>x.near),oldNovel=oldReach.filter(x=>x.novel),oldOffered=oldNovel.filter(x=>x.offered);reports.push({seed:d.site.ecologySeed,rawSha256:d.rawSha256,learned:learned.length,recalls:recalls.length,over180:old.length,over180Reach:oldReach.length,over180NewReach:oldNovel.length,over180NewOffered:oldOffered.length,learnedRecords:learned,recallRecords:recalls});console.log(JSON.stringify({seed:d.site.ecologySeed,learned:learned.length,recalls:recalls.length,over180:old.length,over180Reach:oldReach.length,over180NewReach:oldNovel.length,over180NewOffered:oldOffered.length},null,2));
}
fs.writeFileSync(out,JSON.stringify(reports,null,2)+'\n');
