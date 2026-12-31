import fs from 'node:fs';import a from 'node:assert/strict';
import {createConsolidatingPredictor} from './consolidating-predictor.mjs';
import {outcomes,attest} from '../native-local-contact/native/native-prediction-port.mjs';
import {custodyOpportunity} from '../native-local-contact/native/custody-opportunity.mjs';
import {detachReuse} from '../native-local-contact/native/lifetime-learner.mjs';
import {bodyAllows,cue} from '../native-local-contact/native/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const j=read('../native-local-contact/holdout/unified-unified-shadow-1.json'),contacts=[...j.contacts].sort((a,b)=>a.endTick-b.endTick||a.completion.eventId-b.completion.eventId),models=new Map(),counts={},differences=[];let i=0,checks=0;
const get=s=>{const k=JSON.stringify([s.actor,s.session,s.epoch]);if(!models.has(k))models.set(k,createConsolidatingPredictor(s.actor,s.session,s.epoch,outcomes,attest));return models.get(k);};
const positive=r=>r.effect==='custody-acquired'||r.effect==='material-detached';
function choose(entry,records,history){
 const b=entry.trace.choices?.[0],v=entry.view;
 if(!b||entry.trace.selected!==0||entry.trace.sequence===0||entry.trace.freeHand===0||!bodyAllows(entry.body,entry.lifecycle))return {reason:'priority'};
 const target=v.objects.find(o=>o.id===b.action.targetId);
 if(target&&records.some(r=>r.cue===cue(target)&&r.motor===b.action.type&&positive(r)))return {reason:'preserve-known-success'};
 const typed=records.map(r=>({...r,verb:r.motor,kind:positive(r)?'change':'unchanged'}));
 const cs=[['custody',custodyOpportunity(entry,typed,history)],['detach',detachReuse(entry,records,history)]].filter(([k,x])=>x?.reason==='eligible');
 if(!cs.length)return {reason:'no-reuse'};
 cs.sort((a,b)=>a[1].gap-b[1].gap||a[1].index-b[1].index);return {reason:'eligible',mechanism:cs[0][0],...cs[0][1]};
}
for(const [k,m] of j.menus.entries()){
 while(i<contacts.length&&contacts[i].endTick<m.t){const c=contacts[i++];get(c.begin.token).receive(c);}
 const b=j.menuBodies[k];a.equal(m.t,b.t);a.equal(m.view.actor,b.actor);checks+=2;
 const t=j.rows.findLast(x=>x.actorId===m.view.actor&&x.row.token.epoch===m.view.epoch&&x.t<=m.t)?.row.token;if(!t)continue;
 const model=get(t),archive=model.inspectArchive();if(!archive.length)continue;inc(counts,'menus-after-archive');
 const earlier=model.inspect().filter(r=>r.at<m.at&&r.scene===m.view.scene),old=archive.map(([scene,target,cue,motor,sequence,event,at,effect])=>({actor:t.actor,session:t.session,epoch:t.epoch,scene,target,cue,motor,sequence,event,at,effect,archived:true})).filter(r=>r.at<m.at&&r.scene===m.view.scene),records=[...old,...earlier].sort((a,b)=>a.sequence-b.sequence);
 const history=j.decisions.filter(d=>d.actor===m.view.actor&&d.epoch===m.view.epoch&&d.t<m.t).slice(-512),entry={...m,body:b.body,lifecycle:b.lifecycle},a0=choose(entry,earlier,history),z=choose(entry,records,history);
 inc(counts,'recent:'+a0.reason);inc(counts,'archive:'+z.reason);
 if(a0.reason!==z.reason||a0.index!==z.index){differences.push({actor:m.view.actor,t:m.t,base:m.actual,recent:a0,archive:z,archiveDecisive:z.evidence?.archived===true});inc(counts,'difference');}
}
const out={checks,counts,differences};fs.writeFileSync('archive-reuse-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
