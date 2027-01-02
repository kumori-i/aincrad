import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {sameEndpointRouteChoice as frozen} from './frozen-native-route-choice.mjs';import {sameEndpointRouteChoice as current} from './native-observed-plan-adapter.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),results=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),proofs=[];let checks=0,eligible=0;
 for(const o of d.routeOffers){const body=o.body,safe=!['urgent','distressed'].includes(body.overall)&&!['winded','exhausted'].includes(body.stamina)&&body.energy!=='depleted'&&!['hurting','severe'].includes(body.pain)&&!body.thermal.startsWith('dangerously'),args={options:o.query.options,forecasts:o.forecasts,bodySafe:safe,recentNetProgress:o.priorAccess?.reason==='recent-net-progress',maximumFirstSeconds:12,baseLocal:o.baseLocal};
  const a0=frozen(args),x=current(args),reference=o.ordinaryRouteResult??o.result;a.deepEqual(a0,reference);checks++;a.deepEqual(x,a0);checks++;if(x.reason==='eligible-same-endpoint-route-reassessment')eligible++;proofs.push({t:o.t,actor:o.actor,at:o.query.at,options:o.query.options.length,resultHash:hash(x)});
 }
 const v={site:d.site.ecologySeed,arm:d.routeArm,checks,menus:proofs.length,eligible,proofs};results.push(v);console.log(JSON.stringify({...v,proofs:undefined}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({results,total:results.reduce((n,r)=>n+r.checks,0)},null,2)+'\n');
