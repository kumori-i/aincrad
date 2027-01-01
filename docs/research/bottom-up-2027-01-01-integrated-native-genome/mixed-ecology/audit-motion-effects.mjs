import fs from 'node:fs';import a from 'node:assert/strict';import {validatePaidReceipt} from './fresh/paid-receipt.mjs';import {classifyTypedOutcome} from './fresh/typed-outcome.mjs';import {cue} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),panel=read('habitat-panel.json'),initialAnimals=new Set(read('habitat-animal-identities.json').map(a=>a.id)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),inc=(o,k)=>o[k]=(o[k]??0)+1,key=x=>JSON.stringify(x),states=new Set(['still','moving']);
const out={checks:0,sites:[],passive:null};
function qualify(c){
 const p=validatePaidReceipt(c.actorId,c);if(!p.ok)return null;
 const target=c.request.targetId,as=c.start.objects.filter(o=>o.id===target),bs=c.end.objects.filter(o=>o.id===target),a=as[0],b=bs[0];
 if(as.length!==1||bs.length!==1||!cue(a)||cue(a)!==cue(b)||a.scene!==b.scene||a.scene!==c.start.scene||a.count!==b.count||!states.has(a.motion)||!states.has(b.motion)||!same(c.start.inventory,c.end.inventory)||c.start.inventory.includes(target))return null;
 return {actor:c.actorId,session:p.token.session,epoch:p.token.epoch,scene:a.scene,target,cue:cue(a),motor:c.request.type,at:p.clock.endedAt,started:p.clock.startedAt,event:c.completion.eventId,before:a.motion,after:b.motion,positionChanged:!same(a.position,b.position),oldOutcome:classifyTypedOutcome(c.actorId,c).effect??'unknown'};
}
for(let i=0;i<panel.length;i++){
 const path='fresh/habitat-admission-withheld-'+i+'.json';if(!fs.existsSync(path)){out.sites.push({i,status:'pending'});continue;}
 const j=read(path),counts={},records=[],scores=[],animal={},history=new Map();
 for(const c of j.contacts){
  const r=qualify(c);if(!r){inc(counts,'unqualified');continue;}
  const k=key([r.actor,r.session,r.epoch,r.scene]),history0=history.get(k)??[];
  const distinct=rs=>[...new Map(rs.map(x=>[x.target,x])).values()];
  const previous=distinct(history0.filter(x=>x.at<r.started&&x.target!==r.target&&x.motor===r.motor&&x.before==='still'));
  if(r.before==='still'){
   const specific=previous.filter(x=>x.cue===r.cue),prob=xs=>(1+xs.filter(x=>x.after==='moving').length)/(2+xs.length),y=r.after==='moving'?1:0;
   if(specific.length){const a0=prob(previous),b0=prob(specific);scores.push({actor:r.actor,target:r.target,event:r.event,cue:r.cue,motor:r.motor,actual:y,prior:specific.map(x=>x.event),general:(a0-y)**2,specific:(b0-y)**2});}
  }
  inc(counts,r.before+'->'+r.after);inc(counts,'motor:'+r.motor+':'+r.before+'->'+r.after);
  if(initialAnimals.has(r.target))inc(animal,r.motor+':'+r.before+'->'+r.after);
  if(r.before!==r.after)records.push(r);
  history0.push(r);if(history0.length>128)history0.shift();history.set(k,history0);out.checks++;
 }
 out.sites.push({i,status:'observed',counts,animal,motionTransitions:records,scores:scores.length,scoreMean:scores.length?{general:scores.reduce((s,x)=>s+x.general,0)/scores.length,specific:scores.reduce((s,x)=>s+x.specific,0)/scores.length}:null});
}
if(fs.existsSync('fresh/habitat-local-sense-0.json')){
 const j=read('fresh/habitat-local-sense-0.json'),frames=new Map(j.localFrames.map(f=>[key([f.actor,f.t]),f])),counts={},onsets=[],seen=new Set();
 for(const f of j.localFrames){
  if(f.t%240!==0||f.t+240>j.seconds*60||!f.awake)continue;
  for(const o of f.objects){
   const k=cue(o);if(o.motion!=='still'||!k||f.inventory.includes(o.id)||!initialAnimals.has(o.id))continue;
   if(j.contacts.some(c=>c.actorId===f.actor&&c.request.targetId===o.id&&c.t<=f.t+240&&c.endTick>=f.t))continue;
   const track=[];let ok=true;
   for(let t=f.t;t<=f.t+240;t+=15){const z=frames.get(key([f.actor,t])),as=z?.objects.filter(x=>x.id===o.id)??[];if(!z?.awake||z.epoch!==f.epoch||z.scene!==f.scene||as.length!==1||cue(as[0])!==k||!states.has(as[0].motion)||z.inventory.includes(o.id)){ok=false;break;}track.push(as[0]);}
   if(!ok){inc(counts,'unqualified-passive');continue;}
   inc(counts,track.at(-1).motion==='moving'?'still->moving':'still->still');seen.add(f.actor+':'+o.id);if(track.at(-1).motion==='moving')onsets.push({actor:f.actor,t:f.t,target:o.id,cue:k});out.checks++;
  }
 }
 out.passive={counts,distinctActorTargets:seen.size,onsets};
}
fs.writeFileSync('motion-effects-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,sites:out.sites.map(s=>({...s,motionTransitions:s.motionTransitions?.length})),passive:out.passive?{...out.passive,onsets:out.passive.onsets.length}:null},null,2));
