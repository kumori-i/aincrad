import a from 'node:assert/strict';import fs from 'node:fs';
import {validateNativeEvidence} from './native-evidence.mjs';
const r=f=>JSON.parse(fs.readFileSync(f)),b=r('active-4.json'),s=r('shadow-4.json'),g=b.stallGate,actor=g.entry.view.actor,at=g.entry.at;
const first=b.rows.find(x=>x.actorId===actor&&x.row.kind==='completion'&&x.row.request.type==='swim'&&x.row.end.at>=at);
const ev=b.final.find(n=>n.id===actor).experience.find(e=>e.id===first.row.eventId);
a.ok(ev&&ev.details.result.movement.traversal==='swimming'&&ev.details.result.ok&&ev.at===first.row.end.at);
a.equal(ev.details.result.durationSeconds,first.row.result.durationSeconds);
a.ok(b.gate.entry.at<at&&s.gate.entry.at<at); // earlier route test consumed, no later experimental movement or contact choice
const later=b.rows.filter(x=>x.actorId===actor&&x.row.kind==='completion'&&x.row.request.type==='swim'&&x.row.end.at>first.row.end.at);
for(const x of later){const e=b.final.find(n=>n.id===actor).experience.find(e=>e.id===x.row.eventId);a.ok(e&&e.details.result.movement.traversal==='swimming'&&x.row.result.ok&&x.row.result.durationSeconds>0);}
const ac=b.contacts.filter(c=>c.actorId===actor&&c.start.elapsed>=at),sc=s.contacts.filter(c=>c.actorId===actor&&c.start.elapsed>=at);
const positives=ac.map(c=>validateNativeEvidence(actor,c)).filter(c=>c.ok);
a.ok(positives.length>0);const comparison={actor,firstSwim:ev.details.result.movement,laterSwims:later.map(x=>({end:x.row.end.at,action:x.row.request,result:x.row.result})),activeContacts:ac.length,shadowContacts:sc.length,positive:positives.map(p=>({target:p.request.targetId,verb:p.request.type,event:p.eventId,at:p.clock.endedAt,successor:p.successor,controlReached:sc.some(c=>c.request.targetId===p.request.targetId),controlPositive:sc.some(c=>c.request.targetId===p.request.targetId&&validateNativeEvidence(actor,c).ok)}))};
fs.writeFileSync('continuation.json',JSON.stringify(comparison,null,2)+'\n');console.log(JSON.stringify(comparison,null,2));
