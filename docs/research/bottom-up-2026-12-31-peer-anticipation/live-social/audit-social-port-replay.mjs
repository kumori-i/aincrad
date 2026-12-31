import fs from 'node:fs';import a from 'node:assert/strict';import {createNativeSocialAnticipationPort} from './live-social/native-social-anticipation-port.mjs';
import {createGeneralSpecificPredictor} from './general-specific.mjs';import {outcomes,attest} from './live-social/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),j=read('../native-local-contact/live-radial/unified-unified-shadow-0.json'),pred=read('peer-anticipation-0-results.json'),delayed=read('delayed/delayed-refusal-0-results.json');
const ports=new Map(),predictions=[],registrations=[],observed=[];let checks=0;
for(const actor of ['aster','mira']){const tok=j.rows.find(x=>x.actorId===actor).row.token,model=createGeneralSpecificPredictor(actor,tok.session,tok.epoch,outcomes,attest),port=createNativeSocialAnticipationPort(tok,model);ports.set(actor,{model,port});}
const ticks=new Set([...j.decisions.map(d=>d.t),...j.rows.map(r=>r.t),...j.contacts.map(c=>c.endTick),...j.frames.map(f=>f.t)]),group=(xs,f)=>Object.groupBy(xs,f),ds=group(j.decisions,d=>d.t),rows=group(j.rows,r=>r.t),contacts=group(j.contacts,c=>c.endTick),frames=group(j.frames,f=>f.t),prefix=group(j.radialPrefix,r=>r.actor+':'+r.t);
for(const t of [...ticks].sort((a,b)=>a-b)){
 for(const d of ds[t]??[]){a(ports.get(d.actor).port.noteDecision(d));checks++;}
 for(const r of rows[t]??[]){a(ports.get(r.actorId).port.capture(r));checks++;}
 for(const c of contacts[t]??[])ports.get(c.actorId).model.receive(c);
 for(const {port} of ports.values())port.flush(t);
 for(const f of frames[t]??[]){const z=ports.get(f.actor).port.frame(f,prefix[f.actor+':'+t]??[]);a(z);checks++;predictions.push(...z.predictions);registrations.push(...z.registrations);observed.push(...z.observed);}
}
a.deepEqual(predictions,pred.reports.map(({validation,...r})=>r));a.deepEqual(registrations,delayed.registered);a.deepEqual(observed,delayed.results.map(r=>r.r));checks+=3;
const result={checks,predictions:predictions.length,registrations:registrations.length,observed,stats:[...ports].map(([actor,{port}])=>({actor,stats:port.stats()}))};
for(const {port,model} of ports.values()){port.close();a.deepEqual(port.inspect(),{pending:[],observed:[]});model.close();checks++;}
fs.writeFileSync('social-port-replay-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
