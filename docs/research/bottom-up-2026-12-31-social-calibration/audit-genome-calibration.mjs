import {calibrateOwnMotion as frozen} from './own-motion-calibration.mjs';
import {calibrateOwnMotion} from './genome-calibration.mjs';
import a from 'node:assert/strict';import fs from 'node:fs';
import {observedChange} from './peer-cue.mjs';
import {carriedChange} from './carried-presentation.mjs';
import {extractSegments} from './motion-segments.mjs';
import {validateNativeEvidence} from './native-evidence.mjs';
import {ownMotionProof} from './own-motion-proof.mjs';
import {createMotionMemory} from './motion-memory.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),results=[];
const apple=process.argv[2]==='apple';
for(const i of apple?[0]:read('panel.json').keys()){
 const j=read(apple?'../native-appraisal-live/unified-unified-shadow-0.json':'../native-agency-fresh/shadow/unified-unified-shadow-'+i+'.json'),groups=Object.groupBy(j.frames,x=>x.actor);
 const counts={},own=[],peer=[],cues=[],uncertified=[],add=k=>counts[k]=(counts[k]??0)+1;
 const truths=j.contacts.map(c=>({c,p:validateNativeEvidence(c.actorId,c)})).filter(x=>x.p.ok);counts.paidChanges=truths.length;
 for(const g of Object.values(groups)){
  const once=new Set();
  for(const channel of ['ownMotor','peerMotor']){
   const ex=extractSegments(g,channel);
   for(const [k,v] of Object.entries(ex.rejected))counts[channel+':'+k]=(counts[channel+':'+k]??0)+v;
   for(const x of ex.segments){
    const cs=j.contacts.filter(c=>c.actorId===x.peer&&['pull','strike','grasp'].includes(c.request.type)&&c.t>=x.begin&&c.t<x.first&&c.endTick>x.last&&c.endTick<=x.end&&c.completion.result.durationSeconds>0&&c.liveEvent?.details?.result?.handling?.source==='experienced'&&c.liveEvent.details.result.handling.activeActionSeconds===c.completion.result.durationSeconds&&c.liveExperiment?.actionId===c.completion.eventId);
    if(cs.length!==1){add(channel+':uncertified-segment');uncertified.push({channel,segment:x,candidates:cs.length});continue;}const c=cs[0],key=channel+'|'+c.actorId+'|'+c.completion.eventId;a.ok(!once.has(key));once.add(key);
    if(channel==='ownMotor'){const p=ownMotionProof(x,c);a.ok(p);own.push({segment:x,proof:p});}
    else peer.push({segment:x,c});
    add(channel+':paid-paired');
   }
   const empty=extractSegments(g.map(f=>({...f,[channel]:{visibility:'still'}})),channel);a.equal(empty.segments.length,0);
  }
  for(let k=1;k<g.length;k++){
   const f=g[k-1],l=g[k],overlap=j.contacts.filter(c=>c.actorId===l.actor&&c.t<=l.t&&c.endTick>f.t).map(c=>c.request.targetId),q=observedChange(f,l,overlap);
   if(q.reason!=='visible-change-near-peer')continue;
   add('visibleCountDrop');
   const a0=truths.filter(({c})=>c.actorId===q.peer&&c.request.targetId===q.source&&c.endTick>f.t&&c.endTick<=l.t);
   const body=carriedChange(q,f,l);
   if(a0.length!==1){add('uncertifiedCountDrop');if(body.reason==='observed-source-and-new-carried-body')add('uncertifiedCarried');uncertified.push({q,body,candidates:a0.length,contactCandidates:j.contacts.filter(c=>c.actorId===q.peer&&c.request.targetId===q.source&&c.endTick>f.t&&c.endTick<=l.t).map(c=>({motor:c.request.type,code:c.completion.result.code,proof:validateNativeEvidence(c.actorId,c)}))});continue;}if(body.reason!=='observed-source-and-new-carried-body')continue;
   const {c,p}=a0[0];if(body.body.id!==p.successor){add('mismatchingCarried');uncertified.push({q,body,paidSuccessor:p.successor});continue;}add('visibleCarried');
   const already=j.accepted.some(r=>r.actor===q.observer&&r.at<q.at&&r.cue===q.appearance);
   if(!already)add('carriedBeforeOwnSuccess');
   cues.push({q,body,peerEvent:c.completion.eventId,already});
  }
 }
 const rows=[];
 for(const x of peer){
  const z=x.segment,mem=createMotionMemory(z.observer,z.epoch,z.scene);
  const history=own.filter(y=>y.segment.observer===z.observer&&y.segment.epoch===z.epoch&&y.segment.scene===z.scene&&y.segment.end<z.begin).sort((a,b)=>a.segment.end-b.segment.end);
  for(const y of history)a.ok(mem.remember(y.segment,y.proof).ok);
  const before=mem.inspect(),p=mem.recognize(z),withheld=createMotionMemory(z.observer,z.epoch,z.scene).recognize(z),masked=mem.recognize({...z,samples:[]});
  a.equal(withheld.label,null);a.equal(masked.label,null);a.deepEqual(mem.inspect(),before);
  const truth=x.c.request.type,known=before.some(y=>y.label===truth),status=p.label===null?'abstained':p.label===truth?'correct':'wrong';if(status==='correct')a.ok(known);
  const calibrated=calibrateOwnMotion(p,before,z.begin),calibratedStatus=calibrated.label===null?'abstained':calibrated.label===truth?'correct':'wrong';a.deepEqual(calibrated,frozen(p,before,z.begin));a(calibrated.label===null||calibrated.label===p.label);add('calibrated:'+calibratedStatus);add('calibration:'+calibrated.reason);
  add(status);add(known?'priorTrueClass':'noPriorTrueClass');
  rows.push({observer:z.observer,peer:z.peer,end:z.end,event:x.c.completion.eventId,truth,known,prediction:p,status,calibrated,calibratedStatus});
 }
 for(const h of cues){
  const q=rows.find(p=>p.observer===h.q.observer&&p.peer===h.q.peer&&p.event===h.peerEvent&&p.end<=h.q.t);
  if(q){add('carriedFullMotion');if(!h.already){add('fullBeforeOwnSuccess');add('preOwn:'+q.status);}}
 }
 results.push({i,counts,recognitions:rows,uncertified});console.log(i,counts);
}
const tot={};for(const x of results)for(const [k,v] of Object.entries(x.counts))tot[k]=(tot[k]??0)+v;
fs.writeFileSync(apple?'social-apple-results.json':'social-calibration-results.json',JSON.stringify({totals:tot,sites:results},null,2)+'\n');console.log('Fresh recognition and perception counts:',tot);