import fs from 'node:fs';import a from 'node:assert/strict';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const rows=[],counts={},inc=k=>counts[k]=(counts[k]??0)+1;
 for(const q of d.noveltyQueries){inc(q.z.reason);const m=d.menus.find(x=>x.t===q.t&&x.view.actor===q.actor);ok(m);eq(q.v.body,d.menuBodies.find(x=>x.t===q.t&&x.actor===q.actor)?.body);const g=d.noveltyDecisions.find(x=>x.t===q.t&&x.actor===q.actor);if(q.z.reason==='eligible')ok(g);rows.push({actor:q.actor,t:q.t,at:q.v.at,reason:q.z.reason,body:q.v.body,protected:q.v.protected,base:q.v.base,knownUseful:q.v.currentKnownUseful,candidates:q.v.candidates.map(c=>({id:c.id,position:c.position,appearance:c.appearance,distance:c.distance})),routes:q.v.routes,ownSelection:g?.activate??null,actual:m.actual});}
 const body=d.final.map(n=>({actor:n.id,last:d.bodySamples.filter(x=>x.actor===n.id).at(-1)?.body??null}));
 out.push({seed:d.site.ecologySeed,arm:d.noveltyArm,counts,body,rows});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out,interpretation:'actual earlier body/menu/candidate comparison; no counterfactual rank change'},null,2)+'\n');console.log(JSON.stringify(out.map(x=>({seed:x.seed,arm:x.arm,counts:x.counts}))));
