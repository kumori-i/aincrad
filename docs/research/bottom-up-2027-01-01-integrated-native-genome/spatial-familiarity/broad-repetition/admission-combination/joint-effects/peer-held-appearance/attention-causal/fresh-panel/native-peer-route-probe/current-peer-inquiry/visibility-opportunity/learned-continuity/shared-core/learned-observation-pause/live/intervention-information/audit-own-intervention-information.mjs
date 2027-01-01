import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createOwnInterventionInformationMemory} from './own-intervention-information.mjs';
const Hs=[120,300],key=JSON.stringify,same=(x,y)=>key(x)===key(y),hash=x=>createHash('sha256').update(key(x)).digest('hex'),out=[];let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=x=>{a.ok(x);checks++},inc=(o,k)=>o[k]=(o[k]??0)+1;
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);ok(Array.isArray(d.observedChangeLive));
 const menus=new Map(d.menus.map(m=>[key([m.view.actor,m.t]),m])),queries=new Map(d.peerRouteQueries.map(q=>[key([q.actor,q.t]),q])),rowsByToken=new Map(),requests=new Map(),actorFrames=new Map();
 for(const r of d.rows){const k=key(r.row.token);if(!rowsByToken.has(k))rowsByToken.set(k,[]);rowsByToken.get(k).push(r);if(r.row.kind==='request'){const rk=key([r.actorId,r.t]);if(!requests.has(rk))requests.set(rk,[]);requests.get(rk).push(r);}}
 for(const f of d.frames){if(!actorFrames.has(f.actor))actorFrames.set(f.actor,[]);actorFrames.get(f.actor).push(f);}
 const scopes=[];
 for(const live of d.observedChangeLive){
  const s=live.scope,frames=actorFrames.get(s.actor),scopeQueries=live.queries;ok(frames);
  for(const horizon of Hs){
   const records=[],timeline=[],counts={queries:scopeQueries.length,excluded:{},complete:0,witnessed:0,actionSupportQueries:0,waitSupportQueries:0,waitSupportOnOtherChoices:0,waitComparable:0,waitWitnessed:0,prospectiveComparable:0,prospectiveWitnessed:0,pairedPassive:0},supportTypes={},predictions=[];
   for(const v of scopeQueries){
    const q=queries.get(key([s.actor,v.t])),m=menus.get(key([s.actor,v.t]));ok(q&&m);eq(q.scope,s);eq(v.actor,s.actor);
    if(m.need!=='understanding'||!m.actualMatch){inc(counts.excluded,'ordinary-choice-mismatch');continue;}
    const action=m.actual.type,actual=m.actual;ok(typeof action==='string');const candidate={actor:s.actor,scope:s,t:v.t,source:q.peer.id,context:v.context,action,passive:v.prediction,record:null};records.push(candidate);timeline.push({t:v.t,kind:'query',candidate});
    const rr=requests.get(key([s.actor,v.t]))??[];if(rr.length!==1){inc(counts.excluded,'ambiguous-request');continue;}
    const req=rr[0].row,rrs=rowsByToken.get(key(req.token)),dispatch=rrs?.find(z=>z.row.kind==='dispatch-return')?.row,completion=rrs?.find(z=>z.row.kind==='completion');
    if(!dispatch?.admitted||dispatch.threw){inc(counts.excluded,'not-admitted');continue;}
    if(!completion){inc(counts.excluded,'no-completed-receipt');continue;}
    const end=completion.row;eq(req.token.actor,s.actor);eq(req.token.session,s.session);eq(req.token.epoch,s.epoch);eq(req.start.scene,s.scene);eq(req.start.at,q.at);eq(req.start.position,q.position);eq(dispatch.normalizedRequest,actual);eq(end.request,actual);eq(end.link,'exact-active-or-synchronous-request');eq(end.end.scene,s.scene);eq(end.end.epoch,s.epoch);ok(req.recordSequence<dispatch.recordSequence&&dispatch.recordSequence<end.recordSequence);
    if(completion.t<v.t+horizon||!Number.isFinite(end.result.durationSeconds)||end.result.durationSeconds<=0){inc(counts.excluded,'short-paid-exposure');continue;}
    const ff=frames.filter(f=>f.t>v.t&&f.t<=v.t+horizon),complete=ff.length===horizon/15&&ff[0].t-v.t<=15&&ff.every((f,i)=>f.awake&&f.epoch===s.epoch&&f.scene===s.scene&&(!i||f.t-ff[i-1].t===15));if(!complete){inc(counts.excluded,'incomplete-own-observation');continue;}
    const heard=live.witnesses.filter(w=>w.source===q.peer.id&&w.begin>=v.t&&w.end<=v.t+horizon);
    const receipt={...s,id:key(req.token),action,source:q.peer.id,completionCode:end.result.code,decisionTick:v.t,windowEndTick:v.t+horizon,completionTick:completion.t,recognizedTick:completion.t,admitted:true,completed:true,observedAtStart:true,completeWindow:true,eventOccurred:heard.length>0,context:v.context,elapsedActionSeconds:end.result.durationSeconds,authority:false,provenance:'own-completed-information-intervention'};
    candidate.record=receipt;counts.complete++;if(receipt.eventOccurred)counts.witnessed++;inc(supportTypes,action);if(action==='wait'){counts.waitComparable++;if(receipt.eventOccurred)counts.waitWitnessed++;}
    timeline.push({t:receipt.recognizedTick,kind:'learn',receipt});
   }
   timeline.sort((a,b)=>a.t-b.t||(a.kind===b.kind?0:a.kind==='query'?-1:1));let permitted=null;
   const memory=createOwnInterventionInformationMemory(s,horizon,(_,x)=>permitted===x?x:null),errors={ownActionGeneral:0,ownActionCoarse:0,ownActionSpecific:0,noWitness:0,neutral:0},paired={ownActionGeneral:0,ownActionCoarse:0,ownActionSpecific:0,passiveGeneral:0,passiveCoarse:0,passiveSpecific:0,noWitness:0};
   for(const event of timeline){
    if(event.kind==='learn'){permitted=event.receipt;const z=memory.receive(event.receipt);permitted=null;eq(z.reason,'retained-own-completed-intervention');eq(z.authority,false);continue;}
    const c=event.candidate,q={...s,t:c.t,observed:true,source:c.source,context:c.context,action:c.action},p=memory.predict(q),w=memory.predict({...q,action:'wait'});eq(p.authority,false);eq(w.authority,false);
    if(w.reason==='own-intervention-information-estimate'){counts.waitSupportQueries++;if(c.action!=='wait')counts.waitSupportOnOtherChoices++;}
    if(p.reason!=='own-intervention-information-estimate')continue;counts.actionSupportQueries++;
    if(!c.record)continue;counts.prospectiveComparable++;const y=c.record.eventOccurred?1:0;if(y)counts.prospectiveWitnessed++;
    const v={ownActionGeneral:p.general.p,ownActionCoarse:p.coarse.p,ownActionSpecific:p.specific.p,noWitness:0,neutral:.5};for(const k of Object.keys(errors))errors[k]+=(v[k]-y)**2;
    const passive=c.passive;if(horizon===300&&passive.reason==='own-observed-window-estimate'){counts.pairedPassive++;const x={...v,passiveGeneral:passive.general.p,passiveCoarse:passive.coarse.p,passiveSpecific:passive.specific.p};for(const k of Object.keys(paired))paired[k]+=(x[k]-y)**2;}
    predictions.push({t:c.t,action:c.action,context:c.context,prior:p.actionSupport,own:v,passive:horizon===300&&passive.reason==='own-observed-window-estimate'?{general:passive.general.p,coarse:passive.coarse.p,specific:passive.specific.p}:null,witness:y,waitSupport:w.actionSupport??0,authority:false});
   }
   const avg=(o,n)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,n?v/n:null]));scopes.push({actor:s.actor,scope:s,horizon,counts,supportTypes,errors,brier:avg(errors,counts.prospectiveComparable),paired,pairedBrier:avg(paired,counts.pairedPassive),recordHash:hash(records.filter(x=>x.record).map(x=>x.record)),predictions,finalMemory:memory.inspect()});
  }
 }
 out.push({seed:d.site.ecologySeed,arm:d.pauseArm??'ordinary-baseline',scopes});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(r=>({seed:r.seed,arm:r.arm,scopes:r.scopes.map(({actor,horizon,counts,supportTypes,brier,pairedBrier})=>({actor,horizon,counts,supportTypes,brier,pairedBrier}))}))}));
