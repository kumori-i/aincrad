// Passive comparison of actual optional native choices under exact recent
// individual body memory versus bounded association archive. No action rank.
import fs from 'node:fs';import a from 'node:assert/strict';import {createConsolidatingBodyChain} from './consolidating-body-chain.mjs';import {createGeneralSpecificPredictor} from './general-specific.mjs';import {outcomes,attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';import {bodyOpportunity} from './body-relevance-opportunity.mjs';
const key=JSON.stringify,out=[];let checks=0;
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),models=new Map(),cr=d.chainReceipts,contacts=[...d.contacts].sort((a,b)=>a.endTick-b.endTick||a.completion.eventId-b.completion.eventId),acq=[],counts={},gates=[],bmap=new Map(d.menuBodies.map(x=>[x.actor+'|'+x.t,x]));let i=0,j=0;
 const get=s=>{const k=key([s.actor,s.session,s.epoch]);if(!models.has(k))models.set(k,{body:createConsolidatingBodyChain(s.actor,s.session,s.epoch,(_,x)=>x),physical:createGeneralSpecificPredictor(s.actor,s.session,s.epoch,outcomes,attest)});return models.get(k);};
 const inc=k=>counts[k]=(counts[k]??0)+1;
 for(const m of d.menus){
  while(i<cr.length&&cr[i].t<m.t){const x=cr[i++].record;a.ok(get(x).body.receive(x));checks++;}
  while(j<contacts.length&&contacts[j].endTick<m.t){const c=contacts[j++],s=c.completion.token,get0=get(s);get0.physical.receive(c);const p=classifyTypedOutcome(c.actorId,c),o=p.ok&&(p.effect==='material-detached'?p.evidence.successor:p.effect==='custody-acquired'?p.evidence.sourceAfter:null);if(o&&cue(o)&&cue(p.evidence.sourceBefore)&&c.end.inventory.includes(o.id)){acq.push({actor:s.actor,session:s.session,epoch:s.epoch,scene:c.start.scene,sourceTarget:c.request.targetId,sourceCue:cue(p.evidence.sourceBefore),firstMotor:c.request.type,firstEvent:p.eventId,outputTarget:o.id,outputCue:cue(o),acquiredAt:p.clock.endedAt,completedTick:c.endTick});}}
  const t=d.rows.findLast(x=>x.actorId===m.view.actor&&x.t<m.t&&x.row.token.epoch===m.view.epoch)?.row.token;if(!t)continue;
  const s={actor:t.actor,session:t.session,epoch:t.epoch,scene:m.view.scene},model=get(s);if(!model.body.stats().archived)continue;inc('menus-after-archive');
  const b=bmap.get(m.view.actor+'|'+m.t);if(!b)continue;const entry={...m,body:b.body,lifecycle:b.lifecycle},history=d.decisions.filter(x=>x.actor===s.actor&&x.epoch===s.epoch&&x.t<m.t).slice(-512),own=model.physical.inspect();
  const recent={expect:q=>model.body.expect(q)?.baseline},archived={expect:q=>{const p=model.body.expect(q);return p?.consolidated.adverseEvidenceLost?{paths:[],guaranteed:false}:p?.consolidated;}};
  for(const kind of ['acquisition','continuation']){
   const a0=bodyOpportunity(entry,s,recent,own,history,acq,kind),z=bodyOpportunity(entry,s,archived,own,history,acq,kind);
   inc('recent:'+kind+':'+a0.reason);inc('archive:'+kind+':'+z.reason);
   if(a0.reason!==z.reason||a0.index!==z.index){
    inc('difference');const archivedEvents=new Set(model.body.inspectArchive().map(x=>x[6])),support=z.assessment?.support?.flatMap(x=>x.supports)??[],archivedSupport=support.filter(x=>archivedEvents.has(x.recognitionEvent));
    if(z.reason==='eligible'&&a0.reason!=='eligible'&&archivedSupport.length)inc('new-archive-supported-choice');
    gates.push({actor:s.actor,t:m.t,at:m.at,kind,base:m.actual,recent:a0,combined:z,archivedSupport});
   }
  }
 }
 out.push({seed:d.site.ecologySeed,seconds:d.seconds,counts,gates});console.log(JSON.stringify({seed:d.site.ecologySeed,counts,gates:gates.map(g=>({actor:g.actor,t:g.t,kind:g.kind,before:g.recent.reason,after:g.combined.reason,archived:g.archivedSupport.length}))}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
