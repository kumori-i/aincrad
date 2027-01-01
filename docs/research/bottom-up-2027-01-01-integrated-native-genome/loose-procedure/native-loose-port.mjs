// Research host adapter. Accept actual native paid contact and sample
// captures only. No future or private material type supplied to DNA.
import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const key=x=>JSON.stringify(x);
export function looseOrigin(c){
 const r=c?.completion?.result;if(r?.code!=='piece_displaced'||r.materialId!==undefined)return null;
 const p=classifyTypedOutcome(c.actorId,c);
 if(!p.ok||p.effect!=='material-detached'||p.successor!==r.resultObjectId||c.start.inventory.includes(p.successor)||c.end.inventory.includes(p.successor)||key(c.start.inventory)!==key(c.end.inventory)||!p.evidence.successor||!cue(p.evidence.successor))return null;
 return {actor:p.actor,session:p.token.session,epoch:p.token.epoch,scene:c.start.scene,source:p.request.targetId,sourceCue:cue(p.evidence.sourceBefore),output:p.successor,outputCue:cue(p.evidence.successor),motor:p.request.type,outputState:'loose',event:p.eventId,started:p.clock.startedAt,at:p.clock.endedAt,paid:p.clock.paidSeconds};
}
export function ownCustody(c){
 const p=classifyTypedOutcome(c.actorId,c);if(!p.ok||p.effect!=='custody-acquired')return null;
 return {actor:p.actor,session:p.token.session,epoch:p.token.epoch,scene:c.start.scene,target:p.heldTarget,cue:cue(p.evidence.sourceBefore),motor:p.request.type,outputState:'held',event:p.eventId,started:p.clock.startedAt,at:p.clock.endedAt,paid:p.clock.paidSeconds};
}
export function sampleReceipt(rows){
 const req=rows.filter(x=>x.row.kind==='request'),disp=rows.filter(x=>x.row.kind==='dispatch-return'),cs=rows.filter(x=>x.row.kind==='completion'&&x.row.request?.type==='sample');
 if(req.length!==1||disp.length!==1||cs.length!==1)return null;
 const b=req[0].row,d=disp[0].row,c=cs[0].row,t=c.token,r=c.result;
 if(!rows.every(x=>x.actorId===t.actor)||d.admitted!==true||d.threw!==false||c.link!=='exact-active-or-synchronous-request'||r?.ok!==true||r.code!=='SWALLOWED'||!r.ingestionId||!(r.durationSeconds>0&&r.durationSeconds<=c.end.at-b.start.at+1e-8)||!(b.recordSequence<d.recordSequence&&d.recordSequence<c.recordSequence)||key(d.normalizedRequest)!==key(c.request)||b.start.scene!==c.end.scene||b.start.epoch!==t.epoch||c.end.epoch!==t.epoch)return null;
 return {actor:t.actor,session:t.session,epoch:t.epoch,scene:c.end.scene,target:c.request.targetId,motor:c.request.type,event:c.eventId,started:b.start.at,at:c.end.at,paid:r.durationSeconds,ingestion:r.ingestionId};
}
const scope=(o,r)=>o&&r&&['actor','session','epoch','scene'].every(k=>o[k]===r[k]);
// Only earlier own visible endpoints and actual ingestion-linked receipt.
// Known intervening manipulations conservatively exclude this proof;
// no hidden negative/causal inference is given to the learner.
export function attestProcedure(body,origins,custodies,samples,history){
 const g=custodies.find(r=>scope(r,body)&&r.event===body.firstEvent&&r.target===body.outputTarget&&r.at===body.acquiredAt&&r.cue===body.outputCue);
 if(!g)return null;
 const o=origins.find(r=>scope(r,g)&&r.output===g.target&&r.outputCue===g.cue&&r.at<g.started);
 if(!o)return null;
 const p=samples.find(r=>scope(r,g)&&r.event===body.secondEvent&&r.target===g.target&&r.at===body.sampledAt&&r.ingestion===body.ingestionId);
 if(!p)return null;
 const known=history.some(x=>x.row.kind==='completion'&&x.row.result?.ok===true&&x.row.request?.targetId===o.output&&['grasp','release','pull','sample','catch'].includes(x.row.request.type)&&x.row.end.at>o.at&&x.row.end.at<g.started);
 if(known)return null;
 return {provenance:'own-visible-loose-origin-endpoints',uninterrupted:false,origin:o,custody:g,sample:p,feedback:body};
}
