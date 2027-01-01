// Post-outcome diagnostic only; no input to active chooser. Verify the
// ordinary policy already avoided the earlier observed failed segment.
import fs from 'node:fs';import a from 'node:assert/strict';
const [act,sh]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p)));
const eq=(x,y)=>a.deepEqual(x,y),dist=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y),key=JSON.stringify,pt=(x,y)=>x.x===y.x&&x.y===y.y;
const out=[];
for(const z of sh.routeWitnesses){
 const w=sh.routeReconsidered.find(x=>x.actor===z.actor&&x.t===z.t&&key(x.selected)===key(z.observation.selected));
 a.ok(w);const b=z.observation.alternatives[0];const earlier=w.signal.evidence.map(x=>sh.routePaidPaths.find(p=>p.actor===w.actor&&p.event===x.event&&p.endedAt<w.query.at));
 a.ok(earlier.every(x=>x));const now=sh.routePaidPaths.find(p=>p.actor===w.actor&&p.t===w.t);
 const aa=act.routeWitnesses.find(x=>x.actor===z.actor&&x.t===z.t);eq(z,aa);
 a.ok(now);eq(now.path,b.path);eq(now,act.routePaidPaths.find(p=>p.actor===w.actor&&p.t===w.t));
 const segments=earlier.map(x=>({from:x.path[x.index-1],to:x.path[x.index]}));
 const avoided=segments.every(s=>s.from&&s.to)?segments.every(s=>!b.path.some((p,i)=>i>0&&pt(b.path[i-1],s.from)&&pt(p,s.to))):null;
 if(z.offer.reason==='failed-prefix-not-repeated'){a.ok(avoided);a.ok(segments.every(x=>key(x)===key(segments[0])));}
 const closure=x=>dist(x.before,x.point)-dist(x.after,x.point);
 out.push({actor:w.actor,t:w.t,at:w.query.at,reason:z.offer.reason,body:w.body,earlier:earlier.map(x=>({event:x.event,endedAt:x.endedAt,paid:x.paid,index:x.index,path:x.path,point:x.point,sourceClosing:closure(x)})),earlierFailedSegments:segments,ordinaryPath:b.path,ordinaryAlreadyAvoidedEarlierSegment:avoided,postChoiceOnly:{event:now.event,code:now.code,index:now.index,paid:now.paid,sourceClosing:closure(now)}});
}
fs.writeFileSync(process.argv[4],JSON.stringify({out,changedChoice:false,interpretation:'Later path outcome is diagnostic only. Existing native route logic already used a different prefix in first case; experimental selector correctly withheld another change.'},null,2)+'\n');
console.log(JSON.stringify(out.map(({actor,at,reason,ordinaryAlreadyAvoidedEarlierSegment,postChoiceOnly})=>({actor,at,reason,ordinaryAlreadyAvoidedEarlierSegment,postChoiceOnly})),null,2));
