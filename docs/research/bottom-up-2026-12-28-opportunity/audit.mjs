import a from 'node:assert/strict';import fs from 'node:fs';
import {classifyNativeOutcome} from '../social/native-counterevidence.mjs';
import {bodyAllows,cue,distance} from '../social/peer-cue.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),p=x=>Number.isFinite(x?.x)&&Number.isFinite(x?.y);
const local=new Set(['inspect_object','grasp','pull','strike','catch','sample','release']);
const shape=o=>o&&{id:o.id,scene:o.scene,position:o.position,appearance:o.appearance,motion:o.motion,count:o.count};
const stationary=(x,y)=>x?.motion==='still'&&y?.motion==='still'&&same(shape(x),shape(y));
const counts=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const sites=[],all=[];
for(const dir of ['social','fresh']){
 const panels=JSON.parse(fs.readFileSync('../'+dir+'/panel.json'));
 for(const i of panels.keys()){
  const j=JSON.parse(fs.readFileSync('../'+dir+'/shadow-'+i+'.json')),stats={},result=[];
  const groups=new Map();for(const x of j.rows){const k=JSON.stringify(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
  const captures=[...groups.values()].map(g=>{
   const b=g.find(x=>x.row.kind==='request'),d=g.find(x=>x.row.kind==='dispatch-return'),c=g.find(x=>x.row.kind==='completion'),z=g.find(x=>x.row.kind==='censored');
   if(!b||!d||d.row.threw||b.row.recordSequence>=d.row.recordSequence)return null;
   const synchronous=!!(c&&d.row.synchronousCompletion===true&&b.row.recordSequence<c.row.recordSequence&&c.row.recordSequence<d.row.recordSequence&&c.row.link==='exact-active-or-synchronous-request'&&c.row.eventId===d.row.result?.eventId);
   const rejected=synchronous&&d.row.admitted===false&&c.row.result.ok===false&&d.row.result?.ok===false&&c.row.result.code===d.row.result.code;
   if(!d.row.admitted&&!rejected)return null;
   if(c&&(!synchronous&&!(d.row.recordSequence<c.row.recordSequence)||c.row.link!=='exact-active-or-synchronous-request'||!rejected&&!same(c.row.request,d.row.normalizedRequest)))return null;
   if(g.some(x=>x.actorId!==b.actorId||!same(x.row.token,b.row.token)))return null;
   return {actor:b.actorId,t:b.t,token:b.row.token,begin:b.row,dispatch:d.row,completion:c?.row,rejected,request:rejected?c.row.request:d.row.normalizedRequest,endTick:c?.t??null,censored:!!z};
  }).filter(Boolean);
  const contactByToken=new Map(j.contacts.map(c=>[JSON.stringify(c.completion.token),{c,x:classifyNativeOutcome(c.actorId,c)}]));
  const historical=[];
  for(const [k,m] of j.menus.entries()){
   counts(stats,'menus');const b=j.menuBodies[k];a.equal(b.actor,m.view.actor);a.equal(b.t,m.t);
   const id=m.view.actor,tr=m.trace,base=tr.choices[tr.selected],action=base.action,o=m.view.objects.find(o=>o.id===action.targetId);
   if(!m.actualMatch||m.need!=='understanding'){counts(stats,'non-native-match');continue;}
   const cap=captures.filter(c=>c.actor===id&&c.t===m.t&&same(c.request,action)&&c.begin.start?.at===m.at&&c.begin.start?.epoch===m.view.epoch&&c.begin.start?.scene===m.view.scene&&same(c.begin.start?.position,m.view.position));
   if(cap.length!==1){counts(stats,'missing-exact-admission');continue;}
   const c=cap[0],r=c.completion?.result;if(c.rejected)counts(stats,'exact-synchronous-rejection');const v=contactByToken.get(JSON.stringify(c.token)),proven=v?.x.ok?v.x.kind:null;
   const routes=tr.choices.flatMap((z,index)=>{
    if(index===tr.selected||index===tr.sequence||index===tr.freeHand||z.action?.type!=='move'||!p(z.action.target)||!p(z.origin?.position)||z.origin.scene!==m.view.scene||!Number.isFinite(z.origin.observedAt)||z.origin.observedAt>m.at)return [];
    const source=m.view.objects.find(x=>x.id===z.origin.objectId&&x.id!==action.targetId&&x.scene===m.view.scene&&x.motion==='still'&&x.count>0&&cue(x)&&same(x.position,z.origin.position)&&!m.tried.includes(x.id));
    if(!source)return [];const left=distance(m.view.position,source.position),progress=left-distance(z.action.target,source.position);
    return left>80&&progress>20?[{index,source:source.id,cue:cue(source),gap:base.score-z.score,left,progress}]:[];
   });
   const allowed=bodyAllows(b.body,b.lifecycle)&&tr.selected!==tr.sequence&&tr.selected!==tr.freeHand;
   const prior=historical.filter(x=>x.actor===id&&x.epoch===m.view.epoch&&x.scene===m.view.scene&&x.endTick!==null&&x.endTick<m.t&&same(x.action,action)).at(-1);
   const priorSame=prior&&stationary(prior.after,o);
   const repeatedPaid=!!(priorSame&&prior.proven==='unchanged'),repeatedRejection=!!(action.type==='catch'&&priorSame&&prior.r?.ok===false&&prior.r?.code==='OUT_OF_REACH'&&!Number.isFinite(prior.r.durationSeconds)&&same(prior.position,m.view.position));
   const contact=local.has(action.type);
   let category=proven??(c.censored?'censored':!r?'incomplete':r.ok?'unproven-success':Number.isFinite(r.durationSeconds)&&r.durationSeconds>0?'unproven-paid-failure':'unpaid-or-duration-unknown-rejection');
   if(!contact)category='noncontact';
   const row={dir,i,t:m.t,at:m.at,actor:id,epoch:m.view.epoch,scene:m.view.scene,action,category,code:r?.code??null,paidSeconds:proven?v.x.clock.paidSeconds:null,wallSeconds:c.completion?c.completion.end.at-c.begin.start.at:null,allowed,routes,priorTick:prior?.t??null,repeatedPaid,repeatedRejection,position:m.view.position,sourceObservation:shape(o)??null,endObservation:shape(v?.c.end.objects.find(z=>z.id===action.targetId))??null,endTick:c.endTick,appearance:cue(o),visibleStationary:!!(o&&o.scene===m.view.scene&&o.motion==='still'&&Number.isFinite(o.count)&&o.count>0&&distance(o.position,m.view.position)<=80&&!m.view.inventory.includes(o.id)),inventoryCount:m.view.inventory.length,sourceTried:m.tried.includes(o?.id),admitted:c.dispatch.admitted===true,rejected:c.rejected===true,alternate:tr.choices.find((z,index)=>index!==tr.selected&&index!==tr.sequence&&index!==tr.freeHand)?.action??null};
   counts(stats,'choice:'+action.type);counts(stats,'outcome:'+category);
   if(allowed)counts(stats,'body-allowed');
   if(routes.length){counts(stats,'approach-alternative');if(allowed)counts(stats,'allowed-approach-alternative');}
   if(contact&&allowed&&routes.length){counts(stats,'local-with-approach');counts(stats,'local-with-approach:'+category);}
   if(repeatedPaid){counts(stats,'repeated-paid-prior');if(allowed&&routes.length){counts(stats,'repeated-paid-with-approach');if(proven==='unchanged'){counts(stats,'confirmed-repeat-non-detachment');counts(stats,'confirmed-repeat-paid-seconds',v.x.clock.paidSeconds);}}}
   if(action.type==='catch'&&r?.ok===false&&r.code==='OUT_OF_REACH'){counts(stats,'catch-out-of-reach');if(repeatedRejection){counts(stats,'repeated-catch-rejection');if(allowed&&routes.length)counts(stats,'repeated-catch-with-approach');}}
   const after=v?.c.end.objects.find(z=>z.id===action.targetId)??(action.type==='catch'&&r?.ok===false?o:null);
   // A catch rejection has no end observation; the prior MENU is retained
   // only for the explicitly labelled repeated-rejection diagnostic, never
   // asserted as a confirmed unchanged result.
   historical.push({actor:id,epoch:m.view.epoch,scene:m.view.scene,t:m.t,endTick:c.endTick,action,proven,r,after,position:m.view.position});
   result.push(row);
  }
  sites.push({dir,i,stats});all.push(...result);console.log(dir,i,stats);
 }
}
const totals={};for(const s of sites)for(const [k,v] of Object.entries(s.stats))counts(totals,k,v);
const out={totals,sites,choices:all,repeatCandidates:all.filter(x=>x.allowed&&x.routes.length&&(x.repeatedPaid||x.repeatedRejection)),routeRows:all.filter(x=>x.allowed&&x.routes.length)};
fs.writeFileSync('summary.json',JSON.stringify(out,null,2)+'\n');console.log(totals);
