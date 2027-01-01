import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {visualRoute} from './visual-route.mjs';
import {NPC_RULES} from './source/src/config.js';
const j=JSON.parse(fs.readFileSync(process.argv[2])),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(key(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1;
a.equal(j.site.ecologySeed,74195);a.equal(j.seconds,960);a.equal(j.proofDiagnostics.length,0);let checks=3;
const groups=new Map(),counts={},records=[],queries=j.routeQueries,feedback=new Map(j.routeFeedback.map(r=>[key(r.token),r])),dims=['progress','resistance','wetness','effort','traversal'];
for(const x of j.rows){const r=x.row,k=key(r.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
for(const q of queries){a.deepEqual(q.visual,visualRoute({position:q.position,scene:q.scene,at:q.at,cells:q.cells},q.action,NPC_RULES.tileSize,NPC_RULES.visionRadius));checks++;}
for(const rows of groups.values()){
 const c=rows.filter(x=>x.row.kind==='completion'&&['move','swim','climb'].includes(x.row.request?.type));if(c.length!==1)continue;inc(counts,'movement-completions');
 const qs=rows.filter(x=>x.row.kind==='request'),ds=rows.filter(x=>x.row.kind==='dispatch-return');if(qs.length!==1||ds.length!==1){inc(counts,'missing-capture');continue;}
 const b=qs[0].row,d=ds[0].row,e=c[0].row,t=e.token,p=feedback.get(key(t)),r=e.result;
 if(!rows.every(x=>x.actorId===t.actor)||d.admitted!==true||d.threw!==false||e.link!=='exact-active-or-synchronous-request'||!(b.recordSequence<d.recordSequence&&d.recordSequence<e.recordSequence)||key(d.normalizedRequest)!==key(e.request)||b.start.epoch!==t.epoch||e.end.epoch!==t.epoch||b.start.scene!==e.end.scene||!(r.durationSeconds>0&&r.durationSeconds<=e.end.at-b.start.at+1e-8)){inc(counts,'unqualified-completion');continue;}
 const q=queries.filter(x=>x.actor===t.actor&&x.epoch===t.epoch&&x.at===b.start.at&&x.scene===b.start.scene&&key(x.action)===key(e.request)&&key(x.position)===key(b.start.position));
 if(q.length!==1||!q[0].visual){inc(counts,'no-exact-visible-query');continue;}
 const v=p?.event;if(!p||p.actorId!==t.actor||v.id!==e.eventId||v.at!==e.end.at||v.type!=='action'||v.scene!==e.end.scene||key(v.startPosition)!==key(b.start.position)||key(v.position)!==key(e.end.position)||key(v.action)!==key(e.request)||v.result.code!==r.code||v.result.ok!==r.ok||v.result.durationSeconds!==r.durationSeconds||!dims.every(k=>typeof v.result.movement?.[k]==='string')){inc(counts,'no-exact-own-feedback');continue;}
 const rec={actor:t.actor,session:t.session,epoch:t.epoch,scene:v.scene,at:b.start.at,ended:e.end.at,sequence:t.sequence,verb:e.request.type,cue:q[0].visual.cue,start:q[0].position,target:q[0].action.target,outputs:Object.fromEntries(dims.map(x=>[x,v.result.movement[x]])),ok:r.ok};records.push(rec);inc(counts,'qualified');inc(counts,'traversal:'+rec.outputs.traversal);checks++;
}
const totals=()=>({n:0,motor:0,context:0,matched:0,matchedMotor:0,matchedContext:0,better:0,worse:0,tied:0});
const all=totals(),byDimension={},byActor={},byMotor={},forecasts=[],opportunities=[];
const predict=(rows,q,d)=>{
 const prior=rows.filter(p=>p.actor===q.actor&&p.epoch===q.epoch&&p.scene===q.scene&&p.ended<q.at&&p.verb===q.verb&&q.start&&q.target&&Math.hypot(p.start.x-q.start.x,p.start.y-q.start.y)>=NPC_RULES.tileSize&&key(p.target)!==key(q.target)),matched=prior.filter(p=>p.cue===q.cue);
 const labels=[...new Set(prior.map(p=>p.outputs[d]))].sort();labels.push(null);
 const generic=labels.map(l=>(prior.filter(p=>p.outputs[d]===l).length+2/labels.length)/(prior.length+2));
 const context=matched.length>=3?labels.map((l,i)=>(matched.filter(p=>p.outputs[d]===l).length+4*generic[i])/(matched.length+4)):generic;
 return {labels,generic,context,matching:matched.length,prior:prior.length};
};
const loss=(p,actual,k)=>{let i=p.labels.indexOf(actual);if(i<0)i=p.labels.indexOf(null);return p[k].reduce((s,x,j)=>s+(x-Number(i===j))**2,0);};
for(const r of records)for(const d of dims){const p=predict(records,r,d),g=loss(p,r.outputs[d],'generic'),c=loss(p,r.outputs[d],'context');for(const s of [all,byDimension[d]??=totals(),byActor[r.actor]??=totals(),byMotor[r.verb]??=totals()]){s.n++;s.motor+=g;s.context+=c;if(p.matching>=3){s.matched++;s.matchedMotor+=g;s.matchedContext+=c;if(c<g-1e-12)s.better++;else if(c>g+1e-12)s.worse++;else s.tied++;}}
 forecasts.push({actor:r.actor,sequence:r.sequence,at:r.at,dimension:d,actual:r.outputs[d],...p});
}
for(const m of j.routeMenus){
 for(const o of m.options){a.deepEqual(o.visual,visualRoute({position:m.position,at:m.at,scene:m.scene,cells:m.cells},o.action,NPC_RULES.tileSize,NPC_RULES.visionRadius));checks++;}
 const d=j.decisions.find(x=>x.t===m.t&&x.actor===m.actor&&x.epoch===m.epoch),base=m.options.find(o=>o.index===m.selected);
 if(!d||d.need!=='understanding'||!base?.visual||key(base.action)!==key(d.action))continue;inc(counts,'optional-movement-menus');
 for(const x of m.options.filter(o=>o.index!==m.selected&&o.score>0&&o.visual&&o.action.type===base.action.type&&key(o.action)!==key(base.action)&&o.visual.cue!==base.visual.cue)){
  inc(counts,'distinct-visible-alternatives');const deltas=[];
  for(const d of dims){const q={actor:m.actor,epoch:m.epoch,scene:m.scene,at:m.at,verb:base.action.type},p=predict(records,{...q,cue:base.visual.cue,start:m.position,target:base.action.target},d),r=predict(records,{...q,cue:x.visual.cue,start:m.position,target:x.action.target},d);a.deepEqual(p.labels,r.labels);checks++;
   if(p.matching<3||r.matching<3)continue;const tv=p.context.reduce((s,v,i)=>s+Math.abs(v-r.context[i]),0)/2;if(tv>=.2)deltas.push({dimension:d,tv,base:p,alternative:r});
  }
  if(deltas.length)opportunities.push({actor:m.actor,at:m.at,t:m.t,base:base.action,alternative:x.action,baseCue:base.visual.cue,alternativeCue:x.visual.cue,deltas});
 }
}
const result={checks,counts,records:records.length,metrics:all,byDimension,byActor,byMotor,opportunities,recordsHash:hash(records),forecastHash:hash(forecasts)};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,counts,records:records.length,metrics:all,byDimension,opportunities:opportunities.length},null,2));
