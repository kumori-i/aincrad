import a from 'node:assert/strict';
import fs from 'node:fs';
import {createTentativeMemory,screenRetained} from './retained-social.mjs';
import {classifyNativeOutcome} from './native-counterevidence.mjs';
const data=JSON.parse(fs.readFileSync('shadow-0.json'));
const orig=data.hypotheses.find(h=>h.prediction?.label&&h.q.observer==='mira'),h=structuredClone(orig),q=h.q,scope={actor:q.observer,epoch:q.epoch,scene:q.scene};
const m=()=>{const l=createTentativeMemory(q.observer);l.advance(scope,q.t);return l};
let passed=0;function check(name,fn){fn();passed++;console.log('PASS',name)}
check('valid tentative, distinct from firsthand',()=>{const l=m(),r=l.observe(h);a.ok(r.ok);a.equal(r.record.confidence,'unverified');a.equal(r.record.provenance,'tentative-observation');a.equal(l.available(scope,q.t).length,0);a.equal(l.available(scope,q.t+1).length,1)});
for(const [name,mutate] of [
 ['unrecognized',x=>x.prediction.label=null],['foreign observer',x=>x.q.observer='aster'],['foreign body',x=>x.body.observer='aster'],
 ['own peer',x=>x.q.peer=q.observer],['body source mismatch',x=>x.body.source='object:999999'],['body not distinct',x=>x.body.body.id=x.q.source],['late exemplar',x=>x.prediction.ownEnd=x.segment.begin],['ambiguity',x=>x.prediction.margin=.01],['wrong scene',x=>x.q.scene='other'],['wrong epoch',x=>x.q.epoch++],['late segment',x=>x.segment.end++]
])check(name,()=>{const l=m(),x=structuredClone(h);mutate(x);a.equal(l.observe(x).ok,false)});
check('duplicate denied',()=>{const l=m();a.ok(l.observe(h).ok);a.equal(l.observe(h).ok,false)});
check('expires after 60 seconds',()=>{const l=m();l.observe(h);a.equal(l.available(scope,q.t+3600).length,1);a.equal(l.available(scope,q.t+3601).length,0)});
check('scope reset and no scene transport',()=>{const l=m();l.observe(h);a.equal(l.available({...scope,scene:'other'},q.t+1).length,0);a.equal(l.available(scope,q.t+2).length,0)});
check('time reversal rejected',()=>{const l=m();a.throws(()=>l.advance(scope,q.t-1))});
check('actor-owned scope',()=>{const l=m();a.throws(()=>l.available({...scope,actor:'aster'},q.t+1))});
check('bounded 16 tentative experiences',()=>{const l=m();for(let i=0;i<19;i++){const x=structuredClone(h);x.q.t+=i;x.q.at+=i/60;x.body.t+=i;x.segment.end+=i;l.advance(scope,x.q.t);a.ok(l.observe(x).ok)}a.equal(l.available(scope,q.t+20).length,16);a.equal(l.log().filter(x=>x.reason==='evicted').length,3)});
const receipt=data.contacts.find(c=>c.actorId===q.observer&&c.endTick>q.t&&classifyNativeOutcome(c.actorId,c).kind==='change'&&JSON.stringify(['shape','color','texture'].map(k=>c.start.objects.find(o=>o.id===c.request.targetId).appearance[k]))===q.appearance);
a.ok(receipt);
check('verified own success supersedes observation',()=>{const l=m();l.observe(h);l.advance(receipt.end,receipt.endTick);a.ok(l.receipt(receipt).ok);a.equal(l.available(scope,receipt.endTick+1).length,0);a.ok(l.log().some(x=>x.reason==='superseded-by-own-success'))});
check('foreign receipt cannot supersede',()=>{const l=m();l.observe(h);const x=structuredClone(receipt);x.actorId='aster';l.advance(scope,x.endTick);a.equal(l.receipt(x).ok,false);a.equal(l.available(scope,x.endTick+1).length,1)});
check('censored receipt cannot supersede',()=>{const l=m();l.observe(h);const x=structuredClone(receipt);x.completion.kind='censored';l.advance(scope,x.endTick);a.equal(l.receipt(x).ok,false);a.equal(l.available(scope,x.endTick+1).length,1)});
const unchanged=data.contacts.find(c=>c.actorId===q.observer&&c.endTick>q.t&&c.request.type==='strike'&&classifyNativeOutcome(c.actorId,c).kind==='unchanged'&&JSON.stringify(['shape','color','texture'].map(k=>c.start.objects.find(o=>o.id===c.request.targetId).appearance[k]))===q.appearance);
a.ok(unchanged);
check('exact contrary outcome retires matching tentative action',()=>{const l=m(),x=structuredClone(h);x.prediction.label='strike';a.ok(l.observe(x).ok);l.advance(unchanged.end,unchanged.endTick);a.ok(l.receipt(unchanged).ok);a.equal(l.available(scope,unchanged.endTick+1).length,0);a.ok(l.log().some(x=>x.reason==='retired-by-own-contradiction'))});
check('unrelated contrary outcome leaves tentative action',()=>{const l=m();a.ok(l.observe(h).ok);l.advance(unchanged.end,unchanged.endTick);a.ok(l.receipt(unchanged).ok);a.equal(l.available(scope,unchanged.endTick+1).length,1)});
const known=data.menus.find(x=>x.view.actor===q.observer&&x.t>q.t&&x.t<q.t+720&&x.trace.choices.find(c=>c.action.type==='pull'&&c.action.targetId===q.source));
a.ok(known);
const b=data.menuBodies[data.menus.indexOf(known)];
const e={...structuredClone(known),...b};e.trace.sequence=null;e.trace.freeHand=null;e.trace.selected=0;e.records=[];e.tried=[];
const o=e.view.objects.find(x=>x.id===q.source);
const newId='object:999998';o.id=newId;e.view.objects=[o];
e.trace.choices=[{action:{type:'inspect_object',targetId:newId},score:10},{action:{type:'pull',targetId:newId},score:9}];
const l=m();l.observe(h);const hs=l.available(scope,e.t),screen=x=>screenRetained(x,hs);
check('new target eligible with native near tie',()=>{a.equal(screen(e).filter(x=>x.reason==='qualifying').length,1)});
check('original witnessed target never qualifies',()=>{const x=structuredClone(e);x.view.objects.find(o=>o.id===newId).id=q.source;a.equal(screen(x).length,0)});
check('prior target trial excludes it',()=>{const x=structuredClone(e);x.tried.push(newId);a.equal(screen(x).length,0)});
check('firsthand knowledge excludes social use',()=>{const x=structuredClone(e);x.records.push({cue:q.appearance,at:e.at-1});a.equal(screen(x).length,0)});
check('scope mismatch excludes social use',()=>{const x=structuredClone(e);x.view.epoch++;a.equal(screen(x).length,0)});
check('unstocked source excluded',()=>{const x=structuredClone(e);x.view.objects.find(o=>o.id===newId).count=0;a.equal(screen(x).length,0)});
check('protected base excluded',()=>{const x=structuredClone(e);x.trace.sequence=0;a.equal(screen(x).filter(y=>y.reason==='qualifying').length,0)});
check('strong native preference excluded',()=>{const x=structuredClone(e);x.trace.choices[1].score=8.5;a.equal(screen(x).filter(y=>y.reason==='qualifying').length,0)});
check('urgent body excludes',()=>{const x=structuredClone(e);x.body.overall='urgent';a.equal(screen(x).filter(y=>y.reason==='qualifying').length,0)});
check('no choice invention',()=>{const x=structuredClone(e);x.trace.choices.pop();a.equal(screen(x).filter(y=>y.reason==='qualifying').length,0)});
check('conflicting social motor abstains',()=>{a.equal(screenRetained(e,[...hs,{...hs[0],verb:'strike'}]).length,0)});
check('closing native approach only',()=>{const x=structuredClone(e),o=x.view.objects[0];o.position={x:x.view.position.x+200,y:x.view.position.y};x.trace.choices[1]={action:{type:'move',target:{x:o.position.x-10,y:o.position.y}},score:9,origin:{objectId:o.id,scene:x.view.scene,position:o.position,observedAt:x.at}};a.equal(screen(x).filter(y=>y.kind==='approach'&&y.reason==='qualifying').length,1);x.trace.choices[1].action.target={x:x.view.position.x-100,y:x.view.position.y};a.equal(screen(x).filter(y=>y.reason==='qualifying').length,0)});
console.log(passed,'retained-social guards passed');
