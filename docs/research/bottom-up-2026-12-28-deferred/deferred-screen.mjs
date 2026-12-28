import fs from 'node:fs';import a from 'node:assert/strict';import {screenRetained} from './retained-social.mjs';import {cue} from './peer-cue.mjs';import {classifyNativeOutcome} from './native-counterevidence.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),data=read('deferred-summary.json'),out=[];
for(const s of data.sites){
 const j=read('shadow-'+s.i+'.json');
 for(const r of s.rows.filter(x=>x.found&&x.found.priorContrary===0)){
  const h=j.hypotheses.find(h=>h.q.t===r.observedTick&&h.q.observer===r.actor),q=h.q,f=r.found;
  const subsequentContrary=j.contacts.filter(c=>c.actorId===r.actor&&c.endTick>=f.formedAt&&c.end.epoch===q.epoch&&c.end.scene===q.scene).map(c=>({c,p:classifyNativeOutcome(c.actorId,c)})).filter(({p})=>p.ok&&p.kind==='unchanged'&&cue(p.evidence.sourceBefore)===q.appearance&&p.request.type===f.label).map(({c})=>c.endTick);
  const until=Math.min(q.t+3600,r.firstPositiveTick??Infinity,...subsequentContrary);
  const earlierExit=j.frames.find(z=>z.actor===r.actor&&z.t>q.t&&(z.scene!==q.scene||z.epoch!==q.epoch));
  const memory={actor:q.observer,epoch:q.epoch,scene:q.scene,t:q.t,formedAt:f.formedAt,at:q.at,peer:q.peer,source:q.source,cue:q.appearance,anchor:q.anchor,verb:f.label,bodyCue:cue(h.body.body),motionExemplar:f.ownEvent,provenance:'tentative-observation',confidence:'unverified'};
  const rows=[];
  for(const [k,m] of j.menus.entries()){
   if(m.view.actor!==q.observer||m.view.epoch!==q.epoch||m.view.scene!==q.scene||m.t<=f.formedAt||m.t>=until||m.t>=(earlierExit?.t??Infinity)||!m.actualMatch||m.need!=='understanding')continue;
   rows.push(...screenRetained({...m,...j.menuBodies[k]},[memory]).map(x=>({t:m.t,at:m.at,...x})));
  }
  for(const x of rows)a.ok(x.t>f.formedAt&&x.t<until);
  out.push({site:s.i,actor:r.actor,source:r.source,formedAt:f.formedAt,until,rows});
 }
}
const summary={out,rows:out.flatMap(x=>x.rows).length,qualifying:out.flatMap(x=>x.rows).filter(x=>x.reason==='qualifying').length};
fs.writeFileSync('deferred-screen-summary.json',JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify({rows:summary.rows,qualifying:summary.qualifying,reasons:Object.groupBy(out.flatMap(x=>x.rows),r=>r.reason)},null,2).slice(0,3000));
