// Learn physical relation change from one's own paid sensory experience.
// Transfer only positive, actor-relative scene/body contact patterns.
// No peer private inventory/action/outcome, ownership/permission or reward.
export const SOCIAL_CUSTODY_RELATION_RULES=Object.freeze({frameTicks:15,maxObserverTravel:8,maxSubjectTravel:20,maxRelativeContact:24,perRelationLimit:64,minimumDistinct:3,classes:Object.freeze([-1,0,1])});
const R=SOCIAL_CUSTODY_RELATION_RULES,K=['actor','session','epoch','scene'],REL=['scene-scene','scene-body','body-scene','body-body'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,int=Number.isSafeInteger,finite=Number.isFinite,point=p=>finite(p?.x)&&finite(p?.y),same=(s,r)=>r&&K.every(k=>s[k]===r[k]),copy=structuredClone,dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),cue=o=>o?.appearance&&['shape','color','texture'].every(k=>str(o.appearance[k]))?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
const no=reason=>({reason,authority:false,uncertain:true});
function itemMap(f,role){
 if(!f?.awake||!point(f.position)||!Array.isArray(f.objects))return null;
 const subject=f[role];if(!subject||!str(subject.id)||!point(subject.position)||role==='own'&&subject.id!==f.actor||role==='peer'&&subject.id===f.actor)return null;
 const world=new Map(),body=new Map(),ambiguous=new Set();
 const add=(map,x,pos)=>{if(!x||!str(x.id)||!cue(x)||!point(pos))return;if(map.has(x.id)&&(map===world||map.get(x.id).cue!==cue(x)))ambiguous.add(x.id);else map.set(x.id,{cue:cue(x),position:pos});};
 for(const o of f.objects)if(o.scene===f.scene&&o.motion==='still'&&finite(o.count)&&o.count>0)add(world,o,o.position);
 for(const g of subject.grips??[])if(g.visibility==='occupied'&&point(g.position)&&dist(g.position,subject.position)<=R.maxRelativeContact)add(body,g.body,g.position);
 const h=subject.handling;if(h?.visibility==='handling'&&point(h.item?.position)&&dist(h.item.position,subject.position)<=R.maxRelativeContact)add(body,h.item,h.item.position);
 for(const id of world.keys())if(body.has(id))ambiguous.add(id);
 return {subject,world,body,ambiguous};
}
export function positiveCustodyRelation(scope,before,after,role,target){
 if(!scope||!['own','peer'].includes(role)||!str(target)||!before||!after||[before,after].some(f=>f.actor!==scope.actor||f.epoch!==scope.epoch||f.scene!==scope.scene||!int(f.t))||after.t-before.t!==R.frameTicks)return no('scope-or-frame-gap');
 const a=itemMap(before,role),b=itemMap(after,role);if(!a||!b||a.subject.id!==b.subject.id||dist(before.position,after.position)>R.maxObserverTravel||dist(a.subject.position,b.subject.position)>R.maxSubjectTravel)return no('subject-unobserved-or-moving');
 if(a.ambiguous.has(target)||b.ambiguous.has(target))return no('ambiguous-positive-relation');
 const x=a.world.get(target)??a.body.get(target),y=b.world.get(target)??b.body.get(target);
 if(!x||!y||x.cue!==y.cue)return no('no-continuous-positive-identity');
 const relation=(a.world.has(target)?'scene':'body')+'-'+(b.world.has(target)?'scene':'body');
 return {...no('positive-relative-contact-relation'),record:{...Object.fromEntries(K.map(k=>[k,scope[k]])),subject:a.subject.id,target,cue:x.cue,begin:before.t,end:after.t,relation,from:copy(x.position),to:copy(y.position)}};
}
export function observedCustodyChanges(scope,before,after,role){
 const a=itemMap(before,role),b=itemMap(after,role);if(!a||!b)return [];
 const ids=new Set([...a.world.keys(),...a.body.keys()]);
 const results=[];
 for(const id of ids)if(a.world.has(id)&&b.body.has(id)||a.body.has(id)&&b.world.has(id)){
  const r=positiveCustodyRelation(scope,before,after,role,id);
  if(r.record&&['scene-body','body-scene'].includes(r.record.relation))results.push(r.record);
 }
 return results;
}
function rate(rows){
 const groups=new Map();for(const x of rows){const g=groups.get(x.target)??[];g.push(x);groups.set(x.target,g);}
 const counts=R.classes.map(()=>1),examples=[];
 for(const [target,g] of groups){const p=R.classes.map(k=>g.filter(x=>x.delta===k).length/g.length);p.forEach((x,i)=>counts[i]+=x);examples.push({target,events:g.map(x=>x.event),probabilities:p});}
 return {probabilities:counts.map(x=>x/(R.classes.length+groups.size)),distinct:groups.size,examples,supported:groups.size>=R.minimumDistinct};
}
export function createOwnSocialCustodyRelation(scope,attestOwn){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!int(scope.epoch)||scope.epoch<0||typeof attestOwn!=='function')throw TypeError('private scope/physical receipt required');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),records=[];let lastEvent=-1,lastEnd=-1,closed=false;
 function forecast(before,after,role,target){
  if(closed)return no('closed');const z=positiveCustodyRelation(s,before,after,role,target);if(!z.record)return z;
  const q=z.record,prior=records.filter(r=>r.end<q.begin&&r.target!==target),base=rate(prior),local=rate(prior.filter(r=>r.relation===q.relation)),chosen=local.supported?local:base;
  const max=Math.max(...chosen.probabilities),i=chosen.probabilities.indexOf(max),unique=chosen.probabilities.filter(v=>v===max).length===1;
  return {...no(local.supported?'own-learned-relative-custody':'insufficient-own-relation-support'),observation:q,base,local,probabilities:chosen.probabilities,supported:local.supported,delta:local.supported&&unique?R.classes[i]:null};
 }
 function remember(before,after,target,evidence){
  if(closed)return no('closed');
  let r;try{r=attestOwn(s,evidence)}catch{return no('unattested-own-receipt');}
  if(!same(s,r)||r.kind!=='own-paid-contact-delta'||r.target!==target||!int(r.event)||r.event<=lastEvent||!int(r.completion)||!finite(r.paid)||r.paid<=0||!R.classes.includes(r.delta))return no('unattested-own-receipt');
  const z=forecast(before,after,'own',target);if(!z.observation||r.completion<=z.observation.begin||r.completion>z.observation.end||z.observation.end<lastEnd)return no('receipt-not-in-positive-window');
  const rec={...z.observation,event:r.event,completion:r.completion,paid:r.paid,delta:r.delta,kind:'own-paid-contact-delta'};
  records.push(rec);lastEvent=r.event;lastEnd=rec.end;
  const xs=records.filter(x=>x.relation===rec.relation);if(xs.length>R.perRelationLimit)records.splice(records.indexOf(xs[0]),1);
  return {...no('retained-own-relative-custody'),record:copy(rec),beforeLearning:z};
 }
 return Object.freeze({forecast,remember,inspect:()=>copy(records),close(){closed=true;records.length=0;}});
}
