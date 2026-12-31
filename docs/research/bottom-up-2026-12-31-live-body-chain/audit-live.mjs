import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {projectBodyChains} from './native-body-chain-port.mjs';import {createBodyChainMemory} from './body-chain-memory.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const panel=read('panel.json'),runs=[],total={};let checks=0;
for(let i=0;i<panel.length;i++){
 const j=read('extended-shadow-'+i+'.json'),old=read('../native-selective-feature/mixed-shadow-'+i+'.json');a.deepEqual(j.site,panel[i]);a.deepEqual(j.site,old.site);a.equal(j.seconds,960);a.equal(j.proofDiagnostics.length,0);
 const cutoff=28800,fields=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','proposals','forecasts'];
 for(const k of fields)a.deepEqual(j[k].filter(x=>x.t<=cutoff),old[k],k);
 a.deepEqual(j.contacts.filter(c=>c.endTick<=cutoff),old.contacts);a.deepEqual(j.hypotheses.filter(x=>x.q.t<=cutoff),old.hypotheses);a.deepEqual(j.stateHypotheses.filter(x=>x.t<=cutoff),old.stateHypotheses);
 const stats={},receipts=j.chainReceipts,queries=[],scopeKeys=new Set(receipts.map(x=>JSON.stringify([x.record.actor,x.record.session,x.record.epoch]))),models=new Map(),rsByKey=new Map(),cursor=new Map();
 const key=r=>JSON.stringify([r.actor,r.session,r.epoch]);for(const k of scopeKeys){const rs=receipts.filter(x=>key(x.record)===k);rsByKey.set(k,rs);const r=rs[0].record,byEvent=new Map(rs.map(x=>[x.record.recognitionEvent,x.record]));models.set(k,createBodyChainMemory(r.actor,r.session,r.epoch,(_,id)=>byEvent.get(id)));cursor.set(k,0);}
 const allLive=new Map(receipts.map(x=>[JSON.stringify([key(x.record),x.record.recognitionEvent]),x.record]));a.equal(allLive.size,receipts.length);inc(stats,'liveFeedback',receipts.length);
 for(const x of receipts){a(x.record.recognizedAt<=x.t/60+1e-8);inc(stats,x.t<=cutoff?'firstHalfLiveFeedback':'secondHalfLiveFeedback');}
 for(const n of j.final){
  const p=projectBodyChains(n,j.contacts,j.rows);a(p.ok);const before=projectBodyChains(old.final.find(a=>a.id===n.id),old.contacts,old.rows);a(before.ok);
  for(const [where,port] of [['final',p],['oldPrefix',before]])for(const r of port.records){const live=allLive.get(JSON.stringify([key(r),r.recognitionEvent]));if(live){a.deepEqual(live,r);inc(stats,where+'SharedVerified');checks++;}else inc(stats,where+'NotLive');}
  const st=j.chainStats[n.id];a(st.stats.capturePeak<=1600&&st.stats.contactPeak<=128&&st.stats.memoryPeak<=64);a.equal(st.stats.recognitions,st.stats.accepted+st.stats.unqualified);
  inc(stats,'finalRetainedMemory',st.records.length);inc(stats,'recognized',st.stats.recognitions);inc(stats,'accepted',st.stats.accepted);inc(stats,'unqualified',st.stats.unqualified);inc(stats,'projectionFailures',st.stats.projectionFailures);
  const finalKeys=new Set(p.records.map(r=>JSON.stringify([key(r),r.recognitionEvent])));
  // Histories removed from final native canonical ledger but still in independent memory.
  for(const r of st.records)if(!finalKeys.has(JSON.stringify([key(r),r.recognitionEvent])))inc(stats,'memoryBeyondFinalLedger');
 }
 for(const x of j.chainQueries){
  inc(stats,'admittedQueries');
  const c=j.contacts.find(c=>same(c.completion.token,x.token));
  if(!c){inc(stats,'censoredQueryNoReplay');continue;}
  const source=c.start.objects.find(o=>o.id===x.source&&o.scene===x.scene),sourceCue=cue(source);a(sourceCue);
  const q={actor:x.actorId,session:x.token.session,epoch:x.token.epoch,scene:x.scene,sourceTarget:x.source,sourceCue,firstMotor:x.motor,at:x.at},k=key(q);
  if(!models.has(k)){models.set(k,createBodyChainMemory(q.actor,q.session,q.epoch,()=>null));cursor.set(k,0);rsByKey.set(k,[]);}
  const model=models.get(k),rs=rsByKey.get(k);
  while(cursor.get(k)<rs.length&&rs[cursor.get(k)].t<x.t){const r=rs[cursor.get(k)].record;a.deepEqual(model.receive(r.recognitionEvent),r);cursor.set(k,cursor.get(k)+1);checks++;}
  const z=model.expect(q);a.deepEqual(z,x.expectation);checks++;
  if(!x.supported){a(!z.paths.some(p=>Object.values(p.effects).some(e=>e.reason==='conditional-relief')));continue;}
  a.deepEqual(model.inspect(),x.prior);inc(stats,'supportedQueries');inc(stats,x.t<=cutoff?'firstHalfSupported':'secondHalfSupported');
  const proposals=z.paths.flatMap(p=>Object.entries(p.effects).filter(([,e])=>e.reason==='conditional-relief').map(([need,e])=>({need,outputCue:p.outputCue,secondMotor:p.secondMotor,...e})));
  const p=classifyTypedOutcome(x.actorId,c),output=p.ok&&(p.effect==='material-detached'?p.evidence.successor:p.effect==='custody-acquired'?p.evidence.sourceAfter:null);
  const actual=rs.filter(y=>y.record.firstEvent===c.completion.eventId&&y.t>x.t).map(y=>y.record);
  const outcomes=proposals.map(p0=>{
   a(p0.supports.length>=2&&new Set(p0.supports.map(s=>s.sourceTarget)).size===p0.supports.length);
   const matches=actual.filter(r=>r.outputCue===p0.outputCue&&r.secondMotor===p0.secondMotor),yes=matches.filter(r=>r[p0.need]==='easing'&&r.effect!=='discomfort'&&r.pain==='none');
   const status=yes.length?'recognized-conditional-relief':matches.some(r=>r.effect==='discomfort'||r.pain!=='none')?'recognized-adverse':matches.length?'recognized-other-feedback':!p.ok?'acquisition-unknown':p.effect==='observed-nondetachment'?'acquisition-nondetachment':!output||cue(output)!==p0.outputCue?'different-output':'no-matching-live-feedback';
   inc(stats,'path:'+status);return {...p0,status,evidence:yes.map(r=>({recognitionEvent:r.recognitionEvent,recognizedAt:r.recognizedAt,sourceTarget:r.sourceTarget}))};
  });
  if(outcomes.some(o=>o.status==='recognized-conditional-relief'))inc(stats,'queriesWithRelief');
  const material=c.completion.result.materialId;
  const follow=j.rows.filter(r=>r.actorId===q.actor&&r.row.kind==='completion'&&r.row.token.epoch===q.epoch&&r.row.token.session===q.session&&r.row.recordSequence>c.completion.recordSequence&&r.row.request.targetId===material).map(r=>({t:r.t,type:r.row.request.type,code:r.row.result.code}));
  const breakAt=follow.findIndex(r=>['release','grasp','strike','catch'].includes(r.type));
  const sample=follow.slice(0,breakAt<0?undefined:breakAt).find(r=>r.type==='sample'&&r.code==='SWALLOWED');
  const followThrough=sample?'swallowed-before-interruption':breakAt>=0?'interruption-before-sample':'no-sample-before-horizon';
  inc(stats,'follow:'+followThrough);
  queries.push({t:x.t,actor:x.actorId,q,body:x.body,firstEvent:c.completion.eventId,physical:p.ok?p.effect:p.reason,followThrough,sample:sample??null,outcomes});
 }
 for(const [k,v] of Object.entries(stats))inc(total,k,v);
 runs.push({i,prefixVerified:true,stats,chainStats:j.chainStats,queryCount:queries.length,queries,inputHash:hash({chainReceipts:j.chainReceipts,chainQueries:j.chainQueries})});
}
const compact={checks,total,sites:runs.map(({queries,chainStats,...r})=>({...r,scopedStats:Object.fromEntries(Object.entries(chainStats).map(([id,s])=>[id,s.stats])),firstSupported:queries[0]??null,firstRelief:queries.find(q=>q.outcomes.some(o=>o.status==='recognized-conditional-relief'))??null})),rawHash:hash(runs)};
fs.writeFileSync('live-results.json',JSON.stringify({compact,runs},null,2)+'\n');fs.writeFileSync('live-compact.json',JSON.stringify(compact,null,2)+'\n');console.log(JSON.stringify(compact,null,2));
