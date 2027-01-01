import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnObservedWindowPredictor} from './own-observed-window-predictor.mjs';import {observedChange,distance,bodyAllows} from './peer-cue.mjs';import {observePeerNewHeldAppearance} from './peer-new-held-appearance.mjs';import {visibleCustodyTransition} from './visible-custody-transition.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},key=JSON.stringify,H=300,R=400,results=[];
const ctx=(frame,range)=>({coarse:frame.peerLocalContact?.visibility==='radius'||frame.peerMotor?.visibility==='pose'?'visible-contact-pose':frame.peerMotor?.visibility==='still'?'no-visible-contact-pose':'unknown-pose',fine:range/R<.5?'inner':range/R<.8?'middle':'edge'});
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path)),byActor=new Map(),scopes=new Map(),out=[];eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 for(const f of d.frames){if(!byActor.has(f.actor))byActor.set(f.actor,[]);byActor.get(f.actor).push(f);}
 for(const q of d.peerRouteQueries){const k=key(q.scope);if(!scopes.has(k))scopes.set(k,{s:q.scope,queries:[]});scopes.get(k).queries.push(q);}
 for(const {s,queries} of scopes.values()){
  const frames=byActor.get(s.actor),contacts=d.contacts.filter(c=>c.actorId===s.actor&&c.completion.token.epoch===s.epoch&&c.start.scene===s.scene),witnesses=[];
  ok(d.rows.some(x=>x.actorId===s.actor&&x.row.token.session===s.session&&x.row.token.epoch===s.epoch));
  const capture=new Map();for(const x of d.rows.filter(x=>x.actorId===s.actor&&x.row.token.epoch===s.epoch&&x.row.token.session===s.session)){const k=key(x.row.token);if(!capture.has(k))capture.set(k,[]);capture.get(k).push(x);}
  const running=[];for(const rr of capture.values()){const req=rr.find(r=>r.row.kind==='request'),dis=rr.find(r=>r.row.kind==='dispatch-return'),end=rr.find(r=>r.row.kind==='completion'||r.row.kind==='censored');if(req?.row.start.scene===s.scene&&dis?.row.admitted&&!dis.row.threw&&['strike','pull','grasp','inspect_object'].includes(dis.row.normalizedRequest?.type)&&dis.row.normalizedRequest.targetId)running.push({start:dis.t,end:end?.t??Infinity,target:dis.row.normalizedRequest.targetId});}
  for(let i=1;i<frames.length;i++){const a0=frames[i-1],b=frames[i];if(a0.epoch!==s.epoch||b.epoch!==s.epoch||a0.scene!==s.scene||b.scene!==s.scene||!a0.awake||!b.awake||!a0.peer?.id||a0.peer.id!==b.peer?.id||a0.ownLocalContact?.visibility==='radius'||b.ownLocalContact?.visibility==='radius')continue;
   const own=[...contacts.filter(c=>c.t<=b.t&&c.endTick>a0.t).map(c=>c.request.targetId),...running.filter(x=>x.start<=b.t&&x.end>b.t).map(x=>x.target)],types=[];
   const held=observePeerNewHeldAppearance(a0,b,own.length>0);if(held.reason==='new-visible-peer-held-item'){const live=d.peerAppearanceObserved.find(h=>h.observer===s.actor&&h.t===held.t&&h.target===held.target);ok(live);eq(live,{...held,session:s.session});types.push('new-held-appearance');}
   const custody=visibleCustodyTransition(a0,b,own);if(custody.reason==='visible-custody-transition')types.push('same-source-custody');
   const change=observedChange(a0,b,own);if(change.reason==='visible-change-near-peer')types.push('visible-source-change');
   if(types.length)witnesses.push({source:b.peer.id,begin:a0.t,end:b.t,types});
  }
  function label(t,source){const f=frames.filter(x=>x.t>t&&x.t<=t+H);if(f.length!==20||f[0].t-t>15||!f.every((x,i)=>x.awake&&x.epoch===s.epoch&&x.scene===s.scene&&(!i||x.t-f[i-1].t===15)))return null;return witnesses.some(x=>x.source===source&&x.begin>=t&&x.end<=t+H);}
  const c={observedChangeWindows:witnesses.length,trainingStarts:0,trainingCensored:0,trainingReceived:0,trainingChanges:0,queries:queries.length,censored:0,noPrior:0,evaluated:0,changes:0,safeNearRouteQueries:0,safeNearRouteChanges:0},timeline=[],training=[];let permit=null;
  const m=createOwnObservedWindowPredictor(s,H,(_,x)=>permit===x?x:null);
  for(const f of frames){if(f.epoch!==s.epoch||f.scene!==s.scene||!f.awake||!f.peer?.id||(f.t-15)%H!==0)continue;c.trainingStarts++;const observed=label(f.t,f.peer.id);if(observed===null){c.trainingCensored++;continue;}
   const x={...s,source:f.peer.id,startTick:f.t,recognizedTick:f.t+H,observedAtStart:true,complete:true,eventOccurred:observed,context:ctx(f,distance(f.position,f.peer.position)),authority:false,provenance:'own-observed-window'};training.push(x);timeline.push({t:x.recognizedTick,kind:'learn',x});
  }
  for(const q of queries)timeline.push({t:q.t,kind:'query',q});timeline.sort((a,b)=>a.t-b.t||(a.kind===b.kind?0:a.kind==='query'?-1:1));
  const errors={general:0,pose:0,poseRange:0,noChange:0,neutral:0},safeErrors={general:0,pose:0,poseRange:0,noChange:0,neutral:0},evaluated=[];
  for(const event of timeline){
   if(event.kind==='learn'){permit=event.x;const z=m.receive(event.x);permit=null;eq(z.reason,'retained-own-observed-window');eq(z.authority,false);c.trainingReceived++;if(event.x.eventOccurred)c.trainingChanges++;continue;}
   const q=event.q,f=frames.find(x=>x.t===q.prior.t&&x.epoch===s.epoch&&x.scene===s.scene);ok(f);eq(f.peer,q.prior.peer);eq(f.position,q.position);ok(q.t>f.t&&q.t-f.t<=15);eq(q.distance,distance(q.position,q.peer.position));
   const context=ctx(f,q.distance),p=m.predict({...s,source:q.peer.id,t:q.t,observed:true,context});eq(p.authority,false);const actual=label(q.t,q.peer.id);
   if(actual===null){c.censored++;continue;}if(p.reason!=='own-observed-window-estimate'){c.noPrior++;continue;}
   c.evaluated++;if(actual)c.changes++;const y=actual?1:0,scores={general:p.general.p,pose:p.coarse.p,poseRange:p.specific.p,noChange:0,neutral:.5};for(const k of Object.keys(errors))errors[k]+=(scores[k]-y)**2;
   const safe=!q.protected&&bodyAllows(q.body,q.lifecycle)&&q.route&&distance(q.route.target,q.peer.position)<=80;if(safe){c.safeNearRouteQueries++;if(actual)c.safeNearRouteChanges++;for(const k of Object.keys(safeErrors))safeErrors[k]+=(scores[k]-y)**2;}
   evaluated.push({t:q.t,at:q.at,context,priorCounts:{general:p.general.count,pose:p.coarse.count,poseRange:p.specific.count},scores,actualWitness:actual,safeNearRoute:!!safe,priorAppearance:q.priorAppearance});
  }
  const avg=(x,n)=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,n?v/n:null]));
  out.push({actor:s.actor,scope:s,counts:c,errors,brier:avg(errors,c.evaluated),safeErrors,safeBrier:avg(safeErrors,c.safeNearRouteQueries),trainingHash:createHash('sha256').update(key(training)).digest('hex'),finalMemory:m.inspect(),evaluated});
 }
 results.push({seed:d.site.ecologySeed,arm:d.peerInquiryArm??'read-only-baseline',actors:out});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,results},null,2)+'\n');console.log(JSON.stringify({checks,results:results.map(r=>({seed:r.seed,actors:r.actors.map(({actor,counts,brier,safeBrier})=>({actor,counts,brier,safeBrier}))}))}));
