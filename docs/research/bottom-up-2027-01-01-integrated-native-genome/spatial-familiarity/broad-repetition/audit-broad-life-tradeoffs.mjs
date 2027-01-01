// Descriptive matched whole-life summaries. These divergent trajectories
// are not interchangeable causal episodes, and body state is not a reward.
import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';
const ds=process.argv.slice(3).map(f=>JSON.parse(fs.readFileSync(f)));
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const counts=xs=>{const o={};for(const x of xs)o[x]=(o[x]??0)+1;return o;},key=JSON.stringify;
eq(ds.length,3);eq(ds.map(x=>x.noveltyArm),['multi','single','withheld']);for(const d of ds){eq(d.site,ds[0].site);eq(d.plannedSeconds,1800);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);}
const sameHorizon=Math.min(...ds.map(d=>d.seconds));
const bodyFields=['health','condition','availableEnergyKcal','storedEnergyKcal','waterDeficitMl','stamina','fatigue','sleepPressure','hoursSinceMeal'];
const summaries=ds.map(d=>({arm:d.noveltyArm,trajectorySeconds:d.seconds,comparisonHorizon:sameHorizon,agents:d.final.map(n=>{
 const actor=n.id,body=d.bodySamples.filter(x=>x.actor===actor&&x.t/60<=sameHorizon+1e-6),contacts=d.contacts.filter(x=>x.actorId===actor&&x.endTick/60<=sameHorizon+1e-6);
 const indexed=new Set(),paid=contacts.filter(c=>{ok(Number.isFinite(c.completion.result.durationSeconds),'contact duration');const id=key([c.completion.token,c.completion.eventId]);ok(!indexed.has(id));indexed.add(id);return c.completion.result.durationSeconds>0;});
 const learned=paid.map(c=>({c,own:attest(actor,c),typed:classifyTypedOutcome(actor,c)})).filter(x=>x.own&&x.typed?.ok);
 const effectCounts=counts(learned.map(x=>x.typed.effect));
 const objectEffects=new Set(learned.map(x=>key([x.own.target,x.typed.effect])));
 const ownFeedback=d.authenticBodyFeedback.filter(f=>f.actor===actor&&f.t/60<=sameHorizon+1e-6&&f.authentic===true);
 const bodyOutcomeCounts=counts(ownFeedback.map(f=>f.feedback.effect));
 const bodySummary={};
 for(const k of bodyFields){const values=body.map(x=>x.physiology[k]);ok(values.every(Number.isFinite),k);if(values.length)bodySummary[k]={min:Math.min(...values),max:Math.max(...values),lastAtCommonSample:values.at(-1)};}
 const feedbackIds=new Set();for(const f of ownFeedback){const k=key([f.epoch,f.feedback.id]);ok(!feedbackIds.has(k));feedbackIds.add(k);ok(Number.isFinite(f.feedback.at));}
 return {actor,samples:body.length,lastSampleAt:body.at(-1)?.t/60??null,states:counts(body.map(b=>b.body.overall)),hunger:counts(body.map(b=>b.body.hunger)),thirst:counts(body.map(b=>b.body.thirst)),thermal:counts(body.map(b=>b.body.thermal)),body:bodySummary,contacts:contacts.length,paidContacts:paid.length,physicalContactSeconds:paid.reduce((s,c)=>s+c.completion.result.durationSeconds,0),verifiedTypedContactOutcomes:learned.length,effectCounts,distinctObjectEffects:objectEffects.size,authenticBodyFeedback:ownFeedback.length,bodyOutcomeCounts,optionalInquiryChoices:d.noveltyDecisions.filter(g=>g.actor===actor&&g.t/60<=sameHorizon&&g.activate).length};
})}));
const result={checks,seed:ds[0].site.ecologySeed,commonHorizon:sameHorizon,scope:'descriptive actual sampled body states and separately attested own physical events; no learned policy causal claim across divergent lifetimes',summaries};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({checks,seed:result.seed,commonHorizon:sameHorizon,arms:summaries.map(s=>({arm:s.arm,agents:s.agents.map(a=>({actor:a.actor,samples:a.samples,states:a.states,paidContacts:a.paidContacts,distinctObjectEffects:a.distinctObjectEffects,bodyOutcomeCounts:a.bodyOutcomeCounts,choices:a.optionalInquiryChoices}))}))}));
