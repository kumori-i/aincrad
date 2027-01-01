import fs from 'node:fs';import a from 'node:assert/strict';import {nativeEnergyCapacityOpportunity} from './native-energy-capacity-port.mjs';import {bodyAllows} from './peer-cue.mjs';import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const out=[];let checks=0;
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),bmap=new Map(d.menuBodies.map(x=>[x.actor+'|'+x.t,x])),counts={},gates=[];
 for(const m of d.menus){const b=bmap.get(m.view.actor+'|'+m.t),note=k=>counts[k]=(counts[k]??0)+1;
  if(!b||!bodyAllows(b.body,b.lifecycle)||b.body.hunger==='hungry'||b.body.energy!=='low'||b.body.thirst!=='quenched'||b.body.pain!=='none'){note('energy-not-matched');continue;}
  if(m.view.inventory.length!==DISCOVERY_RULES.capacity){note('capacity-not-full');continue;}
  if(m.trace.selected!==0||m.trace.sequence===0||m.trace.freeHand===0||m.actual?.type!=='strike'){note('no-optional-strike');continue;}
  const r=d.rows.find(y=>y.actorId===m.view.actor&&y.t===m.t&&y.row.kind==='request');if(!r){note('no-own-request');continue;}
  const s={actor:m.view.actor,session:r.row.token.session,epoch:m.view.epoch,scene:m.view.scene},history=d.chainReceipts.filter(x=>x.t<m.t&&x.record.actor===s.actor&&x.record.session===s.session&&x.record.epoch===s.epoch).map(x=>x.record).slice(-64);
  const z=nativeEnergyCapacityOpportunity(s,m,b.body,b.lifecycle,history,d.menus,d.decisions,d.rows);note(z.reason);checks++;
  if(z.reason==='eligible'){a.equal(z.authority,false);a.equal(z.need,'energy');checks+=2;gates.push({actor:s.actor,t:m.t,at:m.at,body:b.body,offer:z});}
 }
 const r={seed:d.site.ecologySeed,seconds:d.seconds,counts,gates};out.push(r);console.log(JSON.stringify({seed:r.seed,counts,gates:gates.map(x=>({actor:x.actor,t:x.t,at:x.at,target:x.offer.target,choice:x.offer.choice.action}))}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
