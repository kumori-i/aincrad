// Read-only first-person, chronological prediction of actual detachment
// appearance. Compare coarse object cue against additionally observed
// attached-component detail, no engine family, nutrient, or type labels.
// Both require two distinct earlier sources; no tuning, rank, or reward.
import fs from 'node:fs';import a from 'node:assert/strict';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++},inc=(o,k)=>o[k]=(o[k]??0)+1;const result=[];
function predict(earlier){const by=new Map();for(const r of earlier)by.set(r.source,r);const counts=new Map();for(const r of by.values())counts.set(r.output,(counts.get(r.output)??0)+1);const sorted=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));return {distinct:by.size,alternatives:sorted,prediction:by.size>=2&&sorted[0][1]>(sorted[1]?.[1]??0)?sorted[0][0]:null};}
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f));eq(d.proofDiagnostics.length,0);const actors=[];
 for(const actor of d.final.map(n=>n.id)){
  const rs=[],rejected={},counts={},examples=[],coarseGroups=new Map();
  for(const c of d.contacts.filter(c=>c.actorId===actor&&['pull','strike'].includes(c.request.type)).sort((a,b)=>a.endTick-b.endTick)){
   if(c.completion?.result?.code!=='piece_detached')continue;const p=classifyTypedOutcome(actor,c);if(!p.ok||p.effect!=='material-detached'){inc(rejected,p.reason??'other');continue;}
   const source=p.evidence.sourceBefore,output=p.evidence.successor,k=cue(source),o=cue(output);ok(k&&o&&source.id===c.request.targetId&&source.id!==output.id);eq(p.eventId,c.completion.eventId);
   const rec={actor,scope:[p.token.session,p.token.epoch,source.scene],source:source.id,event:p.eventId,start:p.clock.startedAt,end:p.clock.endedAt,motor:p.request.type,base:k,detail:typeof source.appearance.details==='string'?source.appearance.details:null,output:o};
   const earlier=rs.filter(r=>r.end<rec.start&&JSON.stringify(r.scope)===JSON.stringify(rec.scope)&&r.source!==rec.source&&r.motor===rec.motor&&r.base===rec.base),base=predict(earlier),aug=predict(earlier.filter(r=>r.detail===rec.detail));
   inc(counts,'verified-detachment');if(rec.detail!==null)inc(counts,'observed-component-detail');
   const label=x=>x.prediction===null?'abstain':x.prediction===rec.output?'correct':'wrong';inc(counts,'coarse-'+label(base));inc(counts,'detail-'+label(aug));if(base.prediction!==aug.prediction){inc(counts,'different-prediction');examples.push({rec,base,aug,earlier:earlier.map(r=>({source:r.source,event:r.event,detail:r.detail,output:r.output}))});}
   const g=JSON.stringify([rec.base,rec.motor]);if(!coarseGroups.has(g))coarseGroups.set(g,[]);coarseGroups.get(g).push(rec);rs.push(rec);
  }
  const collisions=[...coarseGroups].map(([key,records])=>({key,distinctSources:new Set(records.map(r=>r.source)).size,distinctOutputCues:new Set(records.map(r=>r.output)).size,distinctDetails:new Set(records.map(r=>r.detail)).size})).filter(x=>x.distinctOutputCues>1);
  const body=d.bodySamples.filter(b=>b.actor===actor),bodyCounts={};for(const b of body){for(const k of ['energy','hunger','thirst','thermal','overall'])inc(bodyCounts,k+':'+b.body[k]);}actors.push({actor,counts,rejected,collisions,examples,bodySampleCount:body.length,bodyCounts});
 }
 result.push({seed:d.site.ecologySeed,arm:d.phenotypeArm,actors});
}
const proof={checks,authority:false,analysisOnly:true,out:result};fs.writeFileSync(process.argv[2],JSON.stringify(proof,null,2)+'\n');console.log(JSON.stringify({checks,out:result.map(x=>({seed:x.seed,arm:x.arm,actors:x.actors.map(a=>({actor:a.actor,counts:a.counts,rejected:a.rejected,collisions:a.collisions.length,bodySampleCount:a.bodySampleCount,depleted:a.bodyCounts['energy:depleted']??0,urgent:a.bodyCounts['overall:urgent']??0}))}))}));
