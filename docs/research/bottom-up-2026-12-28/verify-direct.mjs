import a from 'node:assert/strict';import fs from 'node:fs';import {validateNativeEvidence} from './native-evidence.mjs';
const i=Number(process.argv[2]||0),r=p=>JSON.parse(fs.readFileSync(p)),norm=x=>JSON.parse(JSON.stringify(x,(k,v)=>k==='worldId'?'<world>':v));
const s=r('shadow-'+i+'.json'),m=r('masked-'+i+'.json'),b=r('active-'+i+'.json'),old=r('route-'+i+'.json');
const core=j=>{const {hypotheses,gate,frames,menuBodies,...x}=j;return x};
a.deepEqual(norm(core(s)),norm(old));
const nomotion=j=>{const {hypotheses,gate,...x}=j;return {...x,frames:j.frames.map(({peerMotor,...f})=>f)}};
a.deepEqual(norm(nomotion(s)),norm(nomotion(m)));a.equal(m.gate,null);
a.ok(m.hypotheses.every(h=>h.prediction.label===null));a.deepEqual(m.hypotheses.map(h=>({q:h.q,body:h.body})),s.hypotheses.map(h=>({q:h.q,body:h.body})));
if(!s.gate){a.equal(b.gate,null);a.deepEqual(norm(b),norm(s));fs.writeFileSync('summary-'+i+'.json',JSON.stringify({i,gate:null,matched:true},null,2)+'\n');console.log('No eligible online gate; all native traces matched');process.exit(0);}
a.ok(b.gate);a.deepEqual(norm(s.gate.entry),norm(b.gate.entry));a.deepEqual(norm(s.gate.proposal),norm(b.gate.proposal));
const g=s.gate,t=g.entry.t,actor=g.entry.view.actor,id=g.proposal.choice.action.targetId;
a.equal(s.gate.selected,0);a.equal(b.gate.selected,g.proposal.index);a.deepEqual(s.gate.actual,g.proposal.base.action);a.deepEqual(b.gate.actual,g.proposal.choice.action);
a.equal(s.gate.need,'understanding');a.equal(b.gate.need,'understanding');a.ok(s.gate.actualMatch&&b.gate.actualMatch);
for(const k of ['contacts','rows','decisions','menus','moves','accepted','frames','menuBodies']){
 const time=x=>k==='contacts'||k==='moves'?x.endTick??Infinity:x.t??x.entry?.t;const before=j=>j[k].filter(x=>time(x)<t);
 a.deepEqual(norm(before(s)),norm(before(b)),k+' before gate');
}
a.deepEqual(norm(s.hypotheses.filter(x=>x.q.t<t)),norm(b.hypotheses.filter(x=>x.q.t<t)));
const sameSource=j=>j.contacts.filter(c=>c.actorId===actor&&c.request.targetId===id&&c.t>=t);
const compact=c=>({t:c.t,at:c.start.elapsed,end:c.end.elapsed,verb:c.request.type,code:c.completion.result.code,paid:c.completion.result.durationSeconds,event:c.completion.eventId,positive:validateNativeEvidence(actor,c).ok});
const rr=sameSource(s),aa=sameSource(b);a.ok(rr.length&&aa.length);a.equal(rr[0].t,t);a.equal(aa[0].t,t);
a.equal(rr[0].request.type,g.proposal.base.action.type);a.equal(aa[0].request.type,g.proposal.choice.action.type);a.ok(rr[0].completion.result.durationSeconds>0&&rr[0].liveEvent?.details?.result?.handling?.source==='experienced');
const cue=g.proposal.hypothesis.q,body=g.proposal.hypothesis.body,seg=g.proposal.hypothesis.segment;
const proof=s.contacts.map(c=>({c,p:validateNativeEvidence(c.actorId,c)})).find(({c,p})=>p.ok&&c.actorId===cue.peer&&c.request.targetId===cue.source&&p.successor===body.body.id&&c.endTick>cue.t-15&&c.endTick<=cue.t&&c.t>=seg.begin&&c.t<seg.first&&c.endTick>seg.last&&c.endTick<=seg.end);
a.ok(proof);a.equal(proof.c.request.type,g.proposal.hypothesis.prediction.label);
const earlier=s.contacts.filter(c=>c.actorId===actor&&c.request.targetId===id&&c.t<t);a.equal(earlier.length,0);
const hit=j=>j.findIndex(c=>validateNativeEvidence(actor,c).ok),p=hit(aa),q=hit(rr);
const out={i,matched:true,gate:{t,at:g.entry.at,actor,source:id,gap:g.proposal.gap,prediction:g.proposal.hypothesis.prediction,priorObservedAt:cue.at,peer:cue.peer,peerPaidEvent:proof.p.eventId,base:g.proposal.base.action,choice:g.proposal.choice.action},active:aa.map(compact),shadow:rr.map(compact),firstPositive:{active:p<0?null:compact(aa[p]),shadow:q<0?null:compact(rr[q]),timeSaved:p>=0&&q>=0?rr[q].end.elapsed-aa[p].end.elapsed:null,wrongAttemptsBeforeActive:p<0?null:aa.slice(0,p).length,wrongAttemptsBeforeShadow:q<0?null:rr.slice(0,q).length}};
fs.writeFileSync('summary-'+i+'.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
