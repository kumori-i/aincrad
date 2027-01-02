// Separate visibility-boundary audit. Unknown preceding/following
// handling observations are not treated as proof of an observed onset
// or end. No retuning or preference activation.
import fs from 'node:fs';import a from 'node:assert/strict';
const inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const ok=x=>{a.ok(x);checks++};const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),counts={},rows=[];
 const rs=new Map();for(const x of d.rows){const k=JSON.stringify(x.row.token);if(!rs.has(k))rs.set(k,[]);rs.get(k).push(x);}
 const paid=[...rs.values()].flatMap(xs=>{const r=xs.find(x=>x.row.kind==='request'),z=xs.find(x=>x.row.kind==='dispatch-return'),e=xs.find(x=>x.row.kind==='completion');return r&&z?.row.admitted&&!z.row.threw&&e?.row.result.durationSeconds>0?[{actor:r.actorId,start:r.t,end:e.t,motor:z.row.normalizedRequest.type,target:z.row.normalizedRequest.targetId}]:[];});
 for(const p of d.heldGestureLive)for(const q of p.queries){
  const prev=d.heldHandlingFrames.find(x=>x.actor===q.actor&&x.t===q.start-15),next=d.heldHandlingFrames.find(x=>x.actor===q.actor&&x.t===q.end+15);ok(prev&&next);
  const strict=prev.peer.visibility==='still'&&next.peer.visibility==='still';inc(counts,strict?'explicit-still-boundaries':'unknown-boundary');
  const r=paid.filter(x=>x.actor===q.peer&&x.target===q.target&&x.start<q.start&&x.end>q.end&&q.start-x.start<=15&&x.end-q.end<=15);
  if(r.length!==1){inc(counts,strict?'strict-partial-or-ambiguous-truth':'unknown-partial-or-ambiguous-truth');continue;}
  const k=strict?'strict-':'unknown-',accepted=q.prediction.reason==='tentative-own-pattern-match';
  inc(counts,k+(accepted?(q.prediction.motor===r[0].motor?'correct':'wrong'):'abstained'));
  if(accepted&&q.prediction.motor==='sample')inc(counts,k+'recognized-sample');
  rows.push({observer:q.actor,peer:q.peer,start:q.start,end:q.end,strict,previous:prev.peer.visibility,next:next.peer.visibility,predicted:q.prediction.motor??null,actual:r[0].motor});
 }
 out.push({seed:d.site.ecologySeed,counts,rows});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,counts:x.counts}))}));
