import fs from 'node:fs';import a from 'node:assert/strict';import {createContextAppraisal} from './fresh/context-appraisal.mjs';import {attest,outcomes} from './fresh/native-prediction-port.mjs';import {cue} from './fresh/peer-cue.mjs';import {APPRAISAL_RULES} from './fresh/functional-appraisal.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),key=x=>JSON.stringify(x),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const out={checks:0,sites:[]};const fields=['actor','session','epoch','scene'],scope=x=>Object.fromEntries(fields.map(k=>[k,x[k]]));
for(let i=0;i<4;i++){
 const j=read('fresh/fresh-unified-shadow-'+i+'.json'),counts={},qualified=[],models=new Map(),pending=new Map(),events=[],forecasts=new Map(j.forecasts.map(f=>[key(f.token),f]));
 const exact=new Map(j.contacts.flatMap(c=>{const r=attest(c.actorId,c);return r?[[key([r.actor,r.session,r.epoch,r.scene,r.event]),{c,r}]]:[]}));
 for(const e of j.appraisalEvents.filter(x=>x.channel==='predictionSurprise')){
  const z=exact.get(key([e.actor,e.session,e.epoch,e.scene,e.proof.event]));a(z);const {c,r}=z;const f=forecasts.get(key(c.completion.token));a(f);
  a.equal(r.at,e.at);a.equal(f.query.at,e.proof.predictionAt);a.equal(r.effect,e.proof.effect);a.equal(f.prediction.hierarchical.probabilities[outcomes.indexOf(r.effect)],e.proof.probability);a.equal(r.target,f.query.target);a.equal(r.cue,f.query.cue);a.equal(r.motor,f.query.motor);out.checks+=9;
  const tagged={...scope(r),target:r.target,cue:r.cue,motor:r.motor,sequence:r.sequence,event:r.event,at:r.at,probability:e.proof.probability};events.push(tagged);inc(counts,'attested-surprise');
 }
 const table=new Map();
 for(const e of events){const k=key(scope(e));if(!table.has(k))table.set(k,[]);table.get(k).push(e);}
 for(const [k,rs] of table){const sc=scope(rs[0]);models.set(k,createContextAppraisal(sc,(actor,x)=>actor===sc.actor&&pending.get(k)===x?x:null));rs.sort((a,b)=>a.at-b.at||a.sequence-b.sequence);}
 const gates=new Map(j.proposals.map(p=>[p.actor+':'+p.t,p]));
 for(const m of j.menus){
  const token=j.rows.findLast(x=>x.actorId===m.view.actor&&x.row.token.epoch===m.view.epoch&&x.t<=m.t)?.row.token;if(!token)continue;
  const sc={actor:m.view.actor,session:token.session,epoch:m.view.epoch,scene:m.view.scene},k=key(sc),mdl=models.get(k);if(!mdl)continue;
  const rs=table.get(k);
  while(rs.length&&rs[0].at<m.at){const x=rs.shift();pending.set(k,x);a(mdl.receive(x));pending.delete(k);out.checks++;}
  const p=gates.get(m.view.actor+':'+m.t),co=p?.proposal.coeligible??[],indices=[...new Set(co.map(c=>c.index))];
  const recent=j.appraisalEvents.filter(e=>key(scope(e))===k&&e.at<m.at).at(-1);
  const expected=recent?recent.after.predictionSurprise*2**(-(m.at-recent.at)/APPRAISAL_RULES.halfLives.predictionSurprise):0;
  const choices=[];
  for(const index of [...new Set([0,...indices])]){
   const c=m.trace.choices[index],action=c?.action,o=m.view.objects.find(o=>o.id===action?.targetId);if(!o||!cue(o)||!['strike','grasp','pull'].includes(action.type))continue;
   const q={...sc,target:o.id,cue:cue(o),motor:action.type,at:m.at},x=mdl.query(q);a(x);a(Math.abs(x.global-expected)<1e-12);out.checks+=2;inc(counts,'checked-context-query');
   if(x.global>0&&!x.target.count&&!x.cueOther.count)inc(counts,'global-only-no-related-context');
   if(x.target.count)inc(counts,'target-context');
   if(x.cueOther.count)inc(counts,'similar-other-context');
   choices.push({index,action,q,result:x});
  }
  if(indices.length>1)qualified.push({t:m.t,actor:m.view.actor,proposal:p.proposal.kind,coeligible:co,choices});
 }
 // Finish replay of all accepted receipts, including those after last menu.
 for(const [k,rs] of table){const mdl=models.get(k);for(const x of rs){pending.set(k,x);a(mdl.receive(x));pending.delete(k);out.checks++;}mdl.close();}
 out.sites.push({i,counts,qualified});
}
fs.writeFileSync('context-appraisal-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks:out.checks,sites:out.sites.map(s=>({...s,qualified:s.qualified.map(q=>({t:q.t,actor:q.actor,proposal:q.proposal,choices:q.choices.map(c=>({index:c.index,global:c.result.global,target:c.result.target.value,cueOther:c.result.cueOther.value,targetMotor:c.result.targetMotor.value,cueMotorOther:c.result.cueMotorOther.value}))}))}))},null,2));
