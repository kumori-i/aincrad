import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attestRoute} from './shadow/native-route-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const panel=read('panel.json'),sites=[];let checks=0;
function paid(j,o){
 let req=j.rows.find(x=>x.actorId===o.actor&&x.t===o.t&&x.row.kind==='request');if(!req)return {reason:'no-request'};
 let rows=j.rows.filter(x=>x.actorId===o.actor&&same(x.row.token,req.row.token)),d=rows.find(x=>x.row.kind==='dispatch-return'),end=rows.find(x=>x.row.kind==='completion');
 if(!d)return {reason:'no-dispatch',request:req};a.deepEqual(d.row.normalizedRequest,o.actual);checks++;
 const certified=end?attestRoute(o.actor,{begin:req.row,dispatch:d.row,completion:end.row}):null;
 const observed=j.moves.find(x=>x.entry.t===o.t&&x.entry.view.actor===o.actor)?.outcome??null;
 return {reason:end?'completed':'censored',request:req,dispatch:d,end:end??null,certified,observed};
}
function summarize(j){return {decisions:j.decisions.length,menus:j.menus.length,agencyOnsets:j.agencyOnsets.length,offers:j.agencyOffers.length,locomotion:j.decisions.filter(d=>['move','swim','climb'].includes(d.action.type)).length,waterFeedback:j.waterFeedback.length,bodyFeedback:j.chainReceipts.length,proofDiagnostics:j.proofDiagnostics.length,final:j.bodySamples.filter(x=>x.t===64800).map(x=>({actor:x.actor,body:x.body,position:x.position,health:x.physiology.health,waterDeficit:x.physiology.waterDeficitMl})),hash:hash({rows:j.rows,decisions:j.decisions,agencyOnsets:j.agencyOnsets})};}
for(const [i,site] of panel.entries()){
 const sp='shadow/unified-unified-shadow-'+i+'.json',ap='active/unified-unified-shadow-'+i+'.json';
 if(!fs.existsSync(sp)){sites.push({i,site,status:'pending'});continue}
 const s=read(sp);a.equal(s.seconds,1080);a.deepEqual(s.site,site);a.equal(s.proofDiagnostics.length,0);checks+=3;
 for(const o of s.agencyOffers){a.equal(o.activation,'shadow');a.deepEqual(o.actual,o.base.action);a(o.offer.signal.observedAt<o.t&&o.offer.signal.actor===o.actor);checks+=3;}
 const result={i,site,status:s.agencyOffers.length?'shadow-opportunity':'no-opportunity',shadow:summarize(s),shadowOffers:s.agencyOffers};
 if(!s.agencyOffers.length){a(!fs.existsSync(ap));checks++;sites.push(result);continue;}
 if(!fs.existsSync(ap)){sites.push(result);continue}
 const v=read(ap);a.equal(v.seconds,1080);a.deepEqual(v.site,site);a.equal(v.proofDiagnostics.length,0);checks+=3;
 const so=s.agencyOffers[0],ao=v.agencyOffers[0];a(ao);a.equal(ao.activation,'active');a.equal(ao.actor,so.actor);a.equal(ao.t,so.t);a.deepEqual(ao.offer,so.offer);a.deepEqual(ao.base,so.base);a.deepEqual(ao.actual,ao.offer.choice.action);checks+=7;
 const first=so.t;for(const f of ['decisions','rows','frames','menus','forecasts','chainReceipts','agencyOnsets','bodySamples','waterFeedback','contacts']){const filter=x=>(x.endTick??x.t??x.observedAt)<first;a.deepEqual(v[f].filter(filter),s[f].filter(filter),f+' prior first');checks++;}
 result.status='paired';result.active=summarize(v);result.first={shadow:so,active:ao,paid:paid(v,ao)};
 result.activeOffers=v.agencyOffers.map(o=>({offer:o,paid:paid(v,o)}));
 sites.push(result);
}
const out={checks,sites};fs.writeFileSync('fresh-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,sites:sites.map(s=>({i:s.i,status:s.status,shadow:s.shadow,active:s.active,first:s.first?{t:s.first.active.t,actor:s.first.active.actor,paid:s.first.paid.certified,observed:s.first.paid.observed,code:s.first.paid.end?.row.result.code}:undefined}))},null,2));
