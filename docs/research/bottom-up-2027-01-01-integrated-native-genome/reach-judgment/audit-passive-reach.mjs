import fs from 'node:fs';import a from 'node:assert/strict';
import {createEndpointReachMemory} from './endpoint-reach-memory.mjs';
import {attestEndpoint} from './native-endpoint-reach.mjs';
import {cue} from './peer-cue.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const modes=process.argv.slice(2);if(!modes.length)modes.push('active','withheld','natural');
const paths={active:'../native-adaptive-use/fresh/habitat-attention-memory-active-1.json',withheld:'../native-adaptive-use/fresh/habitat-attention-memory-withheld-1.json',natural:'../native-natural-life/fresh/habitat-natural-life-1.json'};
const horizons=[150,240,300],reach=DISCOVERY_RULES.reach,inc=(o,k)=>o[k]=(o[k]??0)+1,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),samePos=(a,b)=>a.x===b.x&&a.y===b.y;
const validObject=(o,f)=>o&&o.scene===f.scene&&cue(o)&&Number.isFinite(o.position.x)&&Number.isFinite(o.position.y)&&o.count>0;
const unique=(f,id)=>{const xs=f.objects.filter(x=>x.id===id);return xs.length===1&&validObject(xs[0],f)?xs[0]:null;};
const summarize=rows=>{const ks=['uniform','general','motion','context'];return {n:rows.length,prior:rows.filter(r=>r.p.counts.global.within+r.p.counts.global.outside>0).length,local:rows.filter(r=>r.p.counts.local.within+r.p.counts.local.outside>0).length,outside:rows.filter(r=>r.endpoint==='outside').length,defers:rows.filter(r=>r.p.defer).length,falseDefers:rows.filter(r=>r.p.defer&&r.endpoint==='within').length,score:Object.fromEntries(ks.map(k=>[k,rows.length?rows.reduce((s,r)=>s+(r.p[k]-(r.endpoint==='outside'?1:0))**2,0)/rows.length:null])),outsideMean:Object.fromEntries(ks.map(k=>{const xs=rows.filter(r=>r.endpoint==='outside');return [k,xs.length?xs.reduce((s,r)=>s+r.p[k],0)/xs.length:null];}))};};
let checks=0,results={};
for(const mode of modes){
 const j=JSON.parse(fs.readFileSync(paths[mode])),cutoff=mode==='natural'?480*60:-1,scopes=new Map(),counts={},passive=[],paid=[],losses=[];
 for(const f of j.frames){
  const id=JSON.stringify([f.actor,f.epoch,f.scene]);if(!scopes.has(id))scopes.set(id,{actor:f.actor,epoch:f.epoch,scene:f.scene,frames:new Map(),contacts:[]});
  const s=scopes.get(id);a(!s.frames.has(f.t));s.frames.set(f.t,f);checks++;
 }
 for(const c of j.contacts){const z=attestEndpoint(c.actorId,c);if(!z.ok)continue;const q=z.query,r=z.record,h=Math.round(DISCOVERY_RULES.durations[q.motor]*60);
  if(!horizons.includes(h)||Math.abs(c.completion.result.durationSeconds-h/60)>1e-8||!samePos(c.start.position,c.end.position))continue;
  const s=scopes.get(JSON.stringify([q.actor,q.epoch,q.scene]));if(s)s.contacts.push({t:c.t,h,q,r,geometry:z.geometry});
 }
 for(const s of scopes.values())for(const h of horizons){
  const scope={actor:s.actor,epoch:s.epoch,scene:s.scene,session:'private-local-frame:'+h};let permission=null,sequence=0;
  const mdl=createEndpointReachMemory(scope,(actor,r)=>actor===s.actor&&r===permission?r:null);
  const motor='time:'+h,events=[];
  for(const [t,f] of s.frames){
   if(t%h!==0||!f.awake||f.ownMotor.visibility!=='still')continue;
   for(const o of f.objects){
    if(unique(f,o.id)!==o||!['still','moving'].includes(o.motion)||dist(f.position,o.position)>reach)continue;
    const q={...scope,target:o.id,motor,motion:o.motion,margin:dist(f.position,o.position)<=reach/2?'inner':'outer'};
    if(t>cutoff)inc(counts,'window-start');
    // This is label eligibility only; it cannot enter the start forecast.
    let last=null,qualified=true;
    for(let i=t+15;i<=t+h;i+=15){
     const b=s.frames.get(i),v=b&&unique(b,o.id);
     if(!b||!b.awake||b.ownMotor.visibility!=='still'||!samePos(f.position,b.position)||!v||cue(v)!==cue(o)){qualified=false;break;}
     last=v;
    }
    if(!qualified){if(t>cutoff)inc(counts,'window-unknown');continue;}
    const endpoint=dist(f.position,last.position)<=reach?'within':'outside';
    // Predictions were requested at t, before the record is eligible at t+h.
    const w={q,t,h,endpoint};events.push({t,kind:'start',w},{t:t+h,kind:'end',w});
   }
  }
  for(const c of s.contacts.filter(c=>c.h===h))events.push({t:c.t,kind:'paid',c});
  events.sort((x,y)=>x.t-y.t||({start:0,paid:1,end:2}[x.kind]-{start:0,paid:1,end:2}[y.kind]));
  for(const e of events){
   const q=e.kind==='paid'?{...e.c.q,...scope,motor}:{...e.w.q};
   if(e.kind==='end'){
    permission={...q,sequence:++sequence,at:e.t/60,endpoint:e.w.endpoint};a.deepEqual(mdl.receive(permission),permission);permission=null;checks++;continue;
   }
   const p=mdl.predict({...q,sequence:sequence+1,at:e.t/60});a(p);checks++;
   const earlier=mdl.inspect().filter(x=>x.at<e.t/60);a(earlier.every(x=>x.sequence<=sequence));checks++;
   if(e.t<=cutoff)continue;
   if(e.kind==='start')passive.push({endpoint:e.w.endpoint,p,t:e.t,actor:s.actor,epoch:s.epoch,target:q.target,h});
   else {const r={endpoint:e.c.r.endpoint,p,t:e.t,actor:s.actor,epoch:s.epoch,target:q.target,h,geometry:e.c.geometry};paid.push(r);if(r.endpoint==='outside')losses.push(r);}
  }
 }
 results[mode]={cutoff,counts,passive:summarize(passive),paid:summarize(paid),byHorizon:Object.fromEntries(horizons.map(h=>[h,{passive:summarize(passive.filter(r=>r.h===h)),paid:summarize(paid.filter(r=>r.h===h))}])),losses};
}
const out={checks,results};fs.writeFileSync('passive-reach-'+modes.join('-')+'.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,results:Object.fromEntries(Object.entries(results).map(([k,v])=>[k,{counts:v.counts,passive:v.passive,paid:v.paid}]))},null,2));
