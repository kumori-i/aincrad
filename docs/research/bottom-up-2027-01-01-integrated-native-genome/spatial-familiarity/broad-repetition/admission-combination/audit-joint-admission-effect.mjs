// Diagnose whether admission-only ranking conflicts with the actor's own
// separately learned actual physical effects. This is not an active
// ranking rule. No human labels, food reward or new action supplied.
import fs from 'node:fs';import a from 'node:assert/strict';import {createNativeAdmission,attestAdmission,visible} from './native-admission-port.mjs';import {attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';
const key=JSON.stringify,same=(x,y)=>key(x)===key(y);let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const out=[];for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);
 const menus=new Map(d.menus.map(x=>[key([x.view.actor,x.t]),x])),body=new Map(d.menuBodies.map(x=>[key([x.actor,x.t]),x])),rows=new Map(),reqs=new Map(),contacts=new Map();
 for(const r of d.rows){const k=key([r.actorId,r.row.token]);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(r.row);if(r.row.kind==='request')reqs.set(key([r.actorId,r.t]),r.row);}
 for(const c of d.contacts)contacts.set(key([c.actorId,c.completion.token.session,c.completion.token.epoch,c.completion.eventId]),c);
 const evaluated=[];
 for(const p of d.proposals.filter(x=>x.proposal.kind==='admission-reuse'&&x.at<720)){
  const s={...p.scope,scene:p.scene},g=p.proposal,menu=menus.get(key([p.actor,p.t]));ok(menu);const actual=menu.actual;
  const model=createNativeAdmission(s);
  for(const r of d.admissionAccepted.filter(x=>x.actor===s.actor&&x.session===s.session&&x.epoch===s.epoch&&x.scene===s.scene&&x.t<p.t)){
   const {t,...record}=r,m=menus.get(key([r.actor,t])),b=body.get(key([r.actor,t])),req=reqs.get(key([r.actor,t]));ok(m&&b&&req);const e={...m,body:b.body,lifecycle:b.lifecycle},rs=rows.get(key([r.actor,req.token]));eq(attestAdmission(s,e,rs),record);eq(model.receive(e,rs),record);
  }
  const k=g.baseAdmission.evidence[0].cue,source=p.base.action.targetId,q=motor=>({...s,target:source,cue:k,motion:'still',motor,at:p.at,sequence:Number.MAX_SAFE_INTEGER});
  eq(model.predict(q(g.choice.action.type)),g.admission);
  const options=[];
  for(let i=1;i<menu.trace.choices.length;i++){
   const z=menu.trace.choices[i],act=z.action,gap=p.base.score-z.score;if(i===menu.trace.sequence||i===menu.trace.freeHand||act.targetId!==source||act.type===p.base.action.type||!(gap>0&&gap<1.5)||!visible(menu,act))continue;
   const admission=model.predict(q(act.type));if(!(admission?.admitted>0))continue;
   // Only later-than earlier actual own paid typed outcomes; use latest
   // outcome per personally attempted distinct source, never current source.
   const own=p.priorOutcomes.filter(r=>r.actor===s.actor&&r.session===s.session&&r.epoch===s.epoch&&r.scene===s.scene&&r.motor===act.type&&r.cue===k&&r.at<p.at&&r.target!==source);
   const distinct=new Map();for(const r of own){const c=contacts.get(key([r.actor,r.session,r.epoch,r.event])),proof=c?attest(r.actor,c):null,typed=c?classifyTypedOutcome(r.actor,c):null;ok(proof&&typed?.ok);eq(proof.target,r.target);eq(proof.cue,r.cue);eq(proof.motor,r.motor);eq(proof.at,r.at);eq(typed.effect,r.effect);if(!distinct.has(r.target)||distinct.get(r.target).at<r.at)distinct.set(r.target,r);}
   const evidence=[...distinct.values()],positive=evidence.filter(r=>['custody-acquired','material-detached'].includes(r.effect)),negative=evidence.filter(r=>r.effect==='observed-nondetachment');
   options.push({i,action:act,gap,admissions:admission.admitted,positive:positive.length,negative:negative.length,distinct:evidence.length});
  }
  const selected=options.find(x=>x.i===g.index);ok(selected);eq(selected.action,g.choice.action);
  const conflicted=selected.negative>=2&&selected.positive===0&&selected.negative===selected.distinct;
  const alternatives=options.filter(x=>x.i!==selected.i&&x.positive>=2&&x.negative===0&&x.positive===x.distinct);
  const reason=conflicted&&alternatives.length?'separate-effects-strict-dominance':'no-strict-own-effect-conflict';
  evaluated.push({actor:p.actor,t:p.t,at:p.at,source,actual,selected,options,reason,alternatives});
 }
 out.push({seed:d.site.ecologySeed,seconds:d.plannedSeconds,proposals:evaluated.length,conflicts:evaluated.filter(x=>x.reason==='separate-effects-strict-dominance').length,evaluated});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');console.log(JSON.stringify(out.map(x=>({...x,evaluated:x.evaluated.filter(q=>q.reason==='separate-effects-strict-dominance')}))));
