import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),cut=64800,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const fields=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries','chainEnded','intentionEvents','proposals','waterEndpoints','waterFeedback','proofDiagnostics','decisionAnchors'];
const prior=read('../native-long-life/unified-unified-shadow-0.json'),orig=read('original/unified-unified-shadow-0.json'),fix=read('consistent/unified-unified-shadow-0.json');
let checks=0;a.equal(orig.seconds,1080);a.equal(fix.seconds,1080);a.deepEqual(orig.site,prior.site);a.deepEqual(fix.site,orig.site);checks+=4;
for(const f of fields.filter(k=>k!=='decisionAnchors')){a.deepEqual(orig[f],prior[f].filter(x=>x.t<=cut),f);checks++}
a.deepEqual(orig.contacts,prior.contacts.filter(c=>c.endTick<=cut));a.deepEqual(orig.hypotheses,prior.hypotheses.filter(c=>c.q.t<=cut));checks+=2;
let i=0;while(i<Math.min(orig.decisions.length,fix.decisions.length)&&same(orig.decisions[i],fix.decisions[i]))i++;
const first=i<Math.max(orig.decisions.length,fix.decisions.length)?{i,original:orig.decisions[i]??null,consistent:fix.decisions[i]??null}:null;
if(first){for(const [label,j] of [['original',orig],['consistent',fix]]){const d=first[label];if(!d)continue;first[label+'Anchor']=j.decisionAnchors.find(x=>x.t===d.t&&x.actor===d.actor)??null;first[label+'LastDiagnostic']=j.anchorDiagnostics.filter(x=>x.actor===d.actor&&x.t<=d.t).at(-1)??null;first[label+'Completion']=j.rows.find(x=>x.actorId===d.actor&&x.t===d.t&&x.row.kind==='request')?.row.token??null;const token=first[label+'Completion'];if(token)first[label+'PaidResult']=j.rows.find(x=>x.actorId===d.actor&&x.row.kind==='completion'&&same(x.row.token,token))?.row??null;}}
const variants=[];
for(const [variant,j] of [['original',orig],['consistent',fix]]){
 a.equal(j.decisions.length,j.decisionAnchors.length);checks++;
 const diag=j.anchorDiagnostics,stats={},examples=[];for(const z of diag){const stale=z.actual!==z.qualified&&z.anchorStillObserved;inc(stats,stale?'stale':'qualified-or-missing');if(z.raw.count===0&&z.consistent.count>0){inc(stats,'no-raw-some-consistent');examples.push(z);}if(z.at>=960){inc(stats,'late-snapshots');if(z.raw.count===0&&z.consistent.count>0)inc(stats,'late-no-raw-some-consistent');}}
 const decisions={};for(const d of j.decisions){inc(decisions,d.actor+':'+d.action.type);}
 const outcomes={};for(const r of j.rows.filter(x=>x.row.kind==='completion'&&['move','swim','climb','fill_flask','drink'].includes(x.row.request?.type))){inc(outcomes,r.row.request.type+':'+r.row.result.code);}
 const actors=j.final.map(n=>({actor:n.id,position:n.position,health:n.physiology.health,waterDeficit:n.physiology.waterDeficitMl,bodyHours:n.physiology.clockHours,finalBody:j.bodySamples.filter(x=>x.actor===n.id).at(-1)?.body}));
 variants.push({variant,stats,firstDiagnostics:examples.slice(0,3),lastDiagnosticByActor:['mira','aster'].map(a=>diag.filter(z=>z.actor===a).at(-1)),decisions,outcomes,actors,waterFeedback:j.waterFeedback.length,bodyFeedback:j.chainReceipts.length,menuMoves:j.menus.filter(x=>x.trace.choices.some(c=>['move','swim','climb'].includes(c.action.type))).length,lateMovement:j.decisions.filter(x=>x.t>57600&&['move','swim','climb'].includes(x.action.type)).length,hash:hash({decisions:j.decisions,rows:j.rows,anchorDiagnostics:j.anchorDiagnostics})});
}
const report={checks,firstDivergence:first,variants};fs.writeFileSync('anchor-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
