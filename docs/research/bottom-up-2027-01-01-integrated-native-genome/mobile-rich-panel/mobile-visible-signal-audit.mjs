import fs from 'node:fs';import a from 'node:assert/strict';import {cue,distance} from './peer-cue.mjs';
const key=JSON.stringify,inc=(o,k)=>o[k]=(o[k]??0)+1;
const reach=80,motion=new Set(['moving','still with slow breathing']);
const reports=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),observed=new Map(),actors={},contacts=[],decisions=[];
 a.equal(d.proofDiagnostics.length,0);a.equal(d.ecologyValidation.accepted,true);
 // A mobile cue is attested only through the observer's own visible motion
 // or breathing signal, never a species name, health field or food label.
 function observe(actor,epoch,scene,t,at,pos,objects,origin,inventory=[]){
   const k=key([actor,epoch,scene]);if(!observed.has(k))observed.set(k,new Map());
   const prior=observed.get(k),out=[];
   for(const o of objects??[]){
     const appearance=cue(o);if(inventory.includes(o.id)||!appearance||o.scene!==scene||!o.id||!Number.isFinite(o.position?.x)||!Number.isFinite(o.position?.y))continue;
     const prev=prior.get(o.id),consistent=prev&&prev.cue===appearance&&prev.t<t;
     // Position change alone can be caused by either agent carrying a
     // material. Require a direct current or prior visible motion signal.
     const mobile=motion.has(o.motion)||!!(consistent&&prev.mobile);
     if(!prev||t>=prev.t)prior.set(o.id,{t,at,position:o.position,cue:appearance,mobile});
     if(mobile)out.push({id:o.id,cue:appearance,motion:o.motion,distance:distance(pos,o.position),reason:motion.has(o.motion)?'visible-motion':'previous-own-observation',origin});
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
     if(obs?.mobile&&!m.view.inventory.includes(x.action.targetId)&&m.view.objects.some(o=>o.id===x.action.targetId)){
       inc(c,'actual-mobile-target-decision:'+x.action.type);
       const rq=d.rows.filter(y=>y.actorId===actor&&y.t===t&&y.row.kind==='request'&&y.row.token.epoch===x.epoch);
       let receipt=null;
       if(rq.length===1){const rs=d.rows.filter(y=>y.actorId===actor&&key(y.row.token)===key(rq[0].row.token)),di=rs.find(y=>y.row.kind==='dispatch-return'),end=rs.find(y=>y.row.kind==='completion');
        if(di&&end&&key(end.row.request)===key(x.action)&&(!di.row.admitted||key(di.row.normalizedRequest)===key(x.action))&&end.row.link==='exact-active-or-synchronous-request'){
         receipt={admitted:di.row.admitted,paid:!!(di.row.admitted&&!di.row.threw&&end.row.result.durationSeconds>0),code:end.row.result.code,ok:end.row.result.ok,event:end.row.eventId};
         inc(c,'verified-mobile-decision:'+receipt.code);
        }}
       decisions.push({actor,t,at:x.at,action:x.action,need:x.need,cue:obs.cue,receipt});
     }
     continue;
   }
   if(type==='frame'&&(!v.awake||!v.peer))continue;
   const at=v.at??v.elapsed;if(!Number.isFinite(at)||!v.position)continue;
   const os=observe(actor,v.epoch,v.scene,t,at,v.position,v.objects,type,v.inventory??[]);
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
fs.writeFileSync(process.argv[2],JSON.stringify({authority:false,rule:'observer-visible movement or slow breathing signal, excluding held materials and passive position changes; no species or food labels; co-visible frame denominator is partial; distance is not reachability',reports},null,2)+'\n');
console.log(JSON.stringify(reports.map(x=>({seed:x.seed,actors:x.actors,actualMobileDecisions:x.decisions.length,contacts:x.contacts.length}))));
