import fs from 'node:fs';import a from 'node:assert/strict';import {outcomes,attest} from './fresh/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const panel=read('habitat-panel.json'),out={sites:[],checks:0};
for(let i=0;i<panel.length;i++){
 const path='fresh/habitat-admission-withheld-'+i+'.json';if(!fs.existsSync(path)){out.sites.push({i,status:'pending'});continue;}
 const j=read(path),counts={},metrics={},errors=[],observed=[],anticipation=[];
 const paid=(actor,accept)=>j.contacts.filter(c=>c.actorId===actor&&accept(c)&&['grasp','pull','strike'].includes(c.request.type)&&c.dispatch.admitted&&!c.dispatch.threw&&c.completion.result.durationSeconds>0&&c.liveEvent?.details?.result?.handling?.activeActionSeconds===c.completion.result.durationSeconds&&c.liveExperiment?.actionId===c.completion.eventId);
 const status=(q,actual)=>q===null?'abstained':q===actual?'correct':'wrong';
 for(const r of j.radialFull){inc(counts,'full-observed');const cs=paid(r.peer,c=>c.t>=r.begin&&c.t<r.t&&c.endTick<=r.t);if(cs.length!==1){inc(counts,'full-unqualified');continue;}const truth=cs[0].request.type;for(const mode of ['all','directed']){const s=status(r[mode].calibrated.label,truth);inc(counts,'full:'+mode+':'+s);if(s==='wrong')errors.push({kind:'full',mode,r,truth});}out.checks++;}
 const episodes=Object.groupBy(j.radialPrefix,r=>r.actor+':'+r.peer+':'+r.begin);
 for(const rs of Object.values(episodes)){
  inc(counts,'prefix-episode');const sorted=[...rs].sort((a,b)=>a.t-b.t),first=sorted[0],last=sorted.at(-1),cs=paid(first.peer,c=>c.t>=first.begin&&c.t<first.observedFirst&&c.endTick>last.t);
  if(cs.length!==1){inc(counts,'prefix-unqualified');continue;}
  const truth=cs[0].request.type;
  for(const mode of ['all','directed']){
   for(const r of sorted){const s=status(r[mode].label,truth);inc(counts,'prefix:'+mode+':'+s);if(s==='wrong')errors.push({kind:'prefix',mode,r,truth});}
   const choice=sorted.find(r=>r[mode].label),s=status(choice?.[mode].label??null,truth);inc(counts,'first-prefix:'+mode+':'+s);
  }out.checks++;
 }
 const score=(k,p,y)=>{const z=metrics[k]??={n:0,brier:0};z.n++;z.brier+=p.reduce((s,x,i)=>s+(x-(i===y?1:0))**2,0)/p.length;};
 for(const r of j.socialPredictions){
  inc(counts,'anticipation');const cs=paid(r.peer,c=>c.t<r.t&&c.endTick>r.t);if(cs.length!==1){inc(counts,'anticipation-unqualified');continue;}
  const c=cs[0],p=r.prediction,truth=attest(c.actorId,c),covered=p.candidates?.some(x=>x.target===c.request.targetId)??false;inc(counts,covered?'candidate-covered':'candidate-missed');
  if(!truth){inc(counts,'outcome-unqualified');continue;}
  if(covered&&p.hierarchical){const y=outcomes.indexOf(truth.effect);a(y>=0);out.checks++;for(const k of ['uniform','general','hierarchical'])score(k,p[k],y);const s=status(p.tentative,truth.effect);inc(counts,'outcome:'+s);
   anticipation.push({actor:r.actor,peer:r.peer,t:r.t,motor:p.motor,candidates:p.candidates.map(c=>c.target),tentative:p.tentative,actual:truth.effect,actualMotor:c.request.type,target:c.request.targetId,status:s});}
  else if(p.tentative)inc(counts,'tentative-without-coverage');
 }
 for(const z of Object.values(metrics))z.brier/=z.n;
 for(const r of j.socialObserved){const cs=paid(r.peer,c=>c.t<r.queryT&&c.endTick>r.queryT),truth=cs.length===1?attest(r.peer,cs[0]):null;
  const corroborated=truth?.effect==='custody-acquired'&&truth.target===r.source;inc(counts,corroborated?'observed-corroborated':'observed-origin-unqualified');if(r.contradiction)inc(counts,'observed-contradiction');observed.push({r,corroborated,truth:truth??null});}
 out.sites.push({i,counts,metrics,errors,anticipation,observed});
}
fs.writeFileSync('habitat-social-validation-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks:out.checks,sites:out.sites.map(s=>({...s,errors:s.errors?.length,anticipation:s.anticipation?.length,observed:s.observed?.length}))},null,2));
