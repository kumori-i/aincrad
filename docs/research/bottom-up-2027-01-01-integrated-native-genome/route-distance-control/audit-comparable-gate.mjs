import fs from 'node:fs';import a from 'node:assert/strict';import {NPC_RULES} from './source/src/config.js';import {bodyAllows} from './peer-cue.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2])),records=JSON.parse(fs.readFileSync(process.argv[3])).records,key=x=>JSON.stringify(x),tile=NPC_RULES.tileSize,dims=['progress','wetness','effort','traversal'];a.ok(Number.isFinite(tile)&&tile>0);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),bin=r=>{const n=dist(r.start,r.target)/tile;return n<2?0:n<4?1:n<8?2:3;};
const blank=()=>({n:0,motor:0,distance:0,context:0,contextCount:0,contextDistance:0,contextLoss:0,better:0,worse:0,tied:0});
const result={seed:j.site.ecologySeed,tile,variants:{},menu:{},comparisonMenus:[]};let checks=0;
for(const strict of [false,true]){
 const all=blank(),byActor={},byDimension={};
 for(const r of records){
  const prior=records.filter(p=>p.actor===r.actor&&p.session===r.session&&p.epoch===r.epoch&&p.scene===r.scene&&p.ended<r.at&&p.verb===r.verb&&(!strict||dist(p.start,r.start)>=tile&&key(p.target)!==key(r.target)));
  const length=prior.filter(p=>bin(p)===bin(r)),context=length.filter(p=>p.cue===r.cue);
  for(const d of dims){const labels=[...new Set(prior.map(p=>p.outputs[d]))].sort();labels.push(null);
   const g=labels.map(l=>(prior.filter(p=>p.outputs[d]===l).length+2/labels.length)/(prior.length+2));
   const mix=(rows,p)=>rows.length>=3?labels.map((l,i)=>(rows.filter(r=>r.outputs[d]===l).length+4*p[i])/(rows.length+4)):p;
   const l=mix(length,g),c=mix(context,l),actual=labels.includes(r.outputs[d])?r.outputs[d]:null,idx=labels.indexOf(actual),loss=p=>p.reduce((s,x,i)=>s+(x-Number(i===idx))**2,0);
   for(const p of [g,l,c]){a.ok(Math.abs(p.reduce((s,x)=>s+x,0)-1)<1e-10);checks++;}
   const x=loss(g),y=loss(l),z=loss(c);
   for(const s of [all,byActor[r.actor]??=blank(),byDimension[d]??=blank()]){s.n++;s.motor+=x;s.distance+=y;s.context+=z;if(context.length>=3){s.contextCount++;s.contextDistance+=y;s.contextLoss+=z;if(z<y-1e-12)s.better++;else if(z>y+1e-12)s.worse++;else s.tied++;}}
  }
 }
 result.variants[strict?'distinct':'all']={metrics:all,byActor,byDimension};
}
const inc=k=>result.menu[k]=(result.menu[k]??0)+1;
for(const m of j.routeMenus){
 const b=j.menuBodies.find(x=>x.t===m.t&&x.actor===m.actor),d=j.decisions.find(x=>x.t===m.t&&x.actor===m.actor&&x.epoch===m.epoch),menu=j.menus.find(x=>x.t===m.t&&x.view.actor===m.actor&&x.view.epoch===m.epoch),base=m.options.find(x=>x.index===m.selected);
 if(!b||!d||!menu||d.need!=='understanding'||!menu.actualMatch||!bodyAllows(b.body,b.lifecycle)||!base?.visual||base.action.type!=='move'||key(base.action)!==key(d.action))continue;
 for(const o of m.options.filter(x=>x.index!==m.selected&&x.action.type===base.action.type&&x.score>0&&x.visual&&x.visual.cue!==base.visual.cue&&key(x.action)!==key(base.action))){
  inc('distinct-alternatives');const ratio=o.visual.distance/base.visual.distance;
  if(ratio<.75||ratio>1.25){inc('unmatched-range');continue;}
  const p=menu.view.objects.find(p=>p.id===o.origin?.objectId&&p.scene===m.scene&&p.motion==='still'&&p.count>0&&key(p.position)===key(o.origin.position));
  if(!p||menu.tried.includes(p.id)){inc('no-new-visible-origin');continue;}
  inc('comparable-new-origin');const item={actor:m.actor,at:m.at,t:m.t,base:base.action,alternative:o.action,ratio};result.comparisonMenus.push(item);
  if(base.origin!==null||base.score-o.score>1.5){inc('preserve-intent-or-score');continue;}
  function forecast(option){
   const q={actor:m.actor,epoch:m.epoch,scene:m.scene,at:m.at,verb:option.action.type,start:m.position,target:option.action.target,cue:option.visual.cue};
   const all=records.filter(r=>r.actor===q.actor&&r.epoch===q.epoch&&r.scene===q.scene&&r.ended<q.at&&r.verb===q.verb&&dist(r.start,q.start)>=tile&&key(r.target)!==key(q.target));
   if(new Set(all.map(r=>r.session)).size!==1)return null;
   const length=all.filter(r=>bin(r)===bin(q)),matched=length.filter(r=>r.cue===q.cue);if(matched.length<3)return null;
   const labels=[...new Set(all.map(r=>r.outputs.progress))].sort();labels.push(null);
   const g=labels.map(l=>(all.filter(r=>r.outputs.progress===l).length+2/labels.length)/(all.length+2));
   const mix=(rs,prior)=>labels.map((l,i)=>(rs.filter(r=>r.outputs.progress===l).length+4*prior[i])/(rs.length+4));
   const p=mix(matched,mix(length,g));if(!labels.includes('steady')||!labels.includes('negligible'))return null;
   return {matching:matched.length,steady:p[labels.indexOf('steady')],negligible:p[labels.indexOf('negligible')]};
  }
  const b=forecast(base),alt=forecast(o);if(!b||!alt){inc('no-distance-context-support');continue;}
  item.predictions={base:b,alternative:alt};
  if(b.negligible-alt.negligible>=.15&&alt.steady-b.steady>=.10)inc('bounded-predictive-gate');else inc('no-material-progress-difference');
 }
}
result.checks=checks;fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({seed:result.seed,variants:Object.fromEntries(Object.entries(result.variants).map(([k,v])=>[k,v.metrics])),menu:result.menu},null,2));
