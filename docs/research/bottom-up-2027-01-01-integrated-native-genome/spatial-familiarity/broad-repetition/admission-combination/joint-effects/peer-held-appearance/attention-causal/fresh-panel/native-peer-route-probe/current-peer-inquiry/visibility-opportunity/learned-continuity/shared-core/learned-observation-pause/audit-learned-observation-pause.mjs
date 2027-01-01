import fs from 'node:fs';import a from 'node:assert/strict';import {assessLearnedObservationPause} from './learned-observation-pause.mjs';
const [p,...runs]=process.argv.slice(3).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},out=[];
for(const d of runs){const prior=p.results.find(x=>x.seed===d.site.ecologySeed);ok(prior);const counts={},eligible=[];
 for(const r of prior.actors)for(const e of r.evaluated){const q=d.peerRouteQueries.find(x=>x.actor===r.actor&&x.t===e.t),m=d.menus.find(x=>x.view.actor===r.actor&&x.t===e.t);ok(q&&m);if(!m.actualMatch||JSON.stringify(q.base.action)!==JSON.stringify(m.actual)){counts['preserve-native-actual-choice-mismatch']=(counts['preserve-native-actual-choice-mismatch']??0)+1;continue;}eq(q.base.action,m.actual);
  const target=q.base.action.targetId??q.base.origin?.objectId??null,known=!!target&&m.records.some(x=>x.actor===q.actor&&x.session===q.scope.session&&x.epoch===q.scope.epoch&&x.at<q.at&&x.target===target&&x.kind==='change'&&(q.base.action.type==='move'||x.verb===q.base.action.type)),forecast={t:e.t,horizonSeconds:5,general:e.scores.general,conditioned:e.scores.pose,generalCount:e.priorCounts.general,contextCount:e.priorCounts.pose,authority:false};
  const v={actor:q.actor,scope:q.scope,t:q.t,optional:true,protected:q.protected,currentKnownUseful:known,visible:!!q.peer?.id,lifecycle:q.lifecycle,body:q.body,base:q.base,forecast},z=assessLearnedObservationPause(q.scope,v,(_,x)=>x===forecast?forecast:null);eq(z.authority,false);counts[z.reason]=(counts[z.reason]??0)+1;
  if(z.reason==='eligible-observation-pause')eligible.push({actor:q.actor,t:q.t,at:q.at,scope:q.scope,z,priorAppearance:q.priorAppearance,ordinaryWitness:e.actualWitness,authority:false});
 }
 out.push({seed:prior.seed,counts,eligible});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,out},null,2)+'\n');console.log(JSON.stringify({checks,out}));
