import fs from 'node:fs';import a from 'node:assert/strict';
import {tentativeBodyTransfer} from './tentative-body-transfer.mjs';
import {relevantNeeds} from './body-relevance.mjs';
import {bodyAllows,cue,distance} from './peer-cue.mjs';
const key=JSON.stringify,same=(a,b)=>key(a)===key(b),inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const chains=d.chainReceipts.map(x=>x.record),bodies=new Map(d.menuBodies.map(x=>[key([x.actor,x.t]),x])),actors=[];
 for(const actor of [...new Set(d.menus.map(x=>x.view.actor))]){
  const counts={},opportunities=[];for(const m of d.menus.filter(x=>x.view.actor===actor)){
   if(m.need!=='understanding'||!m.actualMatch||m.trace.selected!==0||m.trace.sequence===0||m.trace.freeHand===0){inc(counts,'priority-or-native-choice');continue;}
   const v=m.view,b=bodies.get(key([actor,m.t]));ok(b);if(!bodyAllows(b.body,b.lifecycle)){inc(counts,'body-veto');continue;}
   const needs=relevantNeeds(b.body).filter(x=>['hunger','energy'].includes(x));if(!needs.length){inc(counts,'no-relevant-mild-need');continue;}
   const scopeSessions=[...new Set(chains.filter(x=>x.actor===actor&&x.epoch===v.epoch&&x.scene===v.scene&&x.recognizedAt<m.at).map(x=>x.session))];if(scopeSessions.length!==1){inc(counts,'no-prior-own-scope');continue;}
   const scope={actor,session:scopeSessions[0],epoch:v.epoch,scene:v.scene},prior=chains.filter(x=>x.actor===actor&&x.session===scope.session&&x.epoch===scope.epoch&&x.scene===scope.scene&&x.recognizedAt<m.at);
   const known=[...new Set(prior.filter(r=>r.pain==='none'&&r.effect==='sustained'&&needs.some(k=>r[k]==='easing')).map(r=>r.sourceTarget))];if(known.length!==1){inc(counts,'not-one-proven-relevant-source');continue;}
   inc(counts,'single-own-source-menus');const base=m.trace.choices[0],baseTarget=base.action.targetId??base.origin?.objectId??null;
   if(baseTarget&&m.records.some(r=>r.actor===actor&&r.session===scope.session&&r.epoch===scope.epoch&&r.at<m.at&&r.target===baseTarget&&r.kind==='change'&&(base.action.type==='move'||r.verb===base.action.type))){inc(counts,'preserve-known-useful-base');continue;}
   for(const [index,c] of m.trace.choices.entries()){
    if(!index||index===m.trace.sequence||index===m.trace.freeHand)continue;
    const a=c.action,isMove=a.type==='move',target=isMove?c.origin?.objectId:a.targetId;
    if(!target||prior.some(r=>r.sourceTarget===target)||v.inventory.includes(target))continue;
    const o=v.objects.find(x=>x.id===target&&x.scene===v.scene&&x.motion==='still'&&x.count>0);if(!o||!cue(o))continue;
    if(isMove&&!same(c.origin.position,o.position))continue;
    if(!isMove&&(distance(v.position,o.position)>80||!['pull','grasp','strike','inspect_object'].includes(a.type)))continue;
    const q={...scope,at:m.at,sourceTarget:o.id,sourceCue:cue(o),secondMotor:'sample',needs,acquireMotors:isMove?['pull','grasp','strike','inspect_object']:[a.type]},z=tentativeBodyTransfer(prior,q);
    if(!z.supportedMotors?.length)continue;
    inc(counts,isMove?'transfer-supported-existing-route':'transfer-supported-existing-local');
    if(!isMove&&d.decisions.some(x=>x.actor===actor&&x.epoch===v.epoch&&x.t<m.t&&x.action.targetId===o.id&&x.action.type===a.type)){inc(counts,'previous-own-target-motor-attempt');continue;}
    const gap=base.score-c.score;if(!(gap>0&&gap<1.5)){inc(counts,'not-native-near-tie');continue;}
    inc(counts,isMove?'candidate-route-near-tie':'candidate-local-near-tie');opportunities.push({scope,t:m.t,at:m.at,body:b.body,base:base.action,candidate:a,gap,source:o.id,cue:cue(o),kind:isMove?'far-native-route':'local-actual-menu',priorKnownSource:known[0],supportedMotors:z.supportedMotors,evidence:z.evidence.map(r=>({source:r.sourceTarget,ingestion:r.ingestionId,recognizedAt:r.recognizedAt,firstMotor:r.firstMotor,energy:r.energy,hunger:r.hunger})),authority:false});
   }
  }
  actors.push({actor,counts,opportunities});
 }
 out.push({seed:d.site.ecologySeed,band:d.site.band,seconds:d.plannedSeconds,actors});
}
const result={checks,analysisOnly:true,calibrationOnly:true,authority:false,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,band:x.band,actors:x.actors.map(y=>({actor:y.actor,counts:y.counts,opportunities:y.opportunities.length}))}))}));
