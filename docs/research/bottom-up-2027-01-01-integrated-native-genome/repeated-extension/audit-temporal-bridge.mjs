import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {classifyTypedOutcome} from './fresh/typed-outcome.mjs';import {cue} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),s=read('../native-repeated-source/fresh/repeated-admission-withheld-0.json'),j=read('fresh/repeated-extension-0.json'),prefix=read('extension-prefix-results.json');
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=x=>JSON.stringify(x);
let checks=0;a.equal(prefix.prefixFields,26);a.deepEqual(s.site,j.site);a.deepEqual(j.chainReceipts.filter(x=>x.t<=960*60),s.chainReceipts);checks+=3;
function link(trace,r){
 const c=trace.contacts.filter(c=>c.actorId===r.actor&&c.completion.token.session===r.session&&c.completion.token.epoch===r.epoch&&c.completion.eventId===r.firstEvent);
 if(c.length!==1)return false;
 const p=classifyTypedOutcome(r.actor,c[0]),out=p.effect==='material-detached'?p.evidence.successor:p.effect==='custody-acquired'?p.evidence.sourceAfter:null;
 if(!p.ok||!out||p.request.targetId!==r.sourceTarget||p.request.type!==r.firstMotor||p.clock.endedAt!==r.acquiredAt||cue(p.evidence.sourceBefore)!==r.sourceCue||out.id!==r.outputTarget||cue(out)!==r.outputCue||!c[0].end.inventory.includes(out.id))return false;
 const ss=trace.rows.filter(x=>x.actorId===r.actor&&x.row.kind==='completion'&&x.row.token.session===r.session&&x.row.token.epoch===r.epoch&&x.row.eventId===r.secondEvent);
 if(ss.length!==1)return false;
 const row=ss[0].row,rs=trace.rows.filter(x=>key(x.row.token)===key(row.token)),b=rs.filter(x=>x.row.kind==='request'),d=rs.filter(x=>x.row.kind==='dispatch-return');
 if(b.length!==1||d.length!==1||row.link!=='exact-active-or-synchronous-request'||row.result.ok!==true||row.result.code!=='SWALLOWED'||row.request.type!==r.secondMotor||row.request.targetId!==r.outputTarget||row.result.ingestionId!==r.ingestionId||row.end.at!==r.sampledAt||!(row.result.durationSeconds>0&&row.result.durationSeconds<=row.end.at-b[0].row.start.at+1e-8)||d[0].row.admitted!==true||d[0].row.threw!==false||key(d[0].row.normalizedRequest)!==key(row.request)||!(b[0].row.recordSequence<d[0].row.recordSequence&&d[0].row.recordSequence<row.recordSequence)||!(r.acquiredAt<=b[0].row.start.at&&r.recognizedAt>r.sampledAt))return false;
 const f=trace.final.find(n=>n.id===r.actor&&n.epoch===r.epoch)?.physiology.feedback.filter(z=>z.id===r.feedbackId&&z.provenance==='sampled'&&z.ingestionId===r.ingestionId&&z.actionId===r.secondEvent&&z.objectId===r.outputTarget&&z.at===r.recognizedAt&&['effect','hunger','thirst','energy','pain'].every(k=>z[k]===r[k]));
 if(f?.length!==1)return false;
 checks+=4;return true;
}
const current=prefix.pending.map(x=>x.record),first=current.find(r=>r.effect==='sustained');a(first&&first.recognizedAt>960&&first.sampledAt<960);checks++;
const prior=s.chainReceipts.map(x=>x.record).filter(r=>r.actor===first.actor&&r.session===first.session&&r.epoch===first.epoch&&r.scene===first.scene&&r.sourceCue===first.sourceCue&&r.firstMotor===first.firstMotor&&r.sourceTarget!==first.sourceTarget&&r.recognizedAt<first.acquiredAt&&r.effect==='sustained'&&r.hunger==='easing'&&r.energy==='easing');
const linkedPrior=prior.filter(r=>link(s,r));a(linkedPrior.length>0);checks++;
for(const r of current){a(j.chainReceipts.some(x=>key(x.record)===key(r)));a(link(j,r));checks+=2;}
a(current.filter(r=>r.effect==='sustained'&&r.hunger==='easing'&&r.energy==='easing').length>=1);checks++;
const out={checks,prefixHash:prefix.prefixHash,priorCandidates:prior.length,priorLinked:linkedPrior.length,priorMissing:prior.length-linkedPrior.length,earlier:linkedPrior,current,earlierHash:hash(linkedPrior),currentHash:hash(current),firstSustained:first.recognizedAt,scope:'same verified 960-second prefix; old retained evidence at prefix and new retained evidence at 1440s'};
fs.writeFileSync('temporal-bridge-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,earlier:linkedPrior.map(r=>({source:r.sourceTarget,time:r.recognizedAt,ingestion:r.ingestionId})),current:current.map(r=>({source:r.sourceTarget,sampled:r.sampledAt,recognized:r.recognizedAt,effect:r.effect}))},null,2));
