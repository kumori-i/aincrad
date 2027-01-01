import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './fresh/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const plan=read('fresh-causal-selection.json'),g=plan.selected;let checks=0;
if(!g){console.log('No preregistered opportunity');process.exit(0);}
const s=read('fresh/fresh-unified-shadow-'+g.site+'.json'),j=read('fresh/fresh-selected-active-'+g.site+'.json'),social=['peer-motion','peer-inquiry'].includes(g.kind);
const w=social?read('fresh/fresh-peer-withheld-'+g.site+'.json'):null;
for(const r of [j,...(w?[w]:[])]){a.equal(r.seconds,plan.horizon);a.deepEqual(r.site,s.site);a.equal(r.proofDiagnostics.length,0);checks+=3;}
const {actor,t,kind}=g,all=r=>[...r.proposals.filter(q=>q.selected===q.proposal.index).map(q=>({t:q.t,actor:q.actor,kind:q.proposal.kind,record:q})),...r.agencyOffers.filter(q=>q.activation==='active').map(q=>({t:q.t,actor:q.actor,kind:'agency',record:q}))].sort((x,y)=>x.t-y.t);
const offered=all(j);
a(offered.length>0);a.equal(offered[0].t,t);a.equal(offered[0].actor,actor);a(offered.every(x=>x.kind===kind));if(w)a.equal(all(w).length,0);checks+=w?5:4;
const z=offered[0].record,p=kind==='agency'?z.offer:z.proposal;
a.equal(hash(p),g.evidenceHash);a.deepEqual(z.actual,g.offer);a.deepEqual(z.base.action,g.base);checks+=3;
const filter=x=>(x.endTick??x.t??x.observedAt)<t;
const prefix={};
for(const f of ['decisions','rows','frames','menus','forecasts','chainReceipts','agencyOnsets','contacts','bodySamples','hypotheses','stateHypotheses','accepted','appraisalEvents','expressionObservations','socialPredictions','archiveForecasts']){
 const prior=s[f].filter(filter);a.deepEqual(j[f].filter(filter),prior,f+' active prior');checks++;
 if(w){a.deepEqual(w[f].filter(filter),prior,f+' withheld prior');checks++;}
 prefix[f]=hash(prior);
}
const action=r=>r.decisions.find(d=>d.actor===actor&&d.t===t)?.action;
a.deepEqual(action(s),g.base);a.deepEqual(action(j),g.offer);checks+=2;if(w){a.deepEqual(action(w),g.base);checks++;}
function atGate(r,expect){
 const c=r.contacts.find(c=>c.actorId===actor&&c.t===t);
 if(c){a.deepEqual(c.request,expect);checks++;const p=attest(actor,c);return {effect:p?.effect??'unknown',proof:p??null,paid:c.completion.result.durationSeconds,code:c.completion.result.code,completion:c.completion,endTick:c.endTick};}
 const m=r.moves.find(m=>m.entry.view.actor===actor&&m.entry.t===t);
 if(m)return {effect:'movement',outcome:m.outcome};
 return {effect:'unknown',reason:'no-exact-completed-contact'};
}
const first={ordinary:atGate(s,g.base),active:atGate(j,g.offer),...(w?{withheld:atGate(w,g.base)}:{})};
function later(r){
 return r.contacts.filter(c=>c.actorId===actor&&c.t>=t&&c.endTick<=plan.horizon*60).map(c=>({t:c.t,end:c.endTick,target:c.request.targetId,motor:c.request.type,proof:attest(actor,c)})).filter(x=>x.proof);
}
const history=Object.fromEntries([['ordinary',s],['active',j],...(w?[['withheld',w]]:[])].map(([k,r])=>[k,later(r)]));
const out={plan,checks,first,gate:z,prefix,activeOffers:offered.map(({t,actor,kind,record})=>({t,actor,kind,actual:record.actual})),history,actualHorizon:plan.horizon,noDefaultChange:true};
fs.writeFileSync('fresh-selected-causal-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({selected:g,checks,first:Object.fromEntries(Object.entries(first).map(([k,v])=>[k,{effect:v.effect,paid:v.paid,code:v.code,outcome:v.outcome}])),activeOffers:offered.length},null,2));
