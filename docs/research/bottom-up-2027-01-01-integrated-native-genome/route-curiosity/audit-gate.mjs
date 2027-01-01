import fs from 'node:fs';import a from 'node:assert/strict';import {bodyAllows} from './peer-cue.mjs';import {distance,cue} from './route-proof.mjs';import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const j=JSON.parse(fs.readFileSync(process.argv[2])),raw=JSON.parse(fs.readFileSync(process.argv[3])),records=raw.records,key=x=>JSON.stringify(x),counts={},gates=[],used=new Set(),inc=k=>counts[k]=(counts[k]??0)+1;
const distinct=rs=>[...new Map(rs.map(r=>[key(r.target),r])).values()];
for(const m of j.routeMenus){
 const menu=j.menus.find(x=>x.t===m.t&&x.view.actor===m.actor&&x.view.epoch===m.epoch),b=j.menuBodies.find(x=>x.t===m.t&&x.actor===m.actor),d=j.decisions.find(x=>x.t===m.t&&x.actor===m.actor&&x.epoch===m.epoch),base=m.options.find(o=>o.index===m.selected);
 if(!menu||!b||!d||d.need!=='understanding'||m.selected!==0||!menu.actualMatch||!bodyAllows(b.body,b.lifecycle)||!base?.visual||base.action.type!=='move'||key(base.action)!==key(d.action)){inc('ineligible-menu');continue;}
 const seen=records.filter(r=>r.actor===m.actor&&r.epoch===m.epoch&&r.scene===m.scene&&r.ended<m.at&&r.verb===base.action.type),prior=distinct(seen.filter(r=>r.cue===base.visual.cue)),failure=prior.filter(r=>r.outputs.progress==='negligible');
 if(prior.length<3||failure.length/prior.length<2/3||prior.some(r=>r.outputs.progress==='steady')){inc('no-supported-incumbent-mismatch');continue;}
 const id=key([m.actor,m.epoch,base.visual.cue]);if(used.has(id)){inc('already-investigated');continue;}
 for(const o of m.options.filter(o=>o.index!==0&&o.action.type==='move'&&o.score>0&&o.visual&&o.visual.cue!==base.visual.cue&&o.origin)){
  const older=distinct(seen.filter(r=>r.cue===o.visual.cue));if(older.length>=3||older.some(r=>r.outputs.progress==='negligible')){inc('alternative-not-unknown');continue;}
  const p=menu.view.objects.find(p=>p.id===o.origin.objectId&&p.scene===m.scene&&p.motion==='still'&&p.count>0&&key(p.position)===key(o.origin.position)&&cue(p));
  if(!p||o.origin.observedAt>m.at||distance(m.position,p.position)<=DISCOVERY_RULES.reach||distance(m.position,p.position)-distance(o.action.target,p.position)<=20||menu.tried.includes(p.id)){inc('no-current-feasible-origin');continue;}
  gates.push({actor:m.actor,epoch:m.epoch,t:m.t,at:m.at,base:base.action,alternative:o.action,baseCue:base.visual.cue,alternativeCue:o.visual.cue,priorTargets:prior.map(r=>({target:r.target,progress:r.outputs.progress,ended:r.ended})),alternativePrior:older});used.add(id);inc('gate');break;
 }
}
const result={counts,gates};fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
