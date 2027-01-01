// Private developmental memory of one's own action opportunities in observed
// body states. No motor-specific feasibility rules or body-state threshold.
// It learns availability in the host's *actual* menu, not physical success.
export const READINESS_RULES=Object.freeze({targets:64,contexts:16,motors:16,minMatchedTargets:2});
const keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0;
const validScope=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch);
const same=(s,r)=>r&&keys.every(k=>s[k]===r[k]);
const avg=a=>a.reduce((sum,x)=>sum+x,0)/a.length;
export function createOwnReadinessMemory(scope,attest){
 if(!validScope(scope)||typeof attest!=='function')throw new TypeError('invalid readiness scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));let last=-1,targets=new Map(),closed=false;
 const key=(t,c)=>JSON.stringify([t,c]);
 function receive(evidence){
  if(closed)return null;const batch=attest(s.actor,evidence);
  if(!same(s,batch)||!stamp(batch.t)||batch.t<=last||!str(batch.context)||!Array.isArray(batch.rows)||!batch.rows.length||batch.rows.length>READINESS_RULES.targets*READINESS_RULES.motors)return null;
  const rows=batch.rows,seen=new Set();
  // Atomic validation. Distinct actual local targets/actions in one own menu.
  for(const r of rows){
   if(!r||!str(r.target)||!str(r.cue)||!str(r.motor)||typeof r.available!=='boolean')return null;
   const k=JSON.stringify([r.target,r.cue,r.motor]);if(seen.has(k))return null;seen.add(k);
  }
  for(const r of rows){
   const k=key(r.target,r.cue);
   let g=targets.get(k);
   if(!g){g={target:r.target,cue:r.cue,motors:new Map()};targets.set(k,g);if(targets.size>READINESS_RULES.targets)targets.delete(targets.keys().next().value);}
   let states=g.motors.get(r.motor);
   if(!states){states=new Map();g.motors.set(r.motor,states);if(g.motors.size>READINESS_RULES.motors)g.motors.delete(g.motors.keys().next().value);}
   const previous=states.get(batch.context);
   // Repeated identical menus do not accumulate support. Contradictions mark
   // a cell ambiguous, never silently overwrite the less convenient outcome.
   const next={first:previous?.first??batch.t,last:batch.t,mask:(previous?.mask??0)|(r.available?2:1)};
   states.set(batch.context,next);if(states.size>READINESS_RULES.contexts)states.delete(states.keys().next().value);
  }
  last=batch.t;return rows.length;
 }
 function predict(q){
  if(closed||!same(s,q)||!stamp(q.t)||q.t<=last||!['target','cue','context','motor'].every(k=>str(q[k])))return null;
  const groups=[];
  for(const g of targets.values()){
   if(g.target===q.target)continue;const raw=g.motors.get(q.motor);if(!raw)continue;
   const states=new Map([...raw].filter(([,x])=>x.last<q.t&&x.mask!==3).map(([st,x])=>[st,x.mask===2?1:0]));
   if(states.size)groups.push({target:g.target,cue:g.cue,states});
  }
  function estimate(gs,ctx=null){
   const by=new Map();
   for(const g of gs){const v=ctx===null?[...g.states.values()]:g.states.has(ctx)?[g.states.get(ctx)]:[];if(!v.length)continue;
    if(!by.has(g.target))by.set(g.target,[]);by.get(g.target).push(...v);}
   const ps=[...by.values()].map(avg);return {p:(1+ps.reduce((sum,x)=>sum+x,0))/(2+ps.length),targets:ps.length};
  }
  const local=groups.filter(g=>g.cue===q.cue),global=estimate(groups),specific=estimate(local),globalContext=estimate(groups,q.context),localContext=estimate(local,q.context);
  const baseline=specific.targets>=2?specific:global,contextual=localContext.targets>=2?localContext:globalContext;
  const by=new Map();for(const g of groups){
   if(!g.states.has(q.context)||new Set(g.states.values()).size<2)continue;
   if(!by.has(g.target))by.set(g.target,new Set());by.get(g.target).add(g.states.get(q.context));
  }
  const matched=[...by].map(([target,v])=>({target,votes:[...v]})),votes=new Set(matched.flatMap(r=>r.votes));
  const tentative=matched.length>=READINESS_RULES.minMatchedTargets&&votes.size===1?[...votes][0]:null;
  return {baseline,contextual,selected:tentative===null?baseline.p:contextual.p,matched,tentative,contextGuaranteed:false};
 }
 function inspect(){return structuredClone([...targets].map(([k,g])=>[k,{target:g.target,cue:g.cue,motors:[...g.motors].map(([m,st])=>[m,[...st]])}]));}
 return Object.freeze({receive,predict,inspect,stats:()=>({targets:targets.size,last}),close(){closed=true;targets.clear();}});
}
