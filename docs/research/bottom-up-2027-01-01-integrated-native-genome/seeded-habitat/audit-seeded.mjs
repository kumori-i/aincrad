import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './fresh/native-prediction-port.mjs';import {attestMotionCustody} from './fresh/native-motion-custody.mjs';import {cue,distance} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k)=>o[k]=(o[k]??0)+1,key=x=>JSON.stringify(x);
const panel=read('seeded-panel.json'),identities=read('seeded-animal-identities.json'),result={checks:0,sites:[]};
const contactMotor=new Set(['inspect_object','strike','pull','grasp','catch']);
for(let i=0;i<panel.length;i++){
 const path='fresh/seeded-admission-withheld-'+i+'.json';if(!fs.existsSync(path)){result.sites.push({i,status:'pending'});continue;}
 const animals=new Map(identities[panel[i].ecologySeed].map(x=>[x.id,x]));
 const j=read(path),counts={},examples=[],ownAnimals=new Set(),motions={},forecasts={};
 a.deepEqual(j.site,panel[i]);a.equal(j.seconds,480);a.equal(j.proofDiagnostics.length,0);result.checks+=3;
 for(const p of j.proposals){a.equal(p.selected,0);a.deepEqual(p.actual,p.base.action);inc(counts,'optional:'+p.proposal.kind);if(p.proposal.kind==='admission-reuse'){const r=j.admissionAccepted.find(z=>z.actor===p.actor&&z.t===p.t);inc(counts,'admission-gate-ordinary:'+(r?.effect??'unknown'));}result.checks+=2;}
 for(const a0 of j.agencyOffers){a.deepEqual(a0.actual,a0.base.action);result.checks++;}
 const byMenu=new Map(),rows=new Map();
 for(const x of j.rows){const k=x.actorId+':'+x.t;if(!rows.has(k))rows.set(k,[]);rows.get(k).push(x.row);}
 function known(o){return o&&animals.get(o.id)?.cue===cue(o);}
 for(const m of j.menus){
  inc(counts,'menus');const observed=m.view.objects.filter(known);
  if(observed.length){inc(counts,'animal-visible-menu');for(const o of observed){ownAnimals.add(m.view.actor+':'+o.id);inc(motions,o.motion);}}
  if(observed.some(o=>distance(o.position,m.view.position)<=80))inc(counts,'animal-within-reach-menu');
  const candidates=m.trace.choices.filter(x=>contactMotor.has(x.action.type)&&observed.some(o=>o.id===x.action.targetId));if(candidates.length)inc(counts,'animal-contact-option-menu');
  const selected=observed.find(o=>o.id===m.actual.targetId);
  if(selected&&contactMotor.has(m.actual.type)){
   inc(counts,'selected-animal-contact');inc(counts,'animal-motor:'+m.actual.type);
   const r=rows.get(m.view.actor+':'+m.t)??[],d=r.find(x=>x.kind==='dispatch-return'),completion=r.find(x=>x.kind==='completion');
   const admission=j.admissionAccepted.find(x=>x.actor===m.view.actor&&x.t===m.t);
   const c=j.contacts.find(x=>x.actorId===m.view.actor&&x.t===m.t),proof=c&&attest(m.view.actor,c);
   const example={actor:m.view.actor,t:m.t,action:m.actual,cue:cue(selected),motion:selected.motion,admission:admission?.effect??(d?.admitted?'admitted':'unqualified'),code:c?.completion.result.code??completion?.result.code??d?.result.code??null,physical:proof?.effect??'unknown'};
   examples.push(example);inc(counts,'animal-admission:'+example.admission);inc(counts,'animal-physical:'+example.physical);
  }
 }
 for(const r of j.admissionAccepted)inc(counts,'admission:'+r.effect);
 for(const r of j.appraisalEvents)inc(counts,'appraisal:'+r.channel);for(const r of j.chainReceipts)inc(counts,'body:'+r.record.effect);for(const z of j.socialObserved)inc(counts,z.contradiction?'observed-social-contradiction':'observed-social-custody');
 for(const c of j.contacts)inc(counts,'physical:'+(attest(c.actorId,c)?.effect??'unknown'));
 for(const p of j.motionReceipts){
  const c=j.contacts.find(c=>key(c.completion.token)===key(p.token));a(c);a.deepEqual(attestMotionCustody(p.actor,c,p.samples),p.proof);result.checks+=2;
  inc(counts,'motion-proof:'+(p.proof.ok?p.proof.effect:p.proof.reason));if(p.proof.ok&&!attest(p.actor,c))inc(counts,'motion-proof-old-unknown');
 }
 const forms=new Set(j.menus.flatMap(m=>m.view.objects.map(o=>JSON.stringify([o.appearance.shape,o.appearance.texture])))),paidForms=new Set(j.contacts.map(c=>c.start.objects.find(o=>o.id===c.request.targetId)).filter(Boolean).map(o=>JSON.stringify([o.appearance.shape,o.appearance.texture]))),qualifiedForms=new Set(j.contacts.filter(c=>attest(c.actorId,c)).map(c=>c.start.objects.find(o=>o.id===c.request.targetId)).filter(Boolean).map(o=>JSON.stringify([o.appearance.shape,o.appearance.texture])));
 const routes=j.moves.reduce((x,m)=>(inc(x,m.outcome?.reason??'unknown'),x),{});
 const final=j.bodySamples.filter(x=>x.t===480*60).map(x=>({actor:x.actor,epoch:x.epoch,lifecycle:x.lifecycle,body:x.body,position:x.position}));
 result.sites.push({i,status:'observed',forms:[...forms].sort(),paidForms:[...paidForms].sort(),qualifiedForms:[...qualifiedForms].sort(),routes,final,decisions:j.decisions.length,contacts:j.contacts.length,counts,distinctActorAnimalObservations:ownAnimals.size,animalMotionCounts:motions,examples,admissionStats:j.admissionStats});
}
fs.writeFileSync('seeded-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,sites:result.sites.map(s=>({...s,examples:s.examples?.slice(0,6)}))},null,2));
