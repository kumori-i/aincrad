// Read-only comparison of what each individual actually had an opportunity
// to perceive and try. Environment modes are different initial physical
// histories, not a matched intervention claim about better intelligence.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const h=b=>createHash('sha256').update(b).digest('hex'),cue=x=>JSON.stringify([x?.shape,x?.color,x?.texture]),detail=x=>JSON.stringify([x?.shape,x?.color,x?.texture,x?.details??null]),unique=xs=>new Set(xs).size;
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;},ok=x=>{a.ok(x);checks++;};const lives=[];
for(const file of process.argv.slice(3)){
 const b=fs.readFileSync(file),d=JSON.parse(b);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const actors=[];
 for(const n of d.final){
  const id=n.id,menus=d.menus.filter(m=>m.view.actor===id),frames=d.frames.filter(f=>f.actor===id),receipts=d.sourceReceipts.filter(x=>x.actor===id),qs=d.sourceQueries.filter(x=>x.actor===id),queries=qs.flatMap(q=>q.queries),observedSource=queries.map(q=>q.q),novel=queries.filter(q=>q.prediction.unseenVisibleDetail),eligible=d.detailOffers.filter(o=>o.actor===id&&o.result.reason==='eligible-detail-inquiry'),actual=d.detailDecisions.filter(o=>o.actor===id),peer=d.peerAppearanceObserved.filter(x=>x.observer===id),grips=frames.filter(f=>f.peer).flatMap(f=>(f.grips??[]).filter(g=>g.visibility==='occupied').map(g=>g.body)),ownCues=menus.flatMap(m=>m.view.objects.map(o=>cue(o.appearance))),ownDetails=menus.flatMap(m=>m.view.objects.map(o=>detail(o.appearance)));
  const out={actor:id,menus:menus.length,visibleCoarseCues:unique(ownCues),visibleDetailedCues:unique(ownDetails),visibleIds:unique(menus.flatMap(m=>m.view.objects.map(o=>o.id))),coVisibleFrames:frames.filter(f=>f.peer).length,distinctPeerHeldItems:unique(grips.map(x=>x.id)),newPeerHeldAppearances:peer.length,novelDetailQueries:novel.length,novelDetailSources:unique(novel.map(x=>x.q.source)),detailInquiryMenus:eligible.length,detailInquiryTargets:unique(eligible.map(x=>x.result.target)),firstDetailInquiry:eligible[0]?{t:eligible[0].t,at:eligible[0].at,target:eligible[0].result.target,motor:eligible[0].result.motor,index:eligible[0].result.index}:null,actualDetailChoices:actual.length,paidDetachments:receipts.length,distinctSourceTargets:unique(receipts.map(x=>x.record.source)),distinctSourceDetail:unique(receipts.map(x=>JSON.stringify([x.record.sourceCue,x.record.detail]))),distinctOutputCues:unique(receipts.map(x=>x.record.outputCue)),energy:n.physiology.availableEnergyKcal,absorbedKcal:n.physiology.totals.absorbedKcal,absorbedWater:n.physiology.totals.absorbedWaterMl,health:n.physiology.health};
  for(const r of receipts){ok(r.record.actor===id&&r.record.paid>0&&r.record.completedAt>r.record.startedAt);}
  actors.push(out);
 }
 const richReport=d.fruitPhenotypes??d.fruitReport??d.researchFruit??null;const r={seed:d.site.ecologySeed,band:d.site.band,phenotype:d.phenotypeArm,mosaic:d.mosaicArm??'ordinary',detailArm:d.detailArm,sourceReceipts:d.sourceReceipts.length,planned:d.plannedSeconds,sha256:h(b),actors};
 lives.push(r);console.log(JSON.stringify(r));
}
const result={checks,lives};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,lives:lives.length}));
