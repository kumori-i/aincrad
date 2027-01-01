import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest,outcomes} from './fresh/native-prediction-port.mjs';import {attestMotionCustody} from './fresh/native-motion-custody.mjs';import {cue} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1,key=x=>JSON.stringify(x);
const s=read('../native-mixed-opportunity/fresh/habitat-admission-withheld-1.json'),j=read('fresh/habitat-natural-life-1.json'),cutoff=480*60;
let checks=0;a.equal(j.seconds,1920);a.deepEqual(j.site,s.site);a.equal(j.proofDiagnostics.length,0);checks+=3;
const prefix={};
for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals']){
 const xs=j[f].filter(x=>(x.endTick??x.t??x.observedAt??x.q?.t)<=cutoff);a.deepEqual(xs,s[f],f);checks++;prefix[f]=hash(xs);
}
a.deepEqual(j.appraisalEvents.filter(e=>e.at<=480+1e-8),s.appraisalEvents);checks++;
for(const p of j.proposals){a.equal(p.selected,0);a.deepEqual(p.actual,p.base.action);checks+=2;}
const counts={},actorCounts={},lateMenus={},animalExamples=[],organicExamples=[],receipts=new Map(j.contacts.map(c=>[key(c.completion.token),c])),scores=[];
const label=o=>{if(!o?.appearance)return null;const a=o.appearance;return a.shape==='still furry body'?'changed-furry-body':a.shape==='irregular'&&a.color==='dark red'&&a.texture==='soft and fibrous'?'detached-organic-appearance':a.texture==='fur'?'living-furry-appearance':null;};
const rowMap=new Map();for(const x of j.rows){const k=x.actorId+':'+x.t;if(!rowMap.has(k))rowMap.set(k,[]);rowMap.get(k).push(x.row);}
for(const [k,m] of j.menus.entries()){
 if(m.t<=cutoff)continue;const ac=m.view.actor,counts0=actorCounts[ac]??={};
 inc(counts,'late-menus');inc(counts0,'late-menus');const b=j.menuBodies[k];inc(lateMenus,b.body.overall+':'+b.body.thirst+':'+b.body.hunger+':'+b.body.energy);
 if(m.trace.choices.some(c=>['move','swim','climb'].includes(c.action.type)))inc(counts,'late-locomotion-option');
 for(const type of ['living-furry-appearance','changed-furry-body','detached-organic-appearance'])if(m.view.objects.some(o=>label(o)===type))inc(counts,'visible:'+type);
 const o=m.view.objects.find(o=>o.id===m.actual.targetId),l=label(o);if(!l)continue;
 inc(counts,'selected:'+l+':'+m.actual.type);const rows=rowMap.get(ac+':'+m.t)??[],dispatch=rows.find(r=>r.kind==='dispatch-return'),contact=j.contacts.find(c=>c.actorId===ac&&c.t===m.t),proof=contact&&attest(ac,contact);
 const ex={actor:ac,t:m.t,label:l,motor:m.actual.type,target:o.id,appearance:cue(o),admission:dispatch?.admitted===true,code:contact?.completion.result.code??rows.find(r=>r.kind==='completion')?.result.code??dispatch?.result.code??null,effect:proof?.effect??'unknown'};
 if(l==='living-furry-appearance'){if(animalExamples.length<12)animalExamples.push(ex);}else organicExamples.push(ex);
}
for(const c of j.contacts.filter(c=>c.t>cutoff)){inc(counts,'late-physical:'+(attest(c.actorId,c)?.effect??'unknown'));}
for(const p of j.admissionAccepted.filter(x=>x.t>cutoff))inc(counts,'late-admission:'+p.effect);
for(const p of j.proposals.filter(x=>x.t>cutoff))inc(counts,'late-proposal:'+p.proposal.kind);
for(const p of j.motionReceipts.filter(x=>x.t>cutoff)){const c=receipts.get(key(p.token));a(c);a.deepEqual(attestMotionCustody(p.actor,c,p.samples),p.proof);checks+=2;if(p.proof.ok&&!attest(p.actor,c))inc(counts,'late-new-motion-proof');}
for(const r of j.chainReceipts.filter(x=>x.t>cutoff)){inc(counts,'late-body-effect:'+r.record.effect);if(r.record.sourceCue?.includes('dark red')||r.record.outputCue?.includes('dark red'))organicExamples.push({type:'confirmed-body-chain',record:r.record});}
for(const f of j.lifeForecasts){
 inc(counts,'history:'+f.history.reason);if(!f.prior)continue;const c=receipts.get(key(f.token)),r=c&&attest(f.actor,c);if(!r){inc(counts,'history:unknown-actual');continue;}
 const y=outcomes.indexOf(r.effect),score=p=>p.reduce((s,x,i)=>s+(x-(i===y?1:0))**2,0)/p.length;scores.push({t:f.t,actor:f.actor,baseline:score(f.current),prior:score(f.prior),effect:r.effect});checks++;
}
const summary={checks,prefixFields:Object.keys(prefix).length+1,prefixHash:hash(prefix),counts,actorCounts,lateMenus,lateDecisions:j.decisions.filter(x=>x.t>cutoff).length,lateContacts:j.contacts.filter(x=>x.t>cutoff).length,lifeTransitions:j.lifeTransitions,lifeStats:j.lifeStats,ecologySummary:j.ecologySummary,animalExamples,organicExamples,historyScores:scores,final:j.bodySamples.filter(x=>x.t===1920*60).map(x=>({actor:x.actor,epoch:x.epoch,lifecycle:x.lifecycle,body:x.body,position:x.position})),finalArchive:j.archiveStats};
fs.writeFileSync('natural-life-results.json',JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify({...summary,lateMenus:Object.keys(lateMenus).length,ecologySummary:[j.ecologySummary[0],j.ecologySummary.at(-1)],animalExamples:animalExamples.length,organicExamples:organicExamples.length,finalArchive:Object.fromEntries(Object.entries(j.archiveStats).map(([a,r])=>[a,r.stats]))},null,2));
