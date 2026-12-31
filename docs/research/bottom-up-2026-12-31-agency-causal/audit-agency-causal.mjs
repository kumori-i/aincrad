import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attestRoute} from '../native-long-life/native-route-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),base=read('../native-anchor-study/consistent/unified-unified-shadow-0.json'),shadow=read('shadow/unified-unified-shadow-0.json');
let checks=0;a.equal(shadow.seconds,1080);a.deepEqual(shadow.site,base.site);checks+=2;
const fields=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries','chainEnded','intentionEvents','proposals','waterEndpoints','waterFeedback','proofDiagnostics','contacts','hypotheses','moves','chainStats','learnerStats'];
const hashes={};for(const f of fields){a.deepEqual(shadow[f],base[f],f);hashes[f]=hash(shadow[f]);checks++;}
const report={checks,shadowParity:true,shadowHash:hash(hashes),shadowOnsets:shadow.agencyOnsets.length,shadowOffers:shadow.agencyOffers,activeStatus:'not-run'};
for(const o of shadow.agencyOffers){a(o.offer.signal.observedAt<o.t);a.equal(o.actor,o.offer.signal.actor);a.deepEqual(o.base.action,o.actual);report.checks+=3;}
const path='active/unified-unified-shadow-0.json';
if(!shadow.agencyOffers.length){a(!fs.existsSync(path));report.activeStatus='no-opportunity';report.checks++;}
else if(fs.existsSync(path)){
 const active=read(path);a.equal(active.seconds,1080);a.deepEqual(active.site,shadow.site);report.checks+=2;
 const fs0=shadow.agencyOffers[0],fa=active.agencyOffers[0];a(fa);a.equal(fa.t,fs0.t);a.equal(fa.actor,fs0.actor);a.deepEqual(fa.offer,fs0.offer);a.deepEqual(fa.base,fs0.base);a.deepEqual(fa.actual,fa.offer.choice.action);report.checks+=6;
 const first=fs0.t;for(const f of ['decisions','rows','frames','menus','forecasts','chainReceipts','agencyOnsets']){const filter=x=>(x.t??x.observedAt)<first;a.deepEqual(active[f].filter(filter),shadow[f].filter(filter),f+' before first choice');report.checks++;}
 const req=active.rows.find(x=>x.actorId===fa.actor&&x.t===first&&x.row.kind==='request');a(req);const r=active.rows.filter(x=>x.actorId===fa.actor&&same(x.row.token,req.row.token));const dispatch=r.find(x=>x.row.kind==='dispatch-return'),end=r.find(x=>x.row.kind==='completion');a(dispatch);a.deepEqual(dispatch.row.normalizedRequest,fa.actual);report.checks+=3;
 const proof=end?attestRoute(fa.actor,{begin:req.row,dispatch:dispatch.row,completion:end.row}):null;
 report.activeStatus='complete';report.firstDivergence={before:fs0,after:fa,request:req,dispatch,end:end??null,certifiedRoute:proof,verifiedObservedMove:active.moves.find(x=>x.entry.t===first&&x.entry.view.actor===fa.actor)?.outcome??null};
 report.activeOnsets=active.agencyOnsets.length;report.activeOffers=active.agencyOffers.length;report.summary=[shadow,active].map(j=>({decisions:j.decisions.length,locomotion:j.decisions.filter(d=>['move','swim','climb'].includes(d.action.type)).length,waterFeedback:j.waterFeedback.length,bodyFeedback:j.chainReceipts.length,final:j.bodySamples.filter(x=>x.t===64800).map(x=>({actor:x.actor,position:x.position,body:x.body,health:x.physiology.health,waterDeficit:x.physiology.waterDeficitMl}))}));
}
fs.writeFileSync('agency-causal-results.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
