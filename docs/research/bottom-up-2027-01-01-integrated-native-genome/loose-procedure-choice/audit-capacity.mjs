import fs from 'node:fs';import a from 'node:assert/strict';import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const [j,control,causal]=process.argv.slice(2,5).map(p=>JSON.parse(fs.readFileSync(p))),actor=causal.intervention.actor,at=causal.intervention.at,cap=DISCOVERY_RULES.capacity;
const origin=causal.results.active.origin,old=causal.results.shadow.origin;a.ok(origin&&old);
function examine(r,o){
 const gate=r.menus.find(m=>m.view.actor===actor&&m.at===at),menus=r.menus.filter(m=>m.view.actor===actor&&m.at>o.at&&m.view.objects.some(x=>x.id===o.output));
 a.ok(gate);const available=menus.filter(m=>m.trace.choices.some(c=>c.action?.targetId===o.output&&c.action.type==='grasp')),full=menus.filter(m=>m.view.inventory.length>=cap);
 const fullAvailable=available.filter(m=>m.view.inventory.length>=cap);a.equal(fullAvailable.length,0);
 const custody=r.rows.filter(x=>x.row.kind==='completion'&&x.row.request?.targetId===o.output&&x.row.request.type==='grasp'&&x.row.result?.ok===true).map(x=>({actor:x.actorId,at:x.row.end.at,event:x.row.eventId}));
 const first=available[0]??null;
 return {output:o.output,looseAt:o.at,gateInventory:gate.view.inventory.length,capacity:cap,visibleMenus:menus.length,fullVisibleMenus:full.length,graspOfferedMenus:available.length,firstGraspOfferedAt:first?.at??null,delayToFirstOffered:first?first.at-o.at:null,graspSelected:available.filter(m=>m.actual?.type==='grasp'&&m.actual.targetId===o.output).length,custody,earlyFullMenus:menus.filter(m=>m.at<o.at+30&&m.view.inventory.length>=cap).length};
}
const result={active:examine(j,origin),shadow:examine(control,old),interpretation:'Own native hand capacity and optional menu availability are observed; absence is not inferred as a learned cause. No claim capacity was the only later bottleneck.'};
fs.writeFileSync(process.argv[5],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
