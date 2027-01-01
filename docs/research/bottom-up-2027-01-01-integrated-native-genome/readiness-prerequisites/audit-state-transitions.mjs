import fs from 'node:fs';import a from 'node:assert/strict';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';import {readinessCue} from './native-readiness-port.mjs';
const key=x=>JSON.stringify(x),same=(x,y)=>key(x)===key(y),results=[];
let checks=0;
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),menus=new Map(d.menus.filter(m=>m.actualMatch&&m.need==='understanding').map(m=>[key([m.t,m.view.actor]),m])),actors=new Map(),byToken=new Map();
 for(const rr of d.rows){const k=key(rr.row.token);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(rr);}
 for(const x of d.decisions){if(!actors.has(x.actor))actors.set(x.actor,[]);actors.get(x.actor).push(x);}
 const observed=[],reasons={},skip=k=>{reasons[k]=(reasons[k]??0)+1;};
 for(const rs of byToken.values()){
  const req=rs.find(x=>x.row.kind==='request'),dispatch=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');if(!req||!dispatch||!end||rs.length!==3)continue;
  const token=req.row.token,actor=req.actorId,action=end.row.request,motor=action?.type,paid=end.row.result?.durationSeconds;
  if(!action?.targetId||!Object.hasOwn(DISCOVERY_RULES.durations,motor)||dispatch.row.threw||!dispatch.row.admitted||typeof end.row.result?.ok!=='boolean'||!(paid>0)||paid>DISCOVERY_RULES.durations[motor]+1e-8||paid+1e-8<DISCOVERY_RULES.durations[motor]*DISCOVERY_RULES.minimumCostMultiplier)continue;
  const start=menus.get(key([req.t,actor]));if(!start){skip('no-own-optional-start');continue;}
  const next=actors.get(actor)?.find(x=>x.t>end.t);
  const after=next?menus.get(key([next.t,actor])):null;
  if(!after||end.row.end.at+10<after.at||after.at<=end.row.end.at){skip('no-near-next-own-optional-observation');continue;}
  if(!same(start.actual,action)||!same(dispatch.row.normalizedRequest,action)||token.actor!==actor||token.epoch!==start.view.epoch||token.epoch!==after.view.epoch||req.row.start.scene!==start.view.scene||start.view.scene!==after.view.scene||end.row.end.scene!==after.view.scene||!same(req.row.start.position,start.view.position)||req.row.start.at!==start.at||!(req.t<=dispatch.t&&dispatch.t<end.t&&end.t<after.t)||end.row.end.at-req.row.start.at+1e-8<paid){skip('scope-or-endpoint-mismatch');continue;}
  // An intervening own decision/request invalidates direct attribution.
  if(actors.get(actor).some(x=>x.t>req.t&&x.t<after.t)||d.rows.some(x=>x.actorId===actor&&x.row.kind==='request'&&x.t>req.t&&x.t<after.t)){skip('intervening-own-action');continue;}
  const obj=start.view.objects.find(x=>x.id===action.targetId);
  if(!obj?.appearance){skip('target-not-sensed');continue;}
  const pre=start.view.inventory,post=after.view.inventory,minus=pre.filter(x=>!post.includes(x)),plus=post.filter(x=>!pre.includes(x));
  a.ok(new Set(pre).size===pre.length&&new Set(post).size===post.length);a.ok(end.row.eventId>0);checks+=2;
  observed.push({actor,session:token.session,epoch:token.epoch,scene:start.view.scene,target:action.targetId,cue:readinessCue(obj),motor,before:pre.length,after:post.length,minus,plus,t:req.t,completed:end.t,observed:after.t,event:end.row.eventId,paid,code:end.row.result.code,ok:end.row.result.ok});
 }
 const stats={};for(const x of observed){const k=x.actor+'/'+x.motor;const v=stats[k]??={n:0,decrease:0,increase:0,unchanged:0,targets:new Set()};v.n++;v.targets.add(x.target);v[x.after<x.before?'decrease':x.after>x.before?'increase':'unchanged']++;}
 for(const v of Object.values(stats))v.targets=v.targets.size;
 const gate=observed.filter(x=>x.actor==='aster'&&x.observed<10550&&x.after<x.before);
 results.push({seed:d.site.ecologySeed,stats,reasons,gate,observed});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,results},null,2)+'\n');
for(const r of results)console.log(r.seed,r.stats,r.reasons,'prior decreases',r.gate);
