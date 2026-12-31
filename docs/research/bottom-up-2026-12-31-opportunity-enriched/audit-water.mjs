import fs from 'node:fs';import a from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync(p)),panel=read('unified-panel.json'),sites=[];let checks=0;
for(let i=0;i<panel.length;i++){
 const modes=[];
 for(const mode of ['unified-active','unified-shadow']){
  const p='unified-'+mode+'-'+i+'.json';if(!fs.existsSync(p))continue;
  const j=read(p);a.deepEqual(j.site,panel[i]);a.equal(j.seconds,960);checks+=2;
  const agents=[];
  for(const actor of ['aster','mira']){
   const endpoints=j.waterEndpoints.filter(x=>x.actor===actor),nativeWaterRows=j.rows.filter(x=>x.actorId===actor&&x.row.kind==='completion'&&['fill_flask','drink'].includes(x.row.request.type)),feedbacks=j.waterFeedback.filter(x=>x.actor===actor),fills=[],drinks=[],relief=[];
   for(const x of endpoints){
    const r=x.receipt,e=x.event,t=x.token;
    a.deepEqual(t,r.token);a.equal(t.actor,actor);
    const rs=j.rows.filter(y=>y.actorId===actor&&JSON.stringify(y.row.token)===JSON.stringify(t)),begin=rs.filter(y=>y.row.kind==='request'),dispatch=rs.filter(y=>y.row.kind==='dispatch-return');
    a.equal(begin.length,1);a.equal(dispatch.length,1);a.equal(dispatch[0].row.threw,false);a.equal(dispatch[0].row.synchronousCompletion,true);a.equal(r.link,'exact-active-or-synchronous-request');a.equal(dispatch[0].row.result.eventId,r.eventId);a.equal(dispatch[0].row.result.code,r.result.code);a(begin[0].row.recordSequence<r.recordSequence&&r.recordSequence<dispatch[0].row.recordSequence);checks+=8;
    a.equal(e.id,r.eventId);a.equal(e.at,r.end.at);a.equal(e.type,'action');a.deepEqual(e.details.action,r.request);a.equal(e.details.result.code,r.result.code);a.equal(e.details.scene,r.end.scene);checks+=8;
    if(r.result.ok&&r.result.code==='COLLECTED'&&r.request.type==='fill_flask'&&e.details.result.waterCollected>0&&x.fillEventId===e.id)fills.push({t:x.t,at:e.at,event:e.id,session:t.session,epoch:t.epoch,source:r.request.sourceId,amount:e.details.result.waterCollected});
    if(r.result.ok&&r.result.code==='DRANK'&&r.request.type==='drink'&&e.details.result.provenance==='collected'&&e.details.result.independent===true&&e.details.result.ingestionId===r.result.ingestionId){
     const f=fills.find(q=>q.event===x.fillEventId&&q.session===t.session&&q.epoch===t.epoch&&q.t<x.t);
     if(f&&x.creditedFillId===f.event)drinks.push({t:x.t,at:e.at,event:e.id,session:t.session,epoch:t.epoch,ingestionId:r.result.ingestionId,fill:f,amount:e.details.result.waterConsumed});
    }
   }
   for(const x of feedbacks){const f=x.feedback,d=drinks.find(s=>s.ingestionId===f.ingestionId&&s.event===f.actionId&&s.epoch===x.epoch&&s.at<f.at&&s.t<x.t);
    if(d&&f.provenance==='collected'&&f.thirst==='easing'&&f.pain==='none'){relief.push({t:x.t,at:f.at,feedback:f.id,drink:d,thirst:x.body.thirst});checks++}
   }
   agents.push({actor,nativeWaterCompletions:nativeWaterRows.length,recordedEndpoints:endpoints.length,missingEndpoints:nativeWaterRows.length-endpoints.length,fillCount:fills.length,independentDrinkCount:drinks.length,recognizedReliefCount:relief.length,firstFill:fills[0]??null,firstDrink:drinks[0]??null,firstRelief:relief[0]??null,understandingDecisions:j.decisions.filter(d=>d.actor===actor&&d.need==='understanding').length,waterDecisions:j.decisions.filter(d=>d.actor===actor&&d.need==='water').length});
  }
  modes.push({mode,agents});
 }
 sites.push({i,modes});
}
const r={checks,sites};fs.writeFileSync('enriched-water-results.json',JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r,null,2));
