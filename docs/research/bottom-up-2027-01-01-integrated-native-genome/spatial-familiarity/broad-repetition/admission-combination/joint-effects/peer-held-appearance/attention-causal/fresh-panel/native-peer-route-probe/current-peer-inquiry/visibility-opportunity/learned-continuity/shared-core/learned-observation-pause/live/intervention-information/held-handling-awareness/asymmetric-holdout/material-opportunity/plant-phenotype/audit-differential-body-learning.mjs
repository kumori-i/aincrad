// Read-only learning / choice diagnostic. Engine-only genotype and
// physical water values never enter candidate evaluation. Use only
// earlier own authenticated bodily records and actual native menus,
// current sensed need, existing alternatives, and individual history.
import fs from 'node:fs';import a from 'node:assert/strict';import {cue,bodyAllows} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';
const keys=['actor','session','epoch','scene'],same=(s,x)=>x&&keys.every(k=>s[k]===x[k]),inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const ok=x=>{a.ok(x);checks++},eq=(x,y)=>{a.deepEqual(x,y);checks++};const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),counts={},actors=[],opportunities=[];
 for(const actor of d.final.map(x=>x.id)){
  const p=d.heldGestureLive.find(z=>z.scope.actor===actor),scope={...p.scope,scene:'valley'},rs=d.chainReceipts.filter(x=>same(scope,x.record)).map(x=>x.record),groups=new Map();
  for(const r of rs){
   const auth=d.authenticBodyFeedback.find(x=>x.actor===actor&&x.feedback.id===r.feedbackId&&x.feedback.ingestionId===r.ingestionId);ok(auth&&auth.authentic);for(const k of ['hunger','energy','thirst','effect','pain'])eq(auth.feedback[k],r[k]);
   if(!groups.has(r.outputCue))groups.set(r.outputCue,[]);groups.get(r.outputCue).push(r);
  }
  const summary=[...groups].map(([cue,rows])=>({cue,records:rows.length,distinctSources:new Set(rows.map(x=>x.sourceTarget)).size,needSupports:Object.fromEntries(['hunger','energy','thirst'].map(k=>[k,new Set(rows.filter(x=>x[k]==='easing'&&x.pain==='none').map(x=>x.ingestionId)).size])),adverse:rows.some(x=>x.pain!=='none'),firstAt:rows[0]?.recognizedAt}));
  for(const m of d.menus.filter(x=>x.view.actor===actor&&x.view.scene===scope.scene&&x.view.epoch===scope.epoch&&x.actualMatch)){
   const body=d.menuBodies.find(x=>x.actor===actor&&x.t===m.t);if(!body)continue;
   const needs=relevantNeeds(body.body);if(!needs.length)continue;inc(counts,'actual-relevant-menu');
   const options=[];
   for(const [i,c] of m.trace.choices.entries()){
    if(c.action?.type!=='sample'||!m.view.inventory.includes(c.action.targetId)||i===m.trace.sequence||i===m.trace.freeHand)continue;
    const os=m.view.objects.filter(o=>o.id===c.action.targetId&&o.scene===scope.scene);if(os.length!==1||!cue(os[0]))continue;
    const k=cue(os[0]),earlier=rs.filter(r=>r.outputCue===k&&r.recognizedAt<m.at);if(!earlier.length||earlier.some(r=>r.pain!=='none'||r.effect==='discomfort'))continue;
    const support=Object.fromEntries(needs.map(need=>[need,new Set(earlier.filter(x=>x[need]==='easing').map(x=>x.ingestionId)).size]));
    const distinct=new Set(earlier.map(x=>x.sourceTarget)).size;
    const eligible=needs.filter(need=>support[need]>=2&&distinct>=2);if(!eligible.length)continue;
    options.push({index:i,action:c.action,cue:k,score:c.score,eligible,support,distinct});
   }
   if(options.length<2||new Set(options.map(x=>x.cue)).size<2)continue;
   inc(counts,'two-established-visible-variants');
   const best=options.filter(x=>x.eligible.length===Math.max(...options.map(y=>y.eligible.length))),actual=options.find(x=>JSON.stringify(x.action)===JSON.stringify(m.actual));
   if(best.length===options.length){inc(counts,'no-differential-need-coverage');continue;}
   if(actual&&best.includes(actual))inc(counts,'actual-best-relevant-coverage');else inc(counts,'actual-other-native-choice');
   opportunities.push({actor,t:m.t,at:m.at,needs,body:body.body,bodyAllows:bodyAllows(body.body,body.lifecycle),actual:m.actual,options,authority:false});
  }
  actors.push({actor,summary});
 }
 out.push({seed:d.site.ecologySeed,arm:d.phenotypeArm,actors,counts,opportunities});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,arm:x.arm,counts:x.counts,opportunities:x.opportunities.length,actors:x.actors.map(a=>({actor:a.actor,learnedCues:a.summary.length}))}))}));
