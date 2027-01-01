// Pilot: does the same learned readiness mechanism anticipate an available
// operation on items already personally held, from felt digestion/hunger?
// The labels are actual optional offers, not physical success or food value.
import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnReadinessMemory} from './own-readiness.mjs';import {cue} from './peer-cue.mjs';
const tests=['digestion','hunger','occupied'],out=[];let checks=0;
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),body=new Map(d.menuBodies.map(x=>[JSON.stringify([x.actor,x.t]),x])),models=new Map(),seen=new Set(),scores={};
 for(const m of d.menus){
  const v=m.view,actor=v.actor,b=body.get(JSON.stringify([actor,m.t])),req=d.rows.find(x=>x.actorId===actor&&x.t===m.t&&x.row.kind==='request'&&x.row.token.epoch===v.epoch);
  if(!req||!b||b.lifecycle!=='AWAKE'||!m.actualMatch||m.need!=='understanding')continue;
  const scope={actor,session:req.row.token.session,epoch:v.epoch,scene:v.scene};
  const opts=new Map();for(const c of m.trace.choices){if(!c.action?.targetId)continue;if(!opts.has(c.action.targetId))opts.set(c.action.targetId,new Set());opts.get(c.action.targetId).add(c.action.type);}
  const rows=v.objects.filter(o=>o.scene===v.scene&&v.inventory.includes(o.id)&&o.count>0&&cue(o)&&opts.has(o.id)&&[...opts.get(o.id)].some(m=>m!=='sample')).map(o=>({target:o.id,cue:cue(o),motor:'sample',available:opts.get(o.id).has('sample')}));
  if(!rows.length)continue;
  for(const feature of tests){
   const context=feature==='occupied'?String(v.inventory.length):b.body[feature];if(typeof context!=='string')continue;
   const k=JSON.stringify([scope,feature]);if(!models.has(k))models.set(k,createOwnReadinessMemory(scope,(_,x)=>x));const mem=models.get(k);
   for(const r of rows){
    const k0=JSON.stringify([k,r.target,r.cue,context]);if(seen.has(k0))continue;seen.add(k0);
    const q={...scope,t:m.t,target:r.target,cue:r.cue,motor:r.motor,context},p=mem.predict(q);a.ok(p);checks++;
    const z={t:m.t,target:r.target,context,actual:Number(r.available),baseline:p.baseline.p,selected:p.selected,tentative:p.tentative,contextual:p.contextual.p};
    (scores[actor+'/'+feature]??=[]).push(z);
   }
   a.equal(mem.receive({...scope,t:m.t,context,rows}),rows.length);checks++;
  }
 }
 const stats={};for(const [k,rs] of Object.entries(scores)){
  const b=f=>rs.reduce((n,r)=>n+(r[f]-r.actual)**2,0)/rs.length;
  const contexts={};for(const r of rs){const v=contexts[r.context]??={n:0,positive:0};v.n++;v.positive+=r.actual;}
  const paired=rs.filter(x=>x.tentative!==null);
  stats[k]={n:rs.length,positive:rs.filter(r=>r.actual).length,contexts,baselineBrier:b('baseline'),selectedBrier:b('selected'),contextualBrier:b('contextual'),paired:paired.length,correct:paired.filter(r=>r.actual===r.tentative).length,wrong:paired.filter(r=>r.actual!==r.tentative).length};
 }
 out.push({seed:d.site.ecologySeed,seconds:d.seconds,stats});console.log(d.site.ecologySeed,stats);
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,out},null,2)+'\n');
