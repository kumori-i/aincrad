// Descriptive post-replay funnel, no tuning, no action authority.
// Compare the individual's conditioned before-choice estimate to its own
// unconditioned earlier estimate; actual future witnesses stay labels.
import fs from 'node:fs';import a from 'node:assert/strict';import {bodyAllows,distance} from './peer-cue.mjs';
const [p,...runs]=process.argv.slice(3).map(x=>JSON.parse(fs.readFileSync(x)));let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},out=[];
for(const d of runs){const r=p.results.find(x=>x.seed===d.site.ecologySeed);ok(r);const counts={above:{queries:0,witnesses:0,noPriorAppearance:0,noPriorAppearanceWitnesses:0,types:{}},other:{queries:0,witnesses:0,noPriorAppearance:0,noPriorAppearanceWitnesses:0,types:{}}},examples=[];
 for(const actor of r.actors)for(const e of actor.evaluated){if(!e.safeNearRoute)continue;const q=d.peerRouteQueries.find(x=>x.actor===actor.actor&&x.t===e.t);ok(q);eq(e.safeNearRoute,!q.protected&&bodyAllows(q.body,q.lifecycle)&&!!q.route&&distance(q.route.target,q.peer.position)<=80);
  const m=d.menus.find(m=>m.view.actor===q.actor&&m.t===q.t);ok(m?.actualMatch);eq(m.actual,q.base.action);
  const above=e.scores.pose>e.scores.general,k=above?'above':'other',z=counts[k],type=q.base.action.type;
  z.queries++;if(e.actualWitness)z.witnesses++;if(e.priorAppearance===0){z.noPriorAppearance++;if(e.actualWitness)z.noPriorAppearanceWitnesses++;}
  const info=z.types[type]??={queries:0,witnesses:0};info.queries++;if(e.actualWitness)info.witnesses++;
  if(above)examples.push({actor:q.actor,t:q.t,at:q.at,context:e.context,priorAppearance:e.priorAppearance,scores:e.scores,base:q.base.action,actualWitness:e.actualWitness,authority:false});
 }
 out.push({seed:r.seed,counts,examples});
}
const aggregate={};for(const k of ['above','other']){const z={queries:0,witnesses:0,noPriorAppearance:0,noPriorAppearanceWitnesses:0};for(const r of out)for(const f of Object.keys(z))z[f]+=r.counts[k][f];aggregate[k]={...z,observedRate:z.queries?z.witnesses/z.queries:null};}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,aggregate,out},null,2)+'\n');console.log(JSON.stringify({checks,aggregate,out:out.map(({examples,...x})=>x)}));
