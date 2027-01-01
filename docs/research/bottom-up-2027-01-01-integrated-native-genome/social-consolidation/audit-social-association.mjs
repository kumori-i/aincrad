import fs from 'node:fs';import {createHash} from 'node:crypto';import a from 'node:assert/strict';import {createSocialAssociationMemory} from './social-association-memory.mjs';import {attest} from './native-prediction-port.mjs';import {cue,bodyAllows,distance} from './peer-cue.mjs';
const key=JSON.stringify,inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),models=new Map(),counts={},consolidations=[],opportunities=[],bodies=new Map(d.menuBodies.map(x=>[x.actor+':'+x.t,x]));
 const get=s=>{const k=key(s);if(!models.has(k)){let op=null,receipt=null;const model=createSocialAssociationMemory(s,(a,r)=>a===s.actor&&r===op?r:null,(a,r)=>a===s.actor&&r===receipt?r:null);
  models.set(k,{model,ob(r){op=r;try{return model.observe(r)}finally{op=null}},ow(r){receipt=r;try{return model.receiveOwn(r)}finally{receipt=null}}});
 }return models.get(k);};
 const scope=x=>({actor:x.actor,session:x.session,epoch:x.epoch,scene:x.scene});
 const events=[...d.bindingReports.filter(x=>x.record).map(x=>({kind:'social',t:x.record.t,r:x.record})),
 ...d.contacts.flatMap(c=>{const r=attest(c.actorId,c);return r?[{kind:'own',t:c.endTick,r}]:[]}),
 ...d.menus.map(x=>({kind:'menu',t:x.t,r:x}))];
 const order={menu:0,own:1,social:2};events.sort((x,y)=>x.t-y.t||order[x.kind]-order[y.kind]);
 for(const {kind,t,r} of events){
  if(kind==='social'){
   const m=get(scope(r)),z=m.ob(r);if(!z){inc(counts,'social-rejected');continue;}
   inc(counts,'social-retained');if(z.sources.length>=2){
    const q=m.model.query({...scope(r),cue:r.cue,t:t+1,at:r.at+1e-7});
    consolidations.push({scope:scope(r),t,at:r.at,cue:r.cue,motor:r.motor,distinctSources:z.sources.length,firstAt:z.firstAt,lastAt:z.lastAt,query:q});
   }
  }else if(kind==='own'){if(get(scope(r)).ow(r))inc(counts,'own-retained');else inc(counts,'own-rejected');}
  else {
   const actor=r.view.actor,token=d.rows.findLast(x=>x.actorId===actor&&x.t<=t)?.row.token;if(!token||token.epoch!==r.view.epoch)continue;
   const s={actor,session:token.session,epoch:token.epoch,scene:r.view.scene},slot=models.get(key(s));
   if(!slot||!r.actualMatch||r.need!=='understanding'||r.trace.selected!==0)continue;
   const b=bodies.get(actor+':'+t);if(!bodyAllows(b?.body,b?.lifecycle)||r.trace.sequence===0||r.trace.freeHand===0)continue;
   const base=r.trace.choices[0];if(!base)continue;
   const object=r.view.objects.find(o=>o.id===base.action?.targetId&&o.scene===s.scene&&o.motion==='still'&&o.count>0&&distance(r.view.position,o.position)<=80&&!r.view.inventory.includes(o.id));if(!object||!cue(object))continue;
   const q=slot.model.query({...s,cue:cue(object),t,at:r.at});
   if(!q.associations?.length)continue;
   inc(counts,'visible-matching-association-menu');inc(counts,q.reason);
   for(const x of q.associations.filter(x=>x.distinctSources>=2)){
    const age=(t-Math.max(...x.sources.map(z=>z.t)))/60;
    if(age>60)inc(counts,'consolidated-after-60s-menu');
    if(!x.personallyConfirmed&&!x.personallyContradicted&&!x.personalHistoryIncomplete&&age>60)inc(counts,'novel-consolidated-after-60s-menu');
   }
   if(q.reason!=='retained-tentative-association')continue;
   const x=q.supported[0],age=(t-Math.max(...x.sources.map(z=>z.t)))/60;
   if(age<=60||base.action.type===x.motor||x.sources.some(z=>z.source===object.id)||d.decisions.some(z=>z.actor===actor&&z.epoch===s.epoch&&z.t<t&&z.action?.targetId===object.id&&['grasp','pull','strike'].includes(z.action.type)))continue;
   const earlier=d.contacts.filter(c=>c.actorId===actor&&c.endTick<t).map(c=>attest(actor,c)).filter(c=>c&&c.session===s.session&&c.epoch===s.epoch&&c.scene===s.scene&&c.cue===cue(object));
   if(earlier.some(z=>['custody-acquired','material-detached'].includes(z.effect)))continue;
   const existing=[...d.proposals,...d.agencyOffers,...d.capacityOffers,...d.preparedOffers].some(z=>z.actor===actor&&z.t===t);
   if(existing)continue;
   const opts=r.trace.choices.flatMap((c,i)=>{const gap=base.score-c.score;return i>0&&i!==r.trace.sequence&&i!==r.trace.freeHand&&c.action?.targetId===object.id&&c.action.type===x.motor&&gap>0&&gap<1.5?[{i,gap,action:c.action}]:[]});
   if(!opts.length)continue;
   ok(x.sources.length>=2&&age>60);opportunities.push({t,actor,at:r.at,target:object.id,cue:cue(object),age,base:base.action,alternatives:opts,association:x});
  }
 }
 const final=[...models.entries()].map(([k,v])=>({scope:JSON.parse(k),state:v.model.inspect()}));
 out.push({seed:d.site.ecologySeed,arm:d.socialArm,counts,consolidations,opportunities,finalHash:createHash('sha256').update(key(final)).digest('hex')});console.log(JSON.stringify({seed:d.site.ecologySeed,arm:d.socialArm,counts,consolidations:consolidations.length,opportunities:opportunities.length}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
