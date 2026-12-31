import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createGeneralSpecificPredictor} from './general-specific.mjs';import {outcomes,attest} from './native-prediction-port.mjs';import {peerStableInquiry} from './peer-stable-inquiry.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1;
const paths={'mixed-calibration':i=>'../native-body-live/extended-shadow-'+i+'.json','original-fresh':i=>'../native-body-live/fresh-intent-withheld-'+i+'.json','repaired-host':i=>'../native-boundary-repair/fresh-intent-withheld-'+i+'.json','unified-sparse':i=>'../native-unified/unified-unified-shadow-'+i+'.json','unified-enriched':i=>'../native-opportunity-enriched/unified-unified-shadow-'+i+'.json'};
const dataset=read('peer-stable-results.json'),runs=[];let checks=0;
for(const row of dataset.runs){
 const {cohort,i}=row;if(row.status!=='audited'){runs.push({cohort,i,status:row.status});continue;}
 const signals=row.observations.map(o=>o.observation),j=read(paths[cohort](i)),contacts=j.contacts.slice().sort((a,b)=>a.endTick-b.endTick),models=new Map(),scopes=new Map(),offers=[],stats={};let ci=0;
 for(const [n,m] of j.menus.entries()){
  const b=j.menuBodies[n];a.equal(b.t,m.t);a.equal(b.actor,m.view.actor);checks+=2;
  while(ci<contacts.length&&contacts[ci].endTick<m.t){const c=contacts[ci++],t=c.completion.token,k=JSON.stringify([t.actor,t.session,t.epoch]);if(!models.has(k))models.set(k,createGeneralSpecificPredictor(t.actor,t.session,t.epoch,outcomes,attest));scopes.set(t.actor,{actor:t.actor,session:t.session,epoch:t.epoch,k});models.get(k).receive(c);}
  if(!m.actualMatch||m.need!=='understanding'||m.trace.selected!==0){inc(stats,'unmatched-or-prior-choice');continue;}
  inc(stats,'menus');const scope=scopes.get(m.view.actor),model=scope&&models.get(scope.k),history=j.decisions.filter(d=>d.actor===m.view.actor&&d.epoch===m.view.epoch&&d.t<m.t).slice(-512),entry={...m,body:b.body,lifecycle:b.lifecycle};
  const z=peerStableInquiry(entry,model,scope,history,signals);inc(stats,z.reason);checks++;
  if(z.reason==='eligible'){a(z.observed.t<m.t&&z.observed.source!==z.query.target&&z.observed.observer===m.view.actor);a.notEqual(peerStableInquiry(entry,model,scope,history,[]).reason,'eligible');checks+=2;offers.push({t:m.t,actor:m.view.actor,...z});}
 }
 runs.push({cohort,i,status:'audited',stats,offers,inputHash:hash({contacts:j.contacts,menus:j.menus,signals})});
}
const result={checks,runs,gates:runs.reduce((n,r)=>n+(r.offers?.length??0),0)};fs.writeFileSync('peer-inquiry-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,gates:result.gates,runs:runs.map(r=>({cohort:r.cohort,i:r.i,status:r.status,stats:r.stats,offers:r.offers?.length,first:r.offers?.[0]??null}))},null,2));
