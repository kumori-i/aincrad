import fs from 'node:fs';import a from 'node:assert/strict';import {cue,distance} from './peer-cue.mjs';
const key=JSON.stringify,inc=(o,k)=>o[k]=(o[k]??0)+1;
const reach=80,motion=new Set(['moving','still with slow breathing']);
const reports=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),observed=new Map(),actors={},contacts=[],decisions=[];
 a.equal(d.proofDiagnostics.length,0);a.equal(d.ecologyValidation.accepted,true);
 // A mobile cue is attested only through the observer's own visible motion
 // or changing position, never a species name, health field or food label.
 function observe(actor,epoch,scene,t,at,pos,objects,origin){
   const k=key([actor,epoch,scene]);if(!observed.has(k))observed.set(k,new Map());
   const prior=observed.get(k),out=[];
   for(const o of objects??[]){
     const appearance=cue(o);if(!appearance||o.scene!==scene||!o.id||!Number.isFinite(o.position?.x)||!Number.isFinite(o.position?.y))continue;
     const prev=prior.get(o.id),consistent=prev&&prev.cue===appearance&&prev.t<t;
     const changed=consistent&&prev.at<at&&at-prev.at<=2&&distance(prev.position,o.position)>1;
     const mobile=motion.has(o.motion)||changed||!!(consistent&&prev.mobile);
     if(!prev||t>=prev.t)prior.set(o.id,{t,at,position:o.position,cue:appearance,mobile});
     if(mobile)out.push({id:o.id,cue:appearance,motion:o.motion,distance:distance(pos,o.position),reason:motion.has(o.motion)?'visible-motion':changed?'visible-position-change':'previous-own-observation',origin});
   }
   return out;
 }
 const menus=new Map(d.menus.map(m=>[key([m.view.actor,m.view.epoch,m.t]),m]));
 const events=[...d.frames.map(x=>({type:'frame',x,t:x.t})),...d.menus.map(x=>({type:'menu',x,t:x.t})),...d.contacts.map(x=>({type:'contact',x,t:x.t})),...d.decisions.map(x=>({type:'decision',x,t:x.t}))];
 const seq={frame:0,menu:1,contact:2,decision:3};
 events.sort((a,b)=>a.t-b.t||seq[a.type]-seq[b.type]);
 for(const {type,x,t} of events){
   const v=type==='menu'?x.view:type==='contact'?x.start:x;
   const actor=type==='contact'?x.actorId:type==='menu'?v.actor:x.actor;
   if(!actors[actor])actors[actor]={counts:{},cues:{},visibleIds:new Set(),nearIds:new Set(),menuTargetIds:new Set()};
   const r=actors[actor],c=r.counts;
   if(type==='decision'){
     const m=menus.get(key([actor,x.epoch,t]));
     if(!m||!x.action?.targetId)continue;
     const obs=observed.get(key([actor,x.epoch,m.view.scene]))?.get(x.action.targetId);
     if(obs?.mobile&&m.view.objects.some(o=>o.id===x.action.targetId)){
       inc(c,'actual-mobile-target-decision:'+x.action.type);decisions.push({actor,t,at:x.at,action:x.action,need:x.need,cue:obs.cue});
     }
     continue;
   }
   if(type==='frame'&&(!v.awake||!v.peer))continue;
   const at=v.at??v.elapsed;if(!Number.isFinite(at)||!v.position)continue;
   const os=observe(actor,v.epoch,v.scene,t,at,v.position,v.objects,type);
   inc(c,type+'-views');if(!os.length)continue;
   inc(c,type+'-mobile-views');const near=os.filter(o=>o.distance<=reach);
   if(near.length)inc(c,type+'-mobile-within-reach-views');
   for(const o of os){r.visibleIds.add(o.id);if(near.includes(o))r.nearIds.add(o.id);inc(r.cues,o.cue);}
   if(type==='menu'){
     const ids=new Set(os.map(o=>o.id)),options=x.trace?.choices?.filter(y=>ids.has(y.action?.targetId))??[];
     if(options.length)inc(c,'menu-mobile-native-options');
     for(const y of options){inc(c,'candidate:'+y.action.type);r.menuTargetIds.add(y.action.targetId);}
     if(near.length&&!options.length)inc(c,'near-mobile-without-native-option');
   }else if(type==='contact'){
     const hit=os.find(y=>y.id===x.request.targetId);
     if(hit){const p=x.completion?.result??{};const paid=p.durationSeconds>0;inc(c,'mobile-contact:'+x.request.type);inc(c,'mobile-result:'+String(p.code));contacts.push({actor,t,at,target:hit.id,cue:hit.cue,action:x.request.type,paid,ok:p.ok,code:p.code,event:x.completion.eventId});}
   }
 }
 // Frames record ordinary peer-co-visible observations only. Absence is
 // not treated as unseen outside the snapshot; menu/contact denominator
 // has independent native visibility.
 reports.push({seed:d.site.ecologySeed,arm:d.needArm,seconds:d.seconds,actors:Object.fromEntries(Object.entries(actors).map(([a,x])=>[a,{counts:x.counts,cues:x.cues,uniqueMobile:x.visibleIds.size,uniqueNear:x.nearIds.size,uniqueNativeMenuTargets:x.menuTargetIds.size}])),decisions,contacts});
}
fs.writeFileSync(process.argv[2],JSON.stringify({authority:false,rule:'observer-visible movement, slow breathing, or recent position change of same visual object; no species or food labels; co-visible frame denominator is partial; distance is not reachability',reports},null,2)+'\n');
console.log(JSON.stringify(reports.map(x=>({seed:x.seed,actors:x.actors,actualMobileDecisions:x.decisions.length,contacts:x.contacts.length}))));
