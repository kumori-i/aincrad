// Diagnostic only: after a continuity-qualified visible source hypothesis,
// measure natural later encounters and independently learned bodily effects
// on similar but distinct material. No future evidence enters qualification;
// no claim that the hypothesis caused the native choice.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
const [out,resultFile,...files]=process.argv.slice(2),rr=JSON.parse(fs.readFileSync(resultFile)),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),cue=o=>o?.appearance?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null,dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),reports=[];
for(const file of files){
 const d=read(file),r=rr.find(x=>x.rawSha256===d.rawSha256);a.ok(r);const findings=[];
 for(const x of r.records.filter(z=>z.strict.proposed&&z.strict.coverage.complete)){
  const candidate=x.read.candidate,w=candidate.witnesses[0],c=w.cue,scope={actor:w.actor,session:w.session,epoch:w.epoch,scene:w.scene},menus=[],body=[];
  for(const m of d.menus.filter(m=>m.view.actor===scope.actor&&m.view.epoch===scope.epoch&&m.view.scene===scope.scene&&m.t>x.t)){
   const targets=m.view.objects.filter(o=>o.scene===scope.scene&&cue(o)===c&&o.motion==='still'&&o.count>0&&o.id!==candidate.target&&!m.view.inventory.includes(o.id));
   if(targets.length)menus.push({t:m.t,at:m.at,elapsed:m.at-x.at,visible:targets.map(o=>o.id),withinReach:targets.filter(o=>dist(o.position,m.view.position)<=80).map(o=>o.id),actual:m.actual});
  }
  for(const y of d.chainReceipts.filter(y=>y.t>x.t&&['actor','session','epoch','scene'].every(k=>y.record[k]===scope[k])&&y.record.outputCue===c&&y.record.outputTarget!==candidate.target&&y.record.sampledAt>x.at)){
   const r=y.record;
   body.push({target:r.outputTarget,source:r.sourceTarget,at:r.sampledAt,elapsed:r.sampledAt-x.at,recognizedAt:r.recognizedAt,effect:r.effect,hunger:r.hunger,thirst:r.thirst,energy:r.energy,pain:r.pain});
  }
  const laterOwnDistinctNew=body.filter(y=>!d.chainReceipts.some(z=>z.record.actor===scope.actor&&z.record.epoch===scope.epoch&&z.record.outputTarget===y.target&&z.record.sampledAt<x.at));
  findings.push({actor:scope.actor,peer:x.peer,target:candidate.target,cue:c,at:x.at,firstVisible:menus[0]??null,firstReach:menus.find(y=>y.withinReach.length)??null,menus:menus.length,after180Menus:menus.filter(y=>y.elapsed>180).length,after180ReachMenus:menus.filter(y=>y.elapsed>180&&y.withinReach.length).length,laterOwnDistinctNew,laterAllBody:body.length});
 }
 reports.push({seed:d.site.ecologySeed,rawSha256:d.rawSha256,findings});
}
fs.writeFileSync(out,JSON.stringify(reports,null,2)+'\n');console.log(JSON.stringify(reports.map(r=>({...r,findings:r.findings.map(x=>({...x,laterOwnDistinctNew:x.laterOwnDistinctNew.slice(0,5),newCount:x.laterOwnDistinctNew.length}))})),null,2));
