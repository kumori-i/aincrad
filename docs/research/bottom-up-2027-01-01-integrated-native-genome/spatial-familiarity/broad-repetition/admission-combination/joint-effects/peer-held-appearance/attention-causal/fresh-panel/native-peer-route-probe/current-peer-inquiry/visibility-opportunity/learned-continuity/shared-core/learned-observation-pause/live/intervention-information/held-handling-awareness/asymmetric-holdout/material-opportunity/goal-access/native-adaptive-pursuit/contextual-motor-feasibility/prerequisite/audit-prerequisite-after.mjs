// Did the first chosen experiment actually enter private experience,
// and did a later ordinary native menu offer a comparison which could use
// it? These are observational forecasts, not a second policy intervention.
import a from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';const d=JSON.parse(readFileSync(process.argv[2]));let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const gate=d.accessDecisions.filter(x=>x.motorProspective);eq(gate.length,1);const g=gate[0],receipt=d.accessReceipts.find(x=>x.actor===g.actor&&x.decisionTick===g.t);ok(receipt?.completion);const event=receipt.completion.eventId,m=d.motorAccepted.find(x=>x.actor===g.actor&&x.event===event);ok(m);const end=receipt.completion.end.at,actor=g.actor,mentions=[],later=[];
for(const o of d.motorOffers.filter(x=>x.actor===actor&&x.at>end)){
 const q=d.accessOffers.find(x=>x.actor===actor&&x.t===o.t);ok(q);
 const considered=[];
 for(let i=0;i<o.estimates.length;i++){const p=o.estimates[i];if(!p)continue;const match={};for(const k of ['local','exact','percept','motor']){const rs=p[k]?.observations.filter(x=>x.event===event);if(rs?.length)match[k]=rs;}
 if(Object.keys(match).length){const idx=q.query.options[i];considered.push({index:i,option:idx.action,context:idx.initialMotor,reason:p.reason,estimate:p.estimate,match});mentions.push({at:o.at,index:i,reason:p.reason,match});}}
 later.push({at:o.at,t:o.t,actual:d.accessDecisions.find(x=>x.actor===actor&&x.t===o.t)?.actual??null,selected:o.selected,considered});
}
eq(d.motorOffers.filter(x=>x.actor===actor&&x.motorProspective).length,1);
const result={checks,site:d.site.ecologySeed,arm:d.motorArm,actor,event,end,record:m,laterMenus:later.length,mentions:mentions.length,matchingContextMentions:mentions.filter(x=>x.match.local||x.match.exact).length,firstMatching:mentions.find(x=>x.match.local||x.match.exact)??null,later};
writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({site:result.site,arm:result.arm,actor,record:m,laterMenus:later.length,mentions:result.mentions,matchingContextMentions:result.matchingContextMentions,firstMatching:result.firstMatching}));
