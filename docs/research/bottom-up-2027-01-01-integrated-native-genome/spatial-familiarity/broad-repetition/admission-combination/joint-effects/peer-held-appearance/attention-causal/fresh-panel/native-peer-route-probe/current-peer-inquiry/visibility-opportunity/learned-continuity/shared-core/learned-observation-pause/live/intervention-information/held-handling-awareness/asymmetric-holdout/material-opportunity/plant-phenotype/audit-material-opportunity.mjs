// Read-only individual sensed material variety and personally tried
// cue coverage, no hidden engine food labels. Use only actual native
// observed menu objects, own held inventory, prior actual sample
// attempt history and perception. Helps decide whether ecological
// complexity, not a weaker decision gate, is the real bottleneck.
import fs from 'node:fs';import a from 'node:assert/strict';import {cue} from './peer-cue.mjs';import {ownSampleHistory} from './own-sample-history.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f));eq(d.proofDiagnostics.length,0);const actors=[];
 for(const p of d.heldGestureLive){
  const actor=p.scope.actor,menus=d.menus.filter(m=>m.view.actor===actor&&m.view.epoch===p.scope.epoch&&m.view.scene==='valley'),held=new Map(),seen=new Map();
  for(const m of menus)for(const o of m.view.objects){const k=cue(o);if(!k)continue;if(!seen.has(k))seen.set(k,m.at);if(m.view.inventory.includes(o.id)){if(!held.has(k))held.set(k,{firstAt:m.at,ids:[]});const x=held.get(k);if(!x.ids.includes(o.id))x.ids.push(o.id);}}
  const scope={...p.scope,scene:'valley'},samples=ownSampleHistory(scope,Math.round(d.seconds*60)+1,d),first=new Map();
  for(const s of samples){
   if(!s.cue)continue;
   const decision=d.decisions.find(x=>x.actor===actor&&x.epoch===p.scope.epoch&&x.t===s.t&&x.action?.type==='sample'&&x.action.targetId===s.target);ok(decision);
   const rows=d.rows.filter(x=>x.actorId===actor&&x.t===s.t&&x.row.token.epoch===p.scope.epoch&&x.row.token.session===p.scope.session),req=rows.find(x=>x.row.kind==='request'),dispatch=rows.find(x=>x.row.kind==='dispatch-return');ok(req&&dispatch);eq(dispatch.row.normalizedRequest,decision.action);
   if(!first.has(s.cue))first.set(s.cue,s.t/60);
  }
  const bins=[150,300,600,900,1200,1800].map(t=>({t,everSeen:[...seen.values()].filter(x=>x<=t).length,everHeld:[...held.values()].filter(x=>x.firstAt<=t).length,tried:[...first.values()].filter(x=>x<=t).length,heldNotTried:[...held.entries()].filter(([k,x])=>x.firstAt<=t&&(!first.has(k)||first.get(k)>t)).length}));
  actors.push({actor,seen:[...seen.entries()].map(([cue,at])=>({cue,at})),held:[...held.entries()].map(([cue,x])=>({cue,...x,firstSample:first.get(cue)??null})),samples:samples.length,unknownSamples:samples.filter(s=>!s.cue).length,first:[...first.entries()].map(([cue,at])=>({cue,at})),bins});
 }
 out.push({seed:d.site.ecologySeed,arm:d.phenotypeArm,actors});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,arm:x.arm,actors:x.actors.map(y=>({actor:y.actor,held:y.held.length,tried:y.first.length,unknown:y.unknownSamples,bins:y.bins}))}))}));
