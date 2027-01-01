import fs from 'node:fs';import a from 'node:assert/strict';import {createPeerVisibleLocationVisit} from './peer-visible-location-visit.mjs';
const key=JSON.stringify,same=(a,b)=>key(a)===key(b),scope=f=>({actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);let checks=0;
const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const broad=!!d.locationFrames,ownFrames=broad?d.locationFrames:d.recessFrames,local=new Map(ownFrames.map(f=>[key([f.actor,f.t]),f])),visible=new Map(d.frames.map(f=>[key([f.actor,f.t]),f])),body=new Map(d.menuBodies.map(b=>[key([b.actor,b.t]),b])),routes=new Map(d.spatialRoutes.map(r=>[key([r.actor,r.t]),r])),models=new Map(),lastScopes=new Map(),lastOwnFrame=new Map(),recorded=[],opportunities=[],counts={},inc=k=>counts[k]=(counts[k]??0)+1;
 // At any tick the observer receives only its own projected peer and
 // feature cues. Peer absolute position is validated offline after
 // matching the projection; never fed from the peer's own record.
 const events=[...d.frames.map(x=>({t:x.t,kind:'frame',x})),...d.menus.map(x=>({t:x.t,kind:'menu',x}))].sort((a,b)=>a.t-b.t||(a.kind==='menu'?-1:1));
 for(const e of events){
  const x=e.x;
  if(e.kind==='frame'){
   const f=local.get(key([x.actor,x.t]));
   if(f){eq(f.position,x.position);eq(f.scene,x.scene);eq(f.awake,x.awake);eq(f.at,x.at);if(f.session)lastScopes.set(x.actor,scope(f));}
   else if(broad)throw Error('missing full local frame');
   const s=lastScopes.get(x.actor);if(!s||s.epoch!==x.epoch||s.scene!==x.scene)continue;const k=key(s),old=models.get(x.actor);
   if(!old||old.k!==k){old?.model.close();models.set(x.actor,{k,model:createPeerVisibleLocationVisit(s)});}
   if(x.peer){const p=visible.get(key([x.peer.id,x.t]));ok(p);eq(x.peer.position,p.position);eq(x.scene,p.scene);ok(dist(x.position,x.peer.position)<=400+1e-8);}
   const model=models.get(x.actor).model,frame={...s,t:x.t,at:x.at,position:x.position,awake:x.awake,cues:f?.cues??[],peer:x.peer??null};
   lastOwnFrame.set(x.actor,frame);
   const z=model.receive(frame);eq(z.authority,false);inc(z.reason);
   if(z.record){ok(z.record.peer!==x.actor);eq(z.record.confirmedTick,x.t);eq(z.record.confirmedAt,x.at);ok(dist(z.record.observerAtConfirmation,z.record.cue.position)>40);ok(dist(z.record.peerAtConfirmation,z.record.cue.position)<=40);recorded.push(z.record);}
   continue;
  }
  const actor=x.view.actor,f=lastOwnFrame.get(actor),m=models.get(actor);
  if(!f||!m||x.need!=='understanding'||!x.actualMatch||x.view.epoch!==f.epoch||x.view.scene!==f.scene)continue;
  const z=m.model.query({...scope(f),t:x.t,at:x.at,position:x.view.position});eq(z.authority,false);
  if(!z.candidates.length)continue;inc('optional-current-peer-visited-location');
  const b=body.get(key([actor,x.t]));ok(b);eq(b.lifecycle,'AWAKE');
  for(const c of z.candidates){
   ok(c.confirmedAt<x.at&&c.peer!==actor);const actualRoute=routes.get(key([actor,x.t])),plan=actualRoute?.result.find(r=>r.id===c.id&&r.option&&dist(r.option.target,c.position)<=40);
   opportunities.push({actor,t:x.t,at:x.at,scope:scope(f),cue:c,actual:x.actual,priorObservedPeer:c.peer,plannedNearRoute:plan?.option??null,alreadyInMenu:plan?.alreadyOffered??null,body:b.body,authority:false});
  }
 }
 out.push({seed:d.site.ecologySeed,arm:d.noveltyArm,broadLocations:broad,counts,records:recorded,opportunities,distinctObserverFeature:new Set(recorded.map(r=>key([r.actor,r.scene,r.cue.id]))).size,distinctPlannedOpportunities:new Set(opportunities.filter(x=>x.plannedNearRoute).map(x=>key([x.actor,x.scope.scene,x.cue.id]))).size});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,interpretation:'only personally co-visible peer position and feature cue; geometry only, not motive, motor, benefit, or causal social action selection',out},null,2)+'\n');console.log(JSON.stringify(out.map(r=>({seed:r.seed,arm:r.arm,broadLocations:r.broadLocations,records:r.records.length,distinct:r.distinctObserverFeature,optional:r.opportunities.length,planned:r.distinctPlannedOpportunities,counts:r.counts}))));
