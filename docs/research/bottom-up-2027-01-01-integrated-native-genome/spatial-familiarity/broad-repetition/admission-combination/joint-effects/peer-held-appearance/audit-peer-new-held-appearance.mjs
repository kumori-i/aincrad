import fs from 'node:fs';import a from 'node:assert/strict';import {observePeerNewHeldAppearance} from './peer-new-held-appearance.mjs';import {visibleCustodyTransition} from './visible-custody-transition.mjs';
const key=JSON.stringify;let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const previous=new Map(),seen=new Map(),contacts=new Map(),reasons={},events=[];
 for(const c of d.contacts){if(!contacts.has(c.actorId))contacts.set(c.actorId,[]);contacts.get(c.actorId).push(c);}
 const inc=k=>reasons[k]=(reasons[k]??0)+1;
 for(const b of d.frames){
  const k=key([b.actor,b.epoch,b.scene]),a=previous.get(k);previous.set(k,b);
  const ids=seen.get(k)??new Set();if(!seen.has(k))seen.set(k,ids);
  if(a){
   // This intentionally withholds attribution if the observer had any
   // overlapping physical contact, not just contact with the new ID.
   const overlap=(contacts.get(b.actor)??[]).some(c=>c.completion.token.epoch===b.epoch&&c.start.scene===b.scene&&c.t<=b.t&&c.endTick>a.t)||a.ownLocalContact?.visibility==='radius'||b.ownLocalContact?.visibility==='radius';
   const z=observePeerNewHeldAppearance(a,b,overlap);inc(z.reason);
   if(z.reason==='new-visible-peer-held-item'){
    eq(z.source,null);eq(z.motor,null);eq(z.authority,false);
    const sameTarget=visibleCustodyTransition(a,b,[]);eq(sameTarget.reason,'source-not-identified');
    events.push({...z,previouslySeenInCapturedPeerFrames:ids.has(z.target)});
   }
  }
  if(b.awake){for(const o of b.objects??[])ids.add(o.id);for(const g of b.grips??[])if(g.visibility==='occupied'&&g.body?.id)ids.add(g.body.id);}
 }
 out.push({seed:d.site.ecologySeed,arm:d.jointArm??d.noveltyArm??null,seconds:d.seconds,reasons,events,distinctObservedItems:new Set(events.map(x=>key([x.observer,x.epoch,x.scene,x.peer,x.target]))).size,notPreviouslyInCapturedFrames:events.filter(x=>!x.previouslySeenInCapturedPeerFrames).length});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,meaning:'observed appearance of new item in peer grip, not own production or identified source/motor',out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({events,...r})=>({...r,events:events.length}))}));
