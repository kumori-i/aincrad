// Read-only audit: before a personally observed spatial association,
// does native optional understanding expose an actual route to a visible
// stationary feature? No target is placed, ranked, or admitted by this
// analysis. Never read host environment/roof/temperature metadata.
import fs from 'node:fs';import a from 'node:assert/strict';
import {createVisibleLocationFamiliarity} from './visible-location-familiarity.mjs';
import {ambientCareEligible} from './learned-ambient-intention.mjs';
const key=JSON.stringify, point=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),cue=o=>[o.appearance?.shape,o.appearance?.texture,o.appearance?.color],context=f=>[f.ambient?.weather,f.ambient?.timeOfDay],vector=f=>[f.ambient?.warmth,f.ambient?.wind,f.ambient?.precipitation],isStrings=x=>x.every(v=>typeof v==='string'),scope=(f)=>[f.actor,f.session,f.epoch,f.scene],same=(a,b)=>key(a)===key(b);
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const actors=new Map(),bodies=new Map(d.menuBodies.map(b=>[key([b.actor,b.t]),b])),framesByActor=new Map();
 for(const f of d.recessFrames){if(!framesByActor.has(f.actor))framesByActor.set(f.actor,[]);framesByActor.get(f.actor).push(f);}
 const counts={},inc=k=>counts[k]=(counts[k]??0)+1,distinct=new Map(),offers=[],familiarity=new Map(),familiarityCounts={};const countF=k=>familiarityCounts[k]=(familiarityCounts[k]??0)+1;
 for(const m of d.menus){
  if(!m.actualMatch||m.need!=='understanding'){inc('non-optional-or-unmatched');continue;}
  const actor=m.view.actor,x=bodies.get(key([actor,m.t]));ok(x);eq(x.lifecycle,'AWAKE');
  const frames=framesByActor.get(actor)??[],idx=actors.get(actor)??{i:-1};while(idx.i+1<frames.length&&frames[idx.i+1].t<m.t){
    const f=frames[++idx.i];if(!f.session)continue;const k=key(scope(f)),old=familiarity.get(actor);
    if(!old||old.k!==k){old?.m.close();familiarity.set(actor,{k,m:createVisibleLocationFamiliarity({actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene})});}
    familiarity.get(actor).m.receive(f);
   }actors.set(actor,idx);
  const f=frames[idx.i],previous=frames[idx.i-1];
  if(!f||!previous||m.t-f.t>15||f.t-previous.t!==15||!f.awake||!previous.awake||!same(scope(f),scope(previous))||f.epoch!==m.view.epoch||f.scene!==m.view.scene||!same(f.position,m.view.position)||!same(f.body,x.body)){inc('no-fresh-exact-own-frame');continue;}
  if(!point(f.position)||!isStrings(context(f))||!isStrings(vector(f))){inc('unknown-input');continue;}
  if(!['content','peckish','hungry'].includes(x.body.hunger)||x.body.thirst!=='quenched'||!['steady','waning','low'].includes(x.body.energy)||['winded','exhausted'].includes(x.body.stamina)||['weary','exhausted'].includes(x.body.fatigue)||['sleepy','struggling to stay awake','groggy'].includes(x.body.sleepiness)||!['none','aching'].includes(x.body.pain)||x.body.sleep!=='awake'){inc('body-veto');continue;}
  const prior=d.recessTransitions.filter(r=>r.t<m.t&&same(scope(r),scope(f)));
  const unknown=f.cues.filter(c=>c.motion==='still'&&point(c.position)&&isStrings(cue(c))&&dist(f.position,c.position)>40&&dist(f.position,c.position)<=400&&previous.cues.some(z=>z.id===c.id&&same(z.position,c.position)&&same(cue(z),cue(c)))&&!prior.some(r=>same(r.cue.appearance,cue(c))&&same(r.context,context(f))&&same(r.before.ambient,vector(f))));
  if(!unknown.length){inc('no-repeated-visible-unlearned-context');continue;}
  inc('optional-unknown-feature-menu');
  const fm=familiarity.get(actor),verdict=fm?.m.query({...f,t:m.t,at:m.at,position:m.view.position});
  eq(verdict?.authority,false);for(const c of verdict.candidates)ok(f.cues.some(z=>z.id===c.id)&&c.lastSeenAt<m.at&&c.authority===false);
  for(const c of unknown)countF(verdict.candidates.some(z=>z.id===c.id)?'unvisited-context':'previously-near-or-ineligible');
  const unknownUnvisited=unknown.filter(c=>verdict.candidates.some(z=>z.id===c.id));
  if(unknownUnvisited.length)countF('menu-with-unvisited-context');
  for(const c of unknownUnvisited){
   const k=key([...scope(f),c.id,context(f),vector(f)]),entry=distinct.get(k)??{actor,scene:f.scene,id:c.id,appearance:cue(c),context:context(f),sensation:vector(f),firstAt:m.at,lastAt:m.at,menus:0,matchingNativeMoves:0,coldSafeMenus:0,selected:0};
   entry.menus++;entry.lastAt=m.at;if(ambientCareEligible(x.body,x.lifecycle))entry.coldSafeMenus++;
   const options=m.trace.choices.flatMap((z,i)=>z.action?.type==='move'&&point(z.action.target)&&dist(z.action.target,c.position)<=40?[{i,action:z.action}]:[]);
   if(options.length){
    entry.matchingNativeMoves++;const selected=options.some(z=>z.i===m.trace.selected&&same(z.action,m.actual));if(selected)entry.selected++;
    const req=d.rows.filter(r=>r.actorId===actor&&r.t===m.t&&r.row.kind==='request');eq(req.length,1);
    const receipt=d.rows.filter(r=>r.actorId===actor&&same(r.row.token,req[0].row.token));const dispatch=receipt.find(r=>r.row.kind==='dispatch-return'),end=receipt.find(r=>r.row.kind==='completion');
    ok(dispatch);if(dispatch.row.admitted)eq(dispatch.row.normalizedRequest,m.actual);if(end)eq(end.row.request,m.actual);
    const paid=!!(dispatch.row.admitted&&!dispatch.row.threw&&end?.row.result?.ok&&end.row.result.durationSeconds>0);
    offers.push({actor,t:m.t,at:m.at,cue:c.id,body:x.body,position:f.position,actual:m.actual,options:options.map(o=>({...o,nativeScore:m.trace.choices[o.i].score,incumbentScore:m.trace.choices[m.trace.selected].score,origin:m.trace.choices[o.i].origin})),selected,actualReceipt:{admitted:dispatch.row.admitted,paid,code:end?.row.result?.code??null,durationSeconds:end?.row.result?.durationSeconds??0,ingestionId:end?.row.result?.ingestionId??null}});
   }
   distinct.set(k,entry);
  }
 }
 const entries=[...distinct.values()];
 out.push({seed:d.site.ecologySeed,seconds:d.seconds,authority:false,counts,familiarityCounts,familiarityStats:[...familiarity].map(([actor,x])=>({actor,stats:x.m.stats()})),distinctFeatureContexts:entries.length,withNativeMove:entries.filter(e=>e.matchingNativeMoves).length,withSelectedMove:entries.filter(e=>e.selected).length,coldSafeFeatureContexts:entries.filter(e=>e.coldSafeMenus).length,offers,entries,ownTransitions:d.recessTransitions.map(r=>({actor:r.actor,t:r.t,observedAt:r.at,cue:r.cue,context:r.context,before:r.before.ambient,inside:r.inside.ambient,after:r.after.ambient}))});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,interpretation:'strict prior actor-local cue/context, exact own menu/body, existing native move only; no knowledge that a feature has any effect',out},null,2)+'\n');
console.log(JSON.stringify(out.map(r=>({seed:r.seed,counts:r.counts,distinct:r.distinctFeatureContexts,native:r.withNativeMove,selected:r.withSelectedMove,coldSafe:r.coldSafeFeatureContexts,offers:r.offers.length,familiarity:r.familiarityCounts,transitions:r.ownTransitions.length}))));
