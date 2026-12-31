import fs from 'node:fs';import a from 'node:assert/strict';import {projectBodyChains} from './native-body-chain-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),counts={},rows=[];
for(let i=0;i<2;i++){
 const j=read('extended-shadow-'+i+'.json');
 for(const n of j.final){
  const p=projectBodyChains(n,j.contacts,j.rows);a(p.ok);const ids=new Set(n.experience.map(e=>e.id)),native=new Set(p.records.map(r=>r.recognitionEvent)),stored=j.chainStats[n.id].records;
  const prior=stored.filter(r=>!native.has(r.recognitionEvent));
  const missing=prior.filter(r=>![r.firstEvent,r.secondEvent,r.recognitionEvent].every(id=>ids.has(id)));
  const continuityMissing=prior.filter(r=>{for(let id=r.firstEvent;id<=r.secondEvent;id++)if(!ids.has(id))return true;return !ids.has(r.recognitionEvent);});
  let row={i,actor:n.id,stored:stored.length,outsideFinalProjection:prior.length,missingCanonicalEvent:missing.length,stillEndpointCanonicalButUnprojected:prior.length-missing.length,missingAnyContinuityOrRecognitionEvent:continuityMissing.length,examples:missing.slice(0,2).map(r=>({sourceTarget:r.sourceTarget,firstEvent:r.firstEvent,secondEvent:r.secondEvent,recognitionEvent:r.recognitionEvent,recognizedAt:r.recognizedAt,missing:[r.firstEvent,r.secondEvent,r.recognitionEvent].filter(id=>!ids.has(id))}))};
  rows.push(row);
 }
}
fs.writeFileSync('retention-results.json',JSON.stringify(rows,null,2)+'\n');console.log(JSON.stringify(rows,null,2));
