import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRadialMemory,radialSegments,radialVector} from './radial-memory.mjs';import {createPrefixMemory,prefixWindows} from './prefix-memory.mjs';import {ownMotionProof} from './own-motion-proof.mjs';import {observedChange,cue} from './peer-cue.mjs';import {directedPrefixWindows} from './directed-prefix-portable.mjs';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const paths={seed0:'../native-seeded-habitat/fresh/seeded-admission-withheld-0.json',seed1:'../native-seeded-habitat/fresh/seeded-admission-withheld-1.json',long:'../native-seeded-long/fresh/seeded-long-0.json'},modes=process.argv.slice(2),inc=(o,k)=>o[k]=(o[k]??0)+1,key=x=>JSON.stringify(x),motors=new Set(['pull','grasp','strike']);
if(!modes.length)modes.push('seed0','seed1','long');let checks=0,results={};
for(const mode of modes){
 const j=JSON.parse(fs.readFileSync(paths[mode])),scopes=new Map(),ownLearned=[],localFull=[],localPrefix=[],directedFull=[],directedPrefix=[],changes=[],stats={};
 const contacts=j.contacts.filter(c=>motors.has(c.request?.type)),truth=(z,complete)=>contacts.filter(c=>c.actorId===z.peer&&c.start.scene===z.scene&&c.t>=z.begin&&c.t<z.first&&c.endTick>z.last&&(!complete||c.endTick<=z.end));
 for(const f of j.frames){
  const k=key([f.actor,f.epoch,f.scene]);if(!scopes.has(k))scopes.set(k,{frames:[],localContacts:[],full:createRadialMemory(f.actor,f.epoch,f.scene),prefix:createPrefixMemory(f.actor,f.epoch,f.scene)});
  const o=scopes.get(k),frames=o.frames,previous=frames.at(-1);frames.push(f);if(frames.length>256)frames.shift();
  for(const c of contacts.filter(c=>c.actorId===f.actor&&c.completion.token.epoch===f.epoch&&c.start.scene===f.scene&&c.endTick<=f.t&&(!previous||c.endTick>previous.t))){o.localContacts.push(c);if(o.localContacts.length>64)o.localContacts.shift();}
  for(const z of radialSegments(frames,'own').segments.filter(z=>z.end===f.t)){
   const cs=o.localContacts.filter(c=>c.t>=z.begin&&c.t<z.first&&c.endTick>z.last&&c.endTick<=z.end);if(cs.length!==1)continue;
   const p=ownMotionProof(z,cs[0]);if(!p||!radialVector(z.samples))continue;
   a(o.full.remember(z,p).ok);a(o.prefix.remember(z,p));checks+=2;ownLearned.push({actor:f.actor,scene:f.scene,t:f.t,event:p.event,label:p.command,source:z.source});
  }
  for(const z of radialSegments(frames,'peer').segments.filter(z=>z.end===f.t)){
   const all=o.full.recognize(z),directed=o.full.recognize(z,{directedOnly:true}),base={actor:f.actor,peer:z.peer,scene:f.scene,t:f.t,begin:z.begin,all,directed};
   if(z.source==='local'){localFull.push(base);continue;}
   const cs=truth(z,true),target=cs.length===1?cs[0]:null;
   const row={...base,truth:target?{motor:target.request.type,source:target.request.targetId,t:target.t,end:target.endTick}:null};directedFull.push(row);
   // Only the visible same-source decrement and nearby peer geometry may pair
   // with the privately calibrated full recognition. Truth is not consulted.
   const ownTargets=j.decisions.filter(d=>d.actor===f.actor&&d.epoch===f.epoch&&d.t>=previous?.t&&d.t<=f.t&&d.action.targetId).map(d=>d.action.targetId);ownTargets.push(...contacts.filter(c=>c.actorId===f.actor&&c.completion.token.epoch===f.epoch&&c.t<=f.t&&c.endTick>=previous?.t).map(c=>c.request.targetId));
   const c=observedChange(previous,f,ownTargets);
   if(c.reason==='visible-change-near-peer'&&directed.calibrated.label){changes.push({...c,motor:directed.calibrated.label,recognition:directed.calibrated,truth:row.truth});}
  }
  for(const z of prefixWindows(frames,'peer').windows.filter(z=>z.last===f.t)){
   const all=o.prefix.recognize(z),directed=o.prefix.recognize(z,{directedOnly:true});localPrefix.push({actor:f.actor,peer:z.peer,scene:f.scene,t:f.t,begin:z.begin,observedFirst:z.first,all,directed});
  }
  for(const z of directedPrefixWindows(frames,'peer').filter(z=>z.last===f.t)){
   const all=o.prefix.recognize(z),directed=o.prefix.recognize(z,{directedOnly:true}),cs=truth(z,false),target=cs.length===1?cs[0]:null;
   directedPrefix.push({actor:f.actor,peer:z.peer,scene:f.scene,t:f.t,begin:z.begin,observedFirst:z.first,all,directed,truth:target?{motor:target.request.type,source:target.request.targetId,t:target.t,end:target.endTick}:null});
  }
 }
 a.deepEqual(ownLearned,j.radialLearned,'own training parity');a.deepEqual(localFull,j.radialFull,'local full parity');a.deepEqual(localPrefix,j.radialPrefix,'local prefix parity');checks+=3;
 function score(rows,full){const x={};for(const r of rows){if(!r.truth){inc(x,'unknown-truth');continue;}for(const v of ['all','directed']){const label=full?r[v].calibrated.label:r[v].label;inc(x,v+':'+(!label?'abstain':label===r.truth.motor?'correct':'wrong'));}}return x;}
 const first=new Map();for(const r of directedPrefix){if(!r.truth||!r.directed.label)continue;const id=key([r.actor,r.peer,r.begin]);if(!first.has(id))first.set(id,r);}
 for(const c of changes){const later=j.decisions.filter(d=>d.actor===c.observer&&d.epoch===c.epoch&&d.t>c.t&&d.action.targetId===c.source);c.nextOwnAction=later[0]??null;c.nextOwnRecognizedMotor=later.find(d=>d.action.type===c.motor)??null;}
 const project=({truth,...rest})=>rest,changeProject=({truth,nextOwnAction,nextOwnRecognizedMotor,...rest})=>rest;
 const compactFull=r=>({...r,all:{calibrated:Object.fromEntries(Object.entries(r.all.calibrated).filter(([k])=>k!=='calibration'))},directed:{calibrated:Object.fromEntries(Object.entries(r.directed.calibrated).filter(([k])=>k!=='calibration'))}});
 const compactPrefix=r=>({...r,all:{label:r.all.label,reason:r.all.reason},directed:{label:r.directed.label,reason:r.directed.reason}});
 const raw=process.env.DIRECTED_AUDIT_RAW==='1';
 results[mode]={hashes:{directedFull:digest(directedFull.map(project)),directedPrefix:digest(directedPrefix.map(project)),directedChanges:digest(changes.map(changeProject))},ownLearned:ownLearned.length,localFull:localFull.length,localPrefix:localPrefix.length,directedFull:directedFull.length,directedPrefix:directedPrefix.length,fullScores:score(directedFull,true),prefixScores:score(directedPrefix,false),firstPrefix:score([...first.values()],false),fullExamples:raw?directedFull:directedFull.map(compactFull),firstExamples:raw?[...first.values()]:[...first.values()].map(compactPrefix),changes};
}
const out={checks,results};fs.writeFileSync('directed-portable-'+modes.join('-')+'.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,results:Object.fromEntries(Object.entries(results).map(([k,v])=>[k,{ownLearned:v.ownLearned,localFull:v.localFull,localPrefix:v.localPrefix,directedFull:v.directedFull,directedPrefix:v.directedPrefix,fullScores:v.fullScores,prefixScores:v.prefixScores,firstPrefix:v.firstPrefix,changes:v.changes.length,carcass:v.changes.filter(c=>c.cue?.includes('still furry body')||c.appearance?.includes('still furry body'))}]))},null,2));
