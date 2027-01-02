// Exploratory retrospective replay, no action authority:
// chronologically learn which of two supported timing representations
// predicts own recognized relief, after a full observation horizon.
// Separate each actor/lifetime/channel/horizon; no across-world transfer.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createOwnSensoryExpertJudgment} from './host/own-sensory-expert-judgment.mjs';
const [out,...files]=process.argv.slice(2);
const names=['censor-aware','positive-only'],key=x=>JSON.stringify(x),sq=(p,y)=>(p-Number(y))**2;
const result=[];
for(const file of files)for(const report of JSON.parse(fs.readFileSync(file))){
 const groups=new Map();
 for(const x of report.ledger.filter(x=>x.positiveOnly!==null)){
  const k=key([x.scope,x.channel,x.horizon]);
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(x);
 }
 const stats={paired:0,allPairedOffers:0,allSwitches:0,calibrationRetained:0,overlappingSkipped:0,unmaturedAtLastQuery:0,switches:0,supportedMixed:0,positive:0,baseSum:0,positiveOnlySum:0,adaptiveSum:0,needPaired:0,needBaseSum:0,needPositiveSum:0,needAdaptiveSum:0};
 const ledger=[],summaries=[];
 for(const rows of groups.values()){
  rows.sort((a,b)=>a.t-b.t||a.completionTick-b.completionTick);
  const {scope,horizon,channel}=rows[0],ticks=horizon*60;
  const authorized=new Map(),port=createOwnSensoryExpertJudgment(scope,ticks,names,(_,x)=>authorized.get(key(x))??null);
  const forecasts=x=>[{name:names[0],context:x.representation,p:x.local,count:x.localDistinct},{name:names[1],context:x.representation,p:x.positiveOnly,count:x.positiveOnlyDistinct}];
  let end=-1,latestQuery=-1,pending=[],retained=0,skips=0,switches=0;
  for(const x of rows){
   assert(x.t>=latestQuery&&x.completionTick>=x.t);
   // Only nonoverlapping complete observation windows, strictly prior to query.
   while(pending.length&&pending[0].recognizedTick<x.t){
    const r=pending.shift();
    assert(r.startTick>=end);
    authorized.set(key(r),r);
    const z=port.receive(r);
    assert.equal(z.reason,'retained-own-expert-calibration');
    authorized.clear();end=r.recognizedTick;retained++;stats.calibrationRetained++;
   }
   const q={...scope,authority:false,t:x.t,source:x.receipt,observed:true,forecasts:forecasts(x)};
   authorized.set(key(q),q);
   const z=port.choose(q);authorized.clear();
   assert.equal(z.authority,false);assert(names.includes(z.selected));assert(Number.isFinite(z.p));
   latestQuery=x.t;
   const actual=x.actualRecognizedByHorizon;stats.allPairedOffers++;if(z.selected===names[1])stats.allSwitches++;
   if(x.novel!==false){
   stats.paired++;stats.positive+=Number(actual);
   stats.baseSum+=sq(x.local,actual);stats.positiveOnlySum+=sq(x.positiveOnly,actual);stats.adaptiveSum+=sq(z.p,actual);
   if(x.currentNeed){stats.needPaired++;stats.needBaseSum+=sq(x.local,actual);stats.needPositiveSum+=sq(x.positiveOnly,actual);stats.needAdaptiveSum+=sq(z.p,actual);}
   if(z.candidates.some(c=>c.calibrationCount>=4&&c.witnessed>0&&c.witnessed<c.calibrationCount))stats.supportedMixed++;
   if(z.selected===names[1]){switches++;stats.switches++;}
   ledger.push({scope,channel,horizon,source:x.receipt,t:x.t,priorUntil:end,actual,selected:z.selected,p:z.p,base:x.local,positiveOnly:x.positiveOnly,calibration:z.candidates[0],currentNeed:x.currentNeed});
   }
   // Admission of a window depends on time only, never whether relief happened.
   const prev=pending.at(-1)?.recognizedTick??end;
   if(x.completionTick<prev){skips++;stats.overlappingSkipped++;continue;}
   pending.push({...scope,authority:false,provenance:'own-completed-sensory-expert-calibration',source:x.receipt,startTick:x.completionTick,recognizedTick:x.completionTick+ticks,complete:true,observedAtStart:true,eventOccurred:actual,forecasts:forecasts(x)});
  }
  stats.unmaturedAtLastQuery+=pending.length;
  summaries.push({scope,channel,horizon,rows:rows.length,retained,skips,switches,pending:pending.length});
 }
 for(const [k,sum] of [['baseBrier','baseSum'],['positiveOnlyBrier','positiveOnlySum'],['adaptiveBrier','adaptiveSum']])stats[k]=stats[sum]/stats.paired;
 for(const [k,sum] of [['needBaseBrier','needBaseSum'],['needPositiveBrier','needPositiveSum'],['needAdaptiveBrier','needAdaptiveSum']])stats[k]=stats.needPaired?stats[sum]/stats.needPaired:null;
 result.push({seed:report.seed,rawSha256:report.rawSha256,stats,summaries,ledger});
 console.log(JSON.stringify({seed:report.seed,stats},null,2));
}
fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
