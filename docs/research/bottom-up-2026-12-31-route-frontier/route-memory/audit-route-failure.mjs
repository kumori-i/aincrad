import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {routeQuery,attestRoute} from './native-route-port.mjs';import {createRouteFailureMemory} from './route-failure-memory.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const panel=read('fresh-panel.json'),results=[];let checks=0;
for(let i=0;i<panel.length;i++){
 // One withheld run per site avoids double-counting identical arms.
 const path='fresh-intent-withheld-'+i+'.json';if(!fs.existsSync(path)){results.push({i,status:'not-yet-run'});continue}
 const j=read(path),states=new Map(),episodes=new Map(),forecasts=[],counters={},byActor={};
 a.deepEqual(j.site,panel[i]);a.equal(j.seconds,960);a.equal(j.proofDiagnostics.length,0);checks+=3;
 for(const x of j.rows){
  const r=x.row,k=JSON.stringify(r.token),scope=JSON.stringify([r.token.actor,r.token.session,r.token.epoch]);
  if(!states.has(scope))states.set(scope,createRouteFailureMemory(r.token.actor,r.token.session,r.token.epoch,attestRoute));
  const memory=states.get(scope),stats=byActor[r.token.actor]??(byActor[r.token.actor]={});
  if(r.kind==='request'){episodes.set(k,{begin:r,t:x.t});continue}
  const ep=episodes.get(k);if(!ep)continue;
  if(r.kind==='dispatch-return'){
   ep.dispatch=r;
   if(r.normalizedRequest?.type!=='move')continue;
   inc(counters,'movementDispatch');inc(stats,'movementDispatch');
   if(r.normalizedRequest.duration===.75){inc(counters,'recoveryExcluded');inc(stats,'recoveryExcluded');continue}
   const q=routeQuery(ep);
   if(!q){inc(counters,'invalidOrNonordinary');continue}
   ep.query=q;ep.expectation=memory.expect(q);a(ep.expectation);checks++;
   a(ep.expectation.supports.every(s=>s.at<q.at&&s.sequence<q.sequence));checks++;
   inc(counters,'queries');inc(stats,'queries');continue;
  }
  if(r.kind==='censored'||r.kind==='completion'){
   episodes.delete(k);if(!ep.query)continue;
   const q=ep.query,z=ep.expectation,entry={t:ep.t,actor:q.actor,q,expectation:z};
   if(r.kind==='censored'){inc(counters,'unknown');inc(stats,'unknown');if(z.warning)inc(counters,'warnUnknown');forecasts.push({...entry,effect:'unknown'});continue;}
   ep.completion=r;const proof=attestRoute(q.actor,ep);
   if(!proof){inc(counters,'unknown');inc(stats,'unknown');if(z.warning)inc(counters,'warnUnknown');forecasts.push({...entry,effect:'unknown'});continue;}
   a.deepEqual(memory.receive(ep),proof);checks++;a(memory.inspect().length<=128);checks++;
   inc(counters,proof.effect);inc(stats,proof.effect);if(proof.effect==='blocked'){inc(counters,'blockedPaid',proof.paid);inc(stats,'blockedPaid',proof.paid)}
   if(z.warning){inc(counters,'warning:'+proof.effect);inc(stats,'warning:'+proof.effect);inc(counters,'warningPaid:'+proof.effect,proof.paid);}
   if(z.latestArrival&&z.reason==='arrived-then-insufficient-failures')inc(counters,'arrivalRevisionQuery');
   forecasts.push({...entry,effect:proof.effect,paid:proof.paid,event:proof.event,completedAt:proof.at});
  }
 }
 for(const ep of episodes.values())if(ep.query){inc(counters,'unknown');if(ep.expectation.warning)inc(counters,'warnUnknown');forecasts.push({t:ep.t,actor:ep.query.actor,q:ep.query,expectation:ep.expectation,effect:'unknown'});}
 a.equal(counters.queries,forecasts.length);checks++;
 const warned=forecasts.filter(f=>f.expectation.warning);
 results.push({i,status:'diagnostic',counters,byActor,warningCount:warned.length,firstWarning:warned[0]??null,firstFalseWarning:warned.find(w=>w.effect==='arrived')??null,forecastHash:hash(forecasts),inputHash:hash(j.rows)});
}
const out={checks,results};fs.writeFileSync('route-failure-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
