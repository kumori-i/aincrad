import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './native-prediction-port.mjs';import {observedNoChangeChoice} from './observed-no-change-choice.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},inc=(o,k)=>o[k]=(o[k]??0)+1;
const out=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),counts={},eligible=[],bodies=new Map(d.menuBodies.map(x=>[x.actor+':'+x.t,x]));
 const records=d.noChangeObservations.filter(x=>x.record).map(x=>x.record);
 for(const m of d.menus){
  const actor=m.view.actor,t=m.t,epoch=m.view.epoch,scene=m.view.scene;
  const h=records.filter(x=>x.actor===actor&&x.epoch===epoch&&x.scene===scene&&x.t<t&&t-x.t<=3600);
  if(!h.length)continue;
  const body=bodies.get(actor+':'+t),token=d.rows.findLast(x=>x.actorId===actor&&x.t<=t)?.row.token;
  if(!body||!token||token.epoch!==epoch||!m.actualMatch||m.need!=='understanding')continue;
  const scope={actor,session:token.session,epoch,scene};
  const own=d.contacts.filter(c=>c.actorId===actor&&c.endTick<t).map(c=>attest(actor,c)).filter(x=>x&&x.session===token.session&&x.epoch===epoch&&x.scene===scene);
  const hist=d.decisions.filter(x=>x.actor===actor&&x.epoch===epoch&&x.t<t);
  const existing=[...d.proposals,...d.agencyOffers,...d.capacityOffers,...d.preparedOffers].some(x=>x.actor===actor&&x.t===t);
  const entry={...m,body:body.body,lifecycle:body.lifecycle};
  const p=observedNoChangeChoice(scope,entry,h,own,hist,existing);
  eq(p.authority,false);inc(counts,p.reason);
  if(p.reason==='eligible')eligible.push({t,actor,scope,entry,observations:h,own,hist,proposal:p});
 }
 out.push({seed:d.site.ecologySeed,arm:d.socialArm,counts,eligible});console.log(JSON.stringify({seed:d.site.ecologySeed,arm:d.socialArm,counts,eligible:eligible.length}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
