// Post-outcome diagnostic: distinguish full physical episode overlapping the
// change from only elapsed covered interval after matched first divergence.
import fs from 'node:fs';import a from 'node:assert/strict';
const [feedback,fixed,primary]=process.argv.slice(2,5).map(p=>JSON.parse(fs.readFileSync(p)));const first=primary.first;
const out=[];
for(const d of [feedback,fixed]){
 const actor=first?.actor,eps=d.recessReport.episodes.filter(e=>e.actor===actor&&e.lastAt>=first.at);
 for(const e of eps){a.ok(e.ticks>0&&Math.abs(e.seconds-e.ticks/60)<1e-7);a.ok(Math.abs(e.lastAt-e.firstAt-(e.ticks-1)/60)<1e-6);}
 // Physics records a paid interval during the tick ending at each at.
 // Integer 60 Hz ticks robust to floating-point simulation timestamps.
 const split=Math.round(first.at*60),after=eps.reduce((n,e)=>n+Math.max(0,Math.round(e.lastAt*60)-Math.max(split,Math.round(e.firstAt*60)-1))/60,0);
 const overlapping=eps.reduce((n,e)=>n+e.seconds,0);
 a.equal(overlapping,primary.arms.find(x=>x.arm===d.thermalArm).coveredSeconds);
 const b=d.bodySamples.filter(x=>x.actor===actor).at(-1);a.ok(b&&Number.isFinite(b.physiology.waterDeficitMl));
 const ordinary=d.thermalInterruptions.find(x=>x.actor===actor);
 out.push({arm:d.thermalArm,fullOverlappingCoveredSeconds:overlapping,coveredSecondsStrictlyAfterChoice:after,endingWaterDeficitMl:b.physiology.waterDeficitMl,ordinaryStop:ordinary?{at:ordinary.at,action:ordinary.action,need:ordinary.need,body:ordinary.body,waits:ordinary.goal.waits}:null});
}
const result={splitAt:first.at,out,stopDelay:out[0].ordinaryStop.at-out[1].ordinaryStop.at,sameResumedAction:JSON.stringify(out[0].ordinaryStop.action)===JSON.stringify(out[1].ordinaryStop.action),scope:'Post-outcome interval correction and endpoint diagnostics only, no policy adjustment.'};fs.writeFileSync(process.argv.at(-1),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
