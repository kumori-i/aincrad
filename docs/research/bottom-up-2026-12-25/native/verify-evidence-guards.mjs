import a from 'node:assert/strict';
import {readFileSync as r} from 'node:fs';
import {validateNativeEvidence,newNativeEvidenceLedger} from './native-evidence.mjs';
const aggregate=JSON.parse(r('native-0.json')).contacts.filter(c=>validateNativeEvidence(c.actorId,c).ok).map(c=>({c}));
let checks=0;
const {c}=aggregate[0];const test=(name,f)=>{f();checks++;console.log('PASS',name);};
test('actual native paid result attests visible change',()=>a.ok(validateNativeEvidence(c.actorId,c).ok));
for(const [name,change] of [
 ['foreign actor',q=>q.actorId='different'],
 ['wrong snapshot actor',q=>q.start.actor='different'],
 ['wrong receipt actor',q=>q.completion.token.actor='different'],
 ['mismatched shared token',q=>q.dispatch.token.sequence++],
 ['epoch change',q=>q.end.epoch++],
 ['no admission',q=>q.dispatch.admitted=false],
 ['unknown entry path',q=>q.completion.link='unresolved-entry-path'],
 ['different request',q=>q.completion.request.targetId='object:999'],
 ['missing start request time',q=>delete q.begin.start.at],
 ['forged observation elapsed',q=>q.start.elapsed+=.1],
 ['different scene',q=>q.end.scene='other'],
 ['different start position',q=>q.start.position.x++],
 ['mismatched action event',q=>q.liveEvent.id++],
 ['mismatched native experiment',q=>q.liveExperiment.actionId++],
 ['substituted event clock',q=>q.liveEvent.at+=.1],
 ['spoofed payment duration',q=>q.completion.result.durationSeconds+=.1],
 ['missing authoritative paid handling',q=>delete q.liveEvent.details.result.handling],
 ['mismatched authoritative paid duration',q=>q.liveEvent.details.result.handling.activeActionSeconds-=.1],
 ['missing successor observation',q=>q.end.objects=q.end.objects.filter(x=>x.id!==q.completion.result.materialId)],
 ['no actual count drop',q=>q.end.objects.find(x=>x.id===q.request.targetId).count++],
 ['successor already observed',q=>q.start.objects.push(q.end.objects.find(x=>x.id===q.completion.result.materialId))],
 ['nonpositive paid duration',q=>q.completion.result.durationSeconds=0],
])test(name,()=>{const copy=structuredClone(c);change(copy);a.equal(validateNativeEvidence(c.actorId,copy).ok,false)});
test('duplicate exact native receipt cannot become a second observation',()=>{const l=newNativeEvidenceLedger(c.actorId);a.ok(l.receive(c).ok);a.equal(l.receive(c).reason,'duplicate-or-stale')});
test('different capture scope requires explicitly separate learner',()=>{const l=newNativeEvidenceLedger(c.actorId);a.ok(l.receive(c).ok);const q=structuredClone(c);for(const row of [q.begin,q.dispatch,q.completion])row.token.session='capture-other';a.equal(l.receive(q).reason,'different-capture-scope')});
test('reject future work greater than witnessed duration while preserving clocks',()=>{const q=structuredClone(c);const d=q.completion.result.durationSeconds+1;q.completion.result.durationSeconds=d;q.liveExperiment.durationSeconds=d;q.liveEvent.details.result.durationSeconds=d;q.liveEvent.details.result.handling.activeActionSeconds=d;a.equal(validateNativeEvidence(c.actorId,q).reason,'impossible-clock-order')});
console.log('Passed native-evidence guards:',checks);
