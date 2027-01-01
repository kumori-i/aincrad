import fs from 'node:fs';import a from 'node:assert/strict';
import {createGeneralSpecificPredictor} from '../native-integrated-genome/fresh/general-specific.mjs';
import {attest,outcomes} from '../native-integrated-genome/fresh/native-prediction-port.mjs';
import {peerInquiry} from '../native-integrated-genome/fresh/peer-inquiry.mjs';
import {peerAttention} from '../native-integrated-genome/fresh/peer-attention.mjs';
import {bodyAllows,cue} from '../native-integrated-genome/fresh/peer-cue.mjs';
import {PEER_CUSTODY_RULES as R} from '../native-integrated-genome/fresh/peer-custody-memory.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k)=>o[k]=(o[k]??0)+1,positive=r=>['material-detached','custody-acquired'].includes(r.effect);
const result={checks:0,sites:[]};
for(let i=0;i<4;i++){
 const j=read('../native-integrated-genome/fresh/fresh-unified-shadow-'+i+'.json'),counts={},gates=[],seen=[],models=new Map();
 const contacts=new Map(),proposals=new Map(j.proposals.map(p=>[p.actor+':'+p.t,p]));
 const sessionByActor=new Map(j.rows.map(x=>[x.actorId,x.row.token.session]));
 for(const [actor,session] of sessionByActor){
  const own=j.contacts.filter(c=>c.actorId===actor).sort((a,b)=>a.endTick-b.endTick);
  contacts.set(actor,own);models.set(actor,createGeneralSpecificPredictor(actor,session,0,outcomes,attest));
 }
 for(const [k,m] of j.menus.entries()){
  const actor=m.view.actor,session=sessionByActor.get(actor),model=models.get(actor),t=m.t,at=m.at,scope={actor,session,epoch:m.view.epoch},b=j.menuBodies[k];
  a.equal(scope.epoch,0);a.equal(b.t,t);a.equal(b.actor,actor);result.checks+=3;
  const rs=contacts.get(actor);while(rs.length&&rs[0].endTick<t)model.receive(rs.shift());
  const own=model.inspect(),p=proposals.get(actor+':'+t);
  if(p){a.deepEqual(own,p.priorOutcomes);result.checks++;}
  const entry={...m,body:b.body,lifecycle:b.lifecycle};
  const attempts=j.decisions.filter(d=>d.actor===actor&&d.epoch===scope.epoch&&d.t<t).slice(-512);
  const within=h=>h.observer===actor&&h.epoch===scope.epoch&&h.scene===m.view.scene&&h.t<t&&t-h.t<=R.ttlTicks&&h.at<at;
  const immediate=j.stateHypotheses.filter(within).slice(-R.limit);
  const newVisible=j.socialObserved.filter(r=>r.actor===actor&&r.session===session&&r.epoch===scope.epoch&&r.scene===m.view.scene&&r.peer!==actor&&r.effect==='custody-observed'&&r.provenance==='tentative-observation'&&r.uncertain===true).map(r=>({reason:'visible-custody-transition',observer:r.actor,peer:r.peer,epoch:r.epoch,scene:r.scene,t:r.t,at:r.at,source:r.source,cue:r.cue,effect:'custody-observed',provenance:'tentative-observation',motor:null})).filter(within);
  const added=newVisible.filter(h=>!immediate.some(q=>q.source===h.source&&q.peer===h.peer));
  const merged=[...immediate,...added].sort((a,b)=>a.t-b.t).slice(-R.limit);
  const baselineAction=m.trace.choices[0]?.action,target=m.view.objects.find(o=>o.id===baselineAction?.targetId);
  inc(counts,'menus');if(immediate.length)inc(counts,'immediate-visible-memory');if(added.length)inc(counts,'additional-delayed-visible-memory');
  const preserve=target&&own.some(r=>r.scene===m.view.scene&&r.at<at&&r.cue===cue(target)&&r.motor===baselineAction.type&&positive(r));
  if(!bodyAllows(entry.body,entry.lifecycle)||!m.actualMatch||m.need!=='understanding'||preserve){inc(counts,'lifetime-priority-or-proven-success');continue;}
  for(const [id,fn] of [['inquiry',peerInquiry],['attention',peerAttention]]){
   const base=fn(entry,model,scope,attempts,immediate),extended=fn(entry,model,scope,attempts,merged);
   inc(counts,'ordinary:'+id+':'+base.reason);inc(counts,'extended:'+id+':'+extended.reason);
   if(base.reason==='eligible')seen.push({id,t,actor,base});
   if(extended.reason==='eligible'&&base.reason!=='eligible')gates.push({id,t,actor,base:baselineAction,offer:extended.choice?.action,extended,alreadyArbitrated:p?.proposal.kind??null,earlierOutcomeCount:own.length});
  }
 }
 for(const m of models.values())m.close();
 result.sites.push({i,counts,ordinaryEligible:seen,extendedOnly:gates});
}
fs.writeFileSync('delayed-opportunities-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks:result.checks,sites:result.sites.map(s=>({...s,ordinaryEligible:s.ordinaryEligible.length,extendedOnly:s.extendedOnly.map(q=>({id:q.id,t:q.t,actor:q.actor,base:q.base,offer:q.offer,alreadyArbitrated:q.alreadyArbitrated}))}))},null,2));
