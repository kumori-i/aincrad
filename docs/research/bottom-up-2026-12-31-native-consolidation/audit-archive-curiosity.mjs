import fs from 'node:fs';import a from 'node:assert/strict';import {createConsolidatingPredictor} from './consolidating-predictor.mjs';
import {outcomes,attest} from '../native-local-contact/native/native-prediction-port.mjs';
import {opportunity} from '../native-local-contact/native/predictive-curiosity.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,distinct=rs=>[...new Map(rs.map(r=>[r.target,r])).values()];
const j=read('../native-local-contact/holdout/unified-unified-shadow-1.json'),contacts=[...j.contacts].sort((a,b)=>a.endTick-b.endTick||a.completion.eventId-b.completion.eventId),models=new Map(),counts={},differences=[];let i=0,checks=0;
const get=s=>{const k=JSON.stringify([s.actor,s.session,s.epoch]);if(!models.has(k))models.set(k,createConsolidatingPredictor(s.actor,s.session,s.epoch,outcomes,attest));return models.get(k);};
for(const [k,m] of j.menus.entries()){
 while(i<contacts.length&&contacts[i].endTick<m.t){const c=contacts[i++];get(c.begin.token).receive(c);}
 const b=j.menuBodies[k];a.equal(m.t,b.t);a.equal(m.view.actor,b.actor);checks+=2;
 const t=j.rows.findLast(x=>x.actorId===m.view.actor&&x.row.token.epoch===m.view.epoch&&x.t<=m.t)?.row.token;if(!t)continue;
 const model=get(t),archive=model.inspectArchive();if(!archive.length)continue;inc(counts,'menus-after-archive');
 const earlier=model.inspect(),old=archive.map(([scene,target,cue,motor,sequence,event,at,effect])=>({actor:t.actor,session:t.session,epoch:t.epoch,scene,target,cue,motor,sequence,event,at,effect,archived:true})),records=[...old,...earlier].sort((a,b)=>a.sequence-b.sequence);
 const baseline={inspect:()=>earlier,predict:q=>model.predict(q)?.baseline??null};
 const merged={inspect:()=>records,predict(q){const p=model.predict(q);if(!p)return null;const r=distinct(records.filter(r=>r.scene===q.scene&&r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence&&r.motor===q.motor&&r.cue===q.cue));const probabilities=outcomes.map(k=>(1+r.filter(x=>x.effect===k).length)/(outcomes.length+r.length));return {...p.baseline,cueMotor:{probabilities,count:r.length,events:r.map(r=>r.event)},hierarchical:p.consolidated};}};
 const history=j.decisions.filter(d=>d.actor===m.view.actor&&d.epoch===m.view.epoch&&d.t<m.t).slice(-512),entry={...m,body:b.body,lifecycle:b.lifecycle},a0=opportunity(entry,baseline,t,history),z=opportunity(entry,merged,t,history);
 inc(counts,'recent:'+a0.reason);inc(counts,'archive:'+z.reason);
 if(a0.reason!==z.reason||a0.index!==z.index){differences.push({actor:m.view.actor,t:m.t,base:m.actual,recent:a0,archive:z,archivedContrast:[...z.conflict?.specific??[],...z.conflict?.other??[]].some(r=>r.archived===true)});inc(counts,'difference');}
}
const out={checks,counts,differences};fs.writeFileSync('archive-curiosity-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
