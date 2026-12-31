import fs from 'node:fs';import a from 'node:assert/strict';import {createInquiryRetention} from './inquiry-retention.mjs';import {deferredAgencyInquiry} from './deferred-agency-inquiry.mjs';import {agencyInquiry} from '../native-agency-fresh/shadow/agency-inquiry.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=x=>JSON.stringify(x),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,move=new Set(['move','swim','climb']);
function certifyTrial(x,rows){
 const e=x.row,t=e.token;if(e.kind!=='completion'||!move.has(e.request?.type)||!['ARRIVED','ROUTE_BLOCKED','ACTION_TIMEOUT'].includes(e.result?.code)||e.link!=='exact-active-or-synchronous-request'||!Number.isFinite(e.result.durationSeconds)||e.result.durationSeconds<=0||!Number.isFinite(e.result.distance)||e.result.distance<0||!Number.isSafeInteger(e.eventId))return null;
 const r=rows.get(key(t)),b=r?.find(x=>x.row.kind==='request')?.row,d=r?.find(x=>x.row.kind==='dispatch-return')?.row;
 if(!b||!d||!d.admitted||d.threw||!same(d.normalizedRequest,e.request)||b.recordSequence>=d.recordSequence||d.recordSequence>=e.recordSequence||b.start.scene!==e.end.scene||b.start.epoch!==t.epoch||e.end.epoch!==t.epoch||!(e.end.at>b.start.at)||e.result.durationSeconds>e.end.at-b.start.at+1e-8)return null;
 return {actor:t.actor,session:t.session,epoch:t.epoch,scene:e.end.scene,t:x.t,domain:'locomotion',paid:true,event:e.eventId};
}
const result={checks:0,sites:[]};
for(const i of [0,1]){
 const path='../native-agency-fresh/shadow/unified-unified-shadow-'+i+'.json';if(!fs.existsSync(path)){result.sites.push({i,status:'pending'});continue}
 const j=read(path),rows=new Map(),events=[],stats={},memory=new Map(),origUsed=new Map(),original=[],deferred=[];
 for(const r of j.rows){const k=key(r.row.token);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(r);}
 for(const x of j.rows){const r=certifyTrial(x,rows);if(r){events.push({kind:'tested',t:r.t,r});inc(stats,'certified-locomotor-trials');}}
 for(const r of j.agencyOnsets)events.push({kind:'notice',t:r.observedAt,r});
 events.sort((a,b)=>a.t-b.t||a.kind.localeCompare(b.kind));let ei=0;
 function get(r){const s={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene},k=key(s);if(!memory.has(k)){memory.set(k,createInquiryRetention(s,(_,e)=>e,(_,e)=>e));origUsed.set(k,new Set());}return [memory.get(k),origUsed.get(k)];}
 for(const [i,m] of j.menus.entries()){
  const b=j.menuBodies[i],actor=m.view.actor;
  a.equal(b.t,m.t);a.equal(b.actor,actor);result.checks+=2;
  while(ei<events.length&&events[ei].t<m.t){const e=events[ei++],[mem]=get(e.r);if(e.kind==='notice'){a(mem.notice(e.r));result.checks++;}else {a(mem.tested(e.r));result.checks++;}}
  const session=j.rows.filter(x=>x.actorId===actor&&x.row.token.epoch===m.view.epoch&&x.t<=m.t).at(-1)?.row.token.session;
  if(!session){inc(stats,'missing-scope');continue;}
  const [mem,used]=get({actor,session,epoch:m.view.epoch,scene:m.view.scene}),pending=mem.pending(m.t),onsets=j.agencyOnsets.filter(e=>e.actor===actor&&e.epoch===m.view.epoch&&e.session===session);
  const a0=agencyInquiry(m,b.body,b.lifecycle,onsets,j.decisions,used,j.intentionEvents);inc(stats,'original:'+a0.reason);
  if(a0.reason==='eligible'){used.add(a0.signal.id);original.push({t:m.t,actor,offer:a0});}
  const d=deferredAgencyInquiry(m,b.body,b.lifecycle,pending,j.decisions,new Set(),j.intentionEvents);inc(stats,'deferred:'+d.reason);
  if(d.reason==='eligible'){
   a(d.signal.observedAt<m.t&&m.t-d.signal.observedAt<=3600);a.notEqual(deferredAgencyInquiry(m,b.body,b.lifecycle,[],j.decisions,new Set(),j.intentionEvents).reason,'eligible');a(mem.consume(d.signal.id,m.t));result.checks+=3;
   const age=(m.t-d.signal.observedAt)/60;deferred.push({t:m.t,actor,age,offer:d});inc(stats,age>10?'new-after-original-window':'within-original-window');
  }
 }
 a.deepEqual(original,j.agencyOffers.map(o=>({t:o.t,actor:o.actor,offer:o.offer})));result.checks++;
 while(ei<events.length){const e=events[ei++],[m]=get(e.r);if(e.kind==='notice')m.notice(e.r);else m.tested(e.r);}
 const memories=[...memory.entries()].map(([scope,m])=>{m.pending(64800);return {scope,stats:m.stats()};});
 result.sites.push({i,status:'audited',stats,original:original.length,deferred,memories});
}
fs.writeFileSync('deferred-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
