import fs from 'node:fs';import a from 'node:assert/strict';
import {bindVisibleCustodyMotor,bindVisibleCustodyMotorWithResolvedIdentity,createTentativeCustodyMotorMemory} from './bind-visible-custody-motor.mjs';
import {visibleCustodyTransition} from './visible-custody-transition.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {attest} from './native-prediction-port.mjs';
import {cue} from './peer-cue.mjs';
const key=JSON.stringify,inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const bind=process.env.CUSTODY_BINDING_IDENTITY==='1'?bindVisibleCustodyMotorWithResolvedIdentity:bindVisibleCustodyMotor;
const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),counts={},rows=[],models=new Map(),frames=Object.groupBy(d.frames,x=>x.actor);
 let guardsRun=false;
 for(const h of d.stateHypotheses){
  const token=d.rows.findLast(x=>x.actorId===h.observer&&x.t<h.begin)?.row.token;
  if(!token||token.epoch!==h.epoch){inc(counts,'missing-own-scope');continue;}
  const s={actor:h.observer,session:token.session,epoch:h.epoch,scene:h.scene};
  const r=d.radialFull.find(x=>x.actor===h.observer&&x.peer===h.peer&&x.t===h.t);
  const fr=r?frames[h.observer].filter(x=>x.t>=r.begin&&x.t<=r.t):[];
  const ownEpisodes=d.contacts.filter(c=>c.actorId===h.observer&&c.completion.token.session===s.session&&c.completion.token.epoch===s.epoch&&c.start.scene===s.scene).map(c=>({actor:h.observer,epoch:h.epoch,scene:h.scene,target:c.request.targetId,start:c.t,end:c.endTick}));
  const verified=fr.length>=2?visibleCustodyTransition(fr.at(-2),fr.at(-1),ownEpisodes.filter(x=>x.start<=h.t&&x.end>h.begin).map(x=>x.target)):null;
  const att=(actor,x)=>actor===s.actor&&x===h&&verified&&key(verified)===key(h)?verified:null;
  const result=bind(s,h,r,fr,ownEpisodes,att);
  eq(result.authority,false);inc(counts,result.reason);
  if(result.record){
   // Independent validation: exact peer action completion, physical custody
   // receipt and observer-local body identity. Peer truth never passed in.
   const truth=d.contacts.filter(c=>c.actorId===h.peer&&c.start.scene===h.scene&&c.endTick>h.begin&&c.endTick<=h.t&&c.request.targetId===h.source).map(c=>({c,p:classifyTypedOutcome(c.actorId,c)})).filter(({p})=>p.ok&&p.effect==='custody-acquired'&&p.evidence.sourceAfter.id===h.body.id&&cue(p.evidence.sourceAfter)===h.cue);
   const matching=truth.length===1?truth[0]:null,correct=matching?matching.c.request.type===result.record.motor:null;
   inc(counts,correct===true?'correct':correct===false?'wrong':'unresolved');
   // Store only the actual tentative local binding; do not require or import
   // private truth into memory.
   const k=key(s);if(!models.has(k)){let permit=null;const m=createTentativeCustodyMotorMemory(s,(actor,x)=>actor===s.actor&&x===permit?x:null);models.set(k,{m,store(x){permit=x;try{return m.remember(x)}finally{permit=null}}});}
   const slot=models.get(k);eq(slot.store(result.record),result.record);eq(slot.m.query({...s,cue:h.cue,t:h.t}).records.some(x=>x.t===h.t),false);
   eq(slot.m.query({...s,cue:h.cue,t:h.t+1}).records.at(-1),result.record);
   const earlier=d.contacts.filter(c=>c.actorId===s.actor&&c.endTick<h.t).map(c=>attest(s.actor,c)).filter(x=>x&&x.epoch===s.epoch&&x.scene===s.scene&&x.session===s.session);
   const priorOwn=earlier.some(x=>x.cue===h.cue&&x.effect==='custody-acquired');
   const later=d.contacts.filter(c=>c.actorId===s.actor&&c.t>h.t).map(c=>({c,p:attest(s.actor,c)})).find(({p})=>p&&p.epoch===s.epoch&&p.scene===s.scene&&p.cue===h.cue&&p.effect==='custody-acquired');
   if(!priorOwn&&correct===true)inc(counts,'novel-valid-binding');
   rows.push({h,recognition:r,result,validation:matching?{event:matching.p.eventId,motor:matching.c.request.type,correct}:null,priorOwn,later:later?{target:later.p.target,motor:later.p.motor,t:later.c.t,at:later.p.at,sourceDifferent:later.p.target!==h.source}:null});
   // Actual fixture perturbations (not new simulation evidence). Do not
   // change the calibration threshold or event selection.
   if(!guardsRun&&(!process.env.CUSTODY_BINDING_IDENTITY||result.record.resolvedCompetitors?.length)){
    guardsRun=true;
    const reject=(ss,hh,rr,ff,ee,aa=att)=>{const z=bind(ss,hh,rr,ff,ee,aa);eq(z.authority,false);ok(!z.record);};
    reject({...s,actor:'foreign'},h,r,fr,ownEpisodes);reject({...s,epoch:s.epoch+1},h,r,fr,ownEpisodes);reject({...s,scene:'foreign'},h,r,fr,ownEpisodes);
    reject(s,h,r,fr,ownEpisodes,()=>null);reject(s,{...h,source:'fabricated'},r,fr,ownEpisodes);
    reject(s,h,{...r,peer:'foreign'},fr,ownEpisodes);reject(s,h,{...r,t:r.t+15},fr,ownEpisodes);reject(s,h,{...r,actor:'foreign'},fr,ownEpisodes);
    const alter=(z)=>({...r,all:{...r.all,calibrated:{...r.all.calibrated,...z}}});
    reject(s,h,alter({reason:'outside-own-variation'}),fr,ownEpisodes);
    reject(s,h,alter({ownEnd:r.begin}),fr,ownEpisodes);
    reject(s,h,alter({calibration:{...r.all.calibrated.calibration,events:[r.all.calibrated.ownEvent]}}),fr,ownEpisodes);
    reject(s,h,alter({calibration:{...r.all.calibrated.calibration,bound:-1}}),fr,ownEpisodes);
    reject(s,h,r,fr.slice(1),ownEpisodes);reject(s,h,r,fr.slice(0,-1),ownEpisodes);
    reject(s,h,r,fr.filter((_,i)=>i!==2),ownEpisodes);
    for(const mutate of [
     f=>({...f,awake:false}),
     f=>({...f,peer:{...f.peer,id:'other'}}),
     f=>({...f,scene:'other'}),
     f=>({...f,peerLocalContact:{visibility:'unknown'}}),
     f=>({...f,objects:f.objects.filter(o=>o.id!==h.source)}),
     f=>({...f,objects:[...f.objects,{...f.objects.find(o=>o.id===h.source),id:'fabricated'}]}),
     f=>({...f,grips:f.grips.map(g=>({...g,visibility:'unknown'}))})
    ]){const bad=fr.slice();bad[2]=mutate(bad[2]);reject(s,h,r,bad,ownEpisodes);}
    reject(s,h,r,fr,[...ownEpisodes,{actor:s.actor,epoch:s.epoch,scene:s.scene,target:h.source,start:r.begin,end:h.t}]);
    const bad=fr.slice();bad[bad.length-1]={...bad.at(-1),grips:bad.at(-1).grips.map(g=>({...g,visibility:'empty',body:undefined}))};reject(s,h,r,bad,ownEpisodes);
    for(const competitor of result.record.resolvedCompetitors??[]){
     const absent=fr.slice();absent[absent.length-1]={...absent.at(-1),objects:absent.at(-1).objects.filter(o=>o.id!==competitor)};reject(s,h,r,absent,ownEpisodes);
     const changed=fr.slice();changed[changed.length-1]={...changed.at(-1),objects:changed.at(-1).objects.map(o=>o.id===competitor?{...o,count:o.count+1}:o)};reject(s,h,r,changed,ownEpisodes);
    }
   }
  }else rows.push({h,recognition:r??null,result});
 }
 out.push({seed:d.site.ecologySeed,arm:d.thermalArm,counts,rows,guardsRun});
 console.log(JSON.stringify({seed:d.site.ecologySeed,arm:d.thermalArm,counts,guardsRun}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
