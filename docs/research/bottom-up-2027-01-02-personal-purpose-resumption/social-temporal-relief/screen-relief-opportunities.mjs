// Before ground truth, a conservative peer-source hypothesis may invite a
// later native information action. This diagnostic does not dispatch,
// assume a material is edible, or import the peer's private outcome.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
const [out,resultFile,host,...files]=process.argv.slice(2),{bodyAllows}=await import('file://'+host+'/peer-cue.mjs'),rr=JSON.parse(fs.readFileSync(resultFile)),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),cue=o=>o?.appearance?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null,dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),reports=[];
for(const file of files){
 const d=read(file),r=rr.find(x=>x.rawSha256===d.rawSha256);a.ok(r);const findings=[];
 // Deliberately use only strict local hypotheses with independently
 // observed complete sampled visibility; actual causal label not input.
 for(const x of r.records.filter(z=>z.strict.proposed&&z.strict.coverage.complete)){
  const h=x.read.candidate,w=h.witnesses[0],c=w.cue,queries=[],v=d.frames.find(f=>f.actor===x.actor&&f.t===x.t);a.ok(v);
  let exactVisible=0,sameCueVisible=0,exactReach=0,sameCueReach=0,routeMenus=0;
  for(const m of d.menus.filter(m=>m.view.actor===x.actor&&m.view.epoch===v.epoch&&m.view.scene===v.scene&&m.t>x.t&&m.at-x.at<=180)){
   const body=d.menuBodies.find(b=>b.actor===x.actor&&b.t===m.t),objs=m.view.objects.filter(o=>o.scene===v.scene&&cue(o)===c&&o.count>0&&o.motion==='still'&&!m.view.inventory.includes(o.id));
   const exact=objs.filter(o=>o.id===h.target),other=objs.filter(o=>o.id!==h.target),near=objs.filter(o=>dist(o.position,m.view.position)<=80);
   if(exact.length)exactVisible++;if(other.length)sameCueVisible++;
   if(near.some(o=>o.id===h.target))exactReach++;if(near.some(o=>o.id!==h.target))sameCueReach++;
   if(!objs.length||!m.actualMatch||m.need!=='understanding'||m.trace.selected!==0||m.trace.selected===m.trace.freeHand||m.trace.selected===m.trace.sequence||!body||!bodyAllows(body.body,body.lifecycle))continue;
   const base=m.trace.choices[0],offers=m.trace.choices.flatMap((a,i)=>{
    const source=near.find(o=>o.id===a.action.targetId),prior=source&&d.decisions.some(y=>y.actor===x.actor&&y.epoch===v.epoch&&y.t<m.t&&y.action?.targetId===source.id);
    if(!source||prior||a.action.type!=='inspect_object'||i===0||i===m.trace.sequence||i===m.trace.freeHand||base.score-a.score<0||base.score-a.score>1.5)return [];
    return [{index:i,choice:a,exact:source.id===h.target}];
   });
   const routes=base.action.type==='move'&&base.origin?m.trace.choices.flatMap((a,i)=>{
    const source=objs.find(o=>o.id===a.origin?.objectId&&dist(o.position,m.view.position)>80);
    if(!source||a.action.type!=='move'||i===0||i===m.trace.sequence||i===m.trace.freeHand||base.score-a.score<0||base.score-a.score>1.5||d.decisions.some(y=>y.actor===x.actor&&y.epoch===v.epoch&&y.t<m.t&&y.action?.targetId===source.id)||d.moves.some(y=>y.entry.view.actor===x.actor&&y.entry.view.epoch===v.epoch&&y.entry.t<m.t&&y.choice.origin?.objectId===source.id))return [];
    return [{index:i,choice:a,exact:source.id===h.target}];
   }):[];
   if(base.action.type==='move'&&base.origin)routeMenus++;
   if(offers.length||routes.length)queries.push({t:m.t,at:m.at,base,offers,routes});
  }
  findings.push({actor:x.actor,peer:x.peer,at:x.at,target:h.target,cue:c,exactVisible,sameCueVisible,exactReach,sameCueReach,routeMenus,queries});
 }
 reports.push({seed:d.site.ecologySeed,rawSha256:d.rawSha256,qualifiedHypotheses:findings.length,findings,eligibleMenus:findings.reduce((s,x)=>s+x.queries.length,0)});
}
fs.writeFileSync(out,JSON.stringify(reports,null,2)+'\n');console.log(JSON.stringify(reports,null,2));
