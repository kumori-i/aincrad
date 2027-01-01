import fs from 'node:fs';import a from 'node:assert/strict';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const [raw,cmp]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p)));const out=[];let checks=0;
for(const e of cmp.comparisons){
 const q=e.active.q,w=q.sample.observation;
 function origin(actor,target,before){
  const found=[];for(const c of raw.contacts.filter(x=>x.actorId===actor&&x.endTick<before)){
   const p=classifyTypedOutcome(actor,c);if(!p.ok||p.effect!=='material-detached'||p.evidence.successor?.id!==target)continue;
   a.ok(c.end.inventory.includes(target));a.equal(p.evidence.sourceBefore.id,c.request.targetId);checks+=2;found.push({actor,target,source:c.request.targetId,sourceAppearance:p.evidence.sourceBefore.appearance,sourceCue:cue(p.evidence.sourceBefore),outputCue:cue(p.evidence.successor),event:p.eventId,at:p.clock.endedAt,paid:p.clock.paidSeconds});
  }
  return found;
 }
 const self=origin(q.actor,q.sample.target,q.t),peer=origin(w.peer,w.sourceTarget,w.t);
 out.push({actor:q.actor,t:q.t,at:q.entry.at,self,peer,sharedSource:self.some(x=>peer.some(y=>x.source===y.source)),witness:w});
}
fs.writeFileSync(process.argv[4],JSON.stringify({checks,authority:false,out},null,2)+'\n');console.log(JSON.stringify({checks,out}));
