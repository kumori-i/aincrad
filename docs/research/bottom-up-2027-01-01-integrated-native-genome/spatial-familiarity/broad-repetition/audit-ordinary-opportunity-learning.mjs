// Post hoc diagnosis, not a policy or causal comparison. Where an optional
// location did not outrank the ordinary action, inspect actual owned
// consequences of that ordinary contact, not future target knowledge.
import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {assessSpatialNovelty} from './spatial-novelty-arbitration.mjs';
const key=JSON.stringify,same=(x,y)=>key(x)===key(y);let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},inc=(o,k)=>o[k]=(o[k]??0)+1;
const out=[];for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const contacts=d.contacts.filter(c=>c.completion.result.durationSeconds>0).map(c=>({c,own:attest(c.actorId,c),typed:classifyTypedOutcome(c.actorId,c)})).sort((x,y)=>x.c.endTick-y.c.endTick);
 const menus=new Map(d.menus.map(x=>[key([x.view.actor,x.t]),x])),receipts=new Map(),requests=new Map();
 for(const x of d.rows){const k=key([x.actorId,x.row.token]);if(!receipts.has(k))receipts.set(k,[]);receipts.get(k).push(x);if(x.row.kind==='request')requests.set(key([x.actorId,x.t]),x);}
 const counts={},byAction={},details=[];let considered=0;
 for(const q of d.noveltyQueries){
  const v=q.v,z=assessSpatialNovelty(q.scope,v,(_,r)=>v.routes.find(o=>same(o,r))??null);eq(z,q.z);
  if(z.reason!=='no-new-route-outranks-ordinary-option')continue;
  considered++;const menu=menus.get(key([q.actor,q.t]));ok(menu&&menu.actualMatch&&menu.need==='understanding');eq(v.base.action,menu.actual);inc(byAction,menu.actual.type);
  const req=requests.get(key([q.actor,q.t]));ok(req);const rows=receipts.get(key([q.actor,req.row.token])),dispatch=rows.find(x=>x.row.kind==='dispatch-return'),end=rows.find(x=>x.row.kind==='completion');
  ok(dispatch);if(dispatch.row.admitted)eq(dispatch.row.normalizedRequest,menu.actual);if(end)eq(end.row.request,menu.actual);
  const det={actor:q.actor,t:q.t,at:v.at,action:menu.actual,receipt:{admitted:dispatch.row.admitted,code:end?.row.result.code??null},analysis:null};
  if(!dispatch.row.admitted||dispatch.row.threw){det.analysis='not-admitted';}
  else if(!end){det.analysis='pending-or-censored';}
  else if(['move','swim','climb'].includes(menu.actual.type)){det.analysis='movement-outcome-not-information-proof';}
  else if(menu.actual.type==='inspect_object'){det.analysis='inspection-not-physical-effect-proof';}
  else {
   const x=contacts.find(x=>x.c.actorId===q.actor&&same(x.c.completion.token,req.row.token)&&x.c.completion.eventId===end.row.eventId);
   if(!x?.own||!x.typed?.ok)det.analysis='unverified-typed-effect';
   else{
    eq(x.own.target,menu.actual.targetId);eq(x.own.motor,menu.actual.type);
    const prior=contacts.filter(y=>y.c.actorId===q.actor&&y.c.endTick<q.t&&y.c.completion.token.session===q.scope.session&&y.c.completion.token.epoch===q.scope.epoch&&y.own?.motor===x.own.motor&&y.own.cue===x.own.cue&&y.typed?.ok&&y.typed.effect===x.typed.effect);
    det.analysis=prior.length?'previously-observed-cue-motor-effect':'first-observed-cue-motor-effect';det.effect=x.typed.effect;det.prior=prior.length;det.cue=x.own.cue;det.repeatSameTarget=prior.some(y=>y.own.target===x.own.target);det.paidSeconds=x.c.completion.result.durationSeconds;
   }
  }
  inc(counts,det.analysis);details.push(det);
 }
 out.push({seed:d.site.ecologySeed,arm:d.noveltyArm,considered,byAction,counts,details});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');console.log(JSON.stringify(out.map(x=>({...x,details:undefined}))));
