import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),cutoff=57600;
const fields=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries','chainEnded','intentionEvents','proposals','waterEndpoints','waterFeedback','proofDiagnostics'];
const results=[];let checks=0;
for(const mode of ['unified-active','unified-shadow']){
 const original=read('../native-opportunity-enriched/unified-'+mode+'-0.json');
 for(const horizon of [960,1440]){
  const path='unified-'+mode+'-0-prefix-'+horizon+'.json';
  if(!fs.existsSync(path)){results.push({mode,horizon,status:'pending'});continue}
  const snapshot=read(path);a.equal(snapshot.seconds,horizon);a.deepEqual(snapshot.site,original.site);checks+=2;
  const hashes={};
  for(const f of fields){const p=snapshot[f].filter(x=>x.t<=cutoff);a.deepEqual(p,original[f],mode+' '+horizon+' '+f);hashes[f]=hash(p);checks++;}
  const contacts=snapshot.contacts.filter(c=>c.endTick<=cutoff),hypotheses=snapshot.hypotheses.filter(c=>c.q.t<=cutoff);
  a.deepEqual(contacts,original.contacts);a.deepEqual(hypotheses,original.hypotheses);checks+=2;
  results.push({mode,horizon,status:'verified-prefix',prefixHash:hash({...hashes,contacts:hash(contacts),hypotheses:hash(hypotheses)}),later:{decisions:snapshot.decisions.filter(x=>x.t>cutoff).length,menus:snapshot.menus.filter(x=>x.t>cutoff).length,proposals:snapshot.proposals.filter(x=>x.t>cutoff).length,scopeTransitions:snapshot.scopeTransitions.filter(x=>x.t>cutoff).length,feedback:snapshot.chainReceipts.filter(x=>x.t>cutoff).length,waterFeedback:snapshot.waterFeedback.filter(x=>x.t>cutoff).length}});
 }
}
const out={checks,results};fs.writeFileSync('long-prefix-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
