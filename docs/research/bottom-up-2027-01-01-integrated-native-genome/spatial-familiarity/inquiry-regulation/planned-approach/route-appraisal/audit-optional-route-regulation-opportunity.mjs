// Read-only opportunity audit for possible goal-sensitive regulation.
// Reuse existing native body protection, two prior paid setbacks and
// 1.5 near tie; actual different feasible observed-object route with
// prior own matching physical experience. Never change care, known
// achieved goal or native recovery. No new threshold based on outcomes.
import fs from 'node:fs';import a from 'node:assert/strict';import {bodyAllows} from './peer-cue.mjs';import {routeOpportunity,same} from './route-proof.mjs';import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const [d,proof,history,appraisal]=process.argv.slice(3,7).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},key=JSON.stringify;
eq(d.site.ecologySeed,proof.seed);eq(history.seed,proof.seed);eq(appraisal.seed,proof.seed);eq(d.proofDiagnostics.length,0);
const menus=new Map(d.menus.map(x=>[key([x.view.actor,x.at]),x])),body=new Map(d.menuBodies.map(x=>[key([x.actor,x.t]),x])),protectedSet=new Set([...d.proposals,...d.agencyOffers,...d.capacityOffers,...d.preparedOffers,...d.noveltyDecisions,...(d.jointChoices??[])].map(x=>key([x.actor,x.t]))),counts={},offers=[],inc=k=>counts[k]=(counts[k]??0)+1;
for(const q of appraisal.rows){
 if(q.need!=='understanding'||q.priorGoalArrivals.length>0||q.pre<=0)continue;
 const current=proof.paymentRows.find(x=>x.actor===q.actor&&x.eventId===q.eventId);ok(current);
 const prior=proof.paymentRows.filter(r=>r.actor===q.actor&&r.epoch===current.epoch&&r.scene===current.scene&&r.endedAt<current.startedAt&&!r.ok&&['ROUTE_BLOCKED','ACTION_TIMEOUT'].includes(r.code)&&r.paidSeconds>0&&same(r.action,current.action));
 const distinct=new Set(prior.filter(r=>r.routeWitness.status==='stable-admitted-plan').map(r=>key(r.routeWitness.waypoints)));
 if(distinct.size<2)continue;inc('own-repeated-optional-goal-without-arrival');
 const m=menus.get(key([q.actor,q.at]));if(!m){inc('no-native-optional-menu');continue;}
 const b=body.get(key([q.actor,m.t]));if(!b||!bodyAllows(b.body,b.lifecycle)||m.need!=='understanding'||!m.actualMatch||m.trace.selected!==0||m.trace.sequence===0||m.trace.freeHand===0||protectedSet.has(key([q.actor,m.t]))){inc('preserve-native-priority');continue;}
 const base=m.trace.choices[0];if(base.action.type!=='move'||!base.origin||!same(base.action,current.action)){inc('not-native-observed-object-route');continue;}
 const alternatives=[];
 for(let i=1;i<m.trace.choices.length;i++){const c=m.trace.choices[i],gap=base.score-c.score;if(i===m.trace.sequence||i===m.trace.freeHand||c.action.type!=='move'||!c.origin||c.origin.objectId===base.origin.objectId||same(c.action,base.action)||!(gap>0&&gap<1.5))continue;const r=routeOpportunity(m,c,DISCOVERY_RULES.reach);if(r.reason==='qualifying')alternatives.push({index:i,gap,action:c.action,origin:c.origin,proof:r});}
 if(!alternatives.length){inc('no-qualifying-alternative-route');continue;}
 inc('tentative-other-route');alternatives.sort((a,b)=>a.gap-b.gap||a.index-b.index);offers.push({actor:q.actor,at:q.at,goal:q.goal,preDiscrepancy:q.pre,priorPaidAttempts:prior.length,priorPaidSeconds:prior.reduce((s,r)=>s+r.paidSeconds,0),base:base.action,choice:alternatives[0],authority:false});
}
const result={checks,seed:proof.seed,authority:false,counts,offers};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
