import fs from 'node:fs';import a from 'node:assert/strict';import {validatePaidReceipt} from './fresh/paid-receipt.mjs';import {classifyTypedOutcome} from './fresh/typed-outcome.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),g=read('history-options-results.json').candidates[0],runs={ordinary:read('fresh/fresh-unified-shadow-3.json'),active:read('fresh/fresh-history-active-3.json'),withheld:read('fresh/fresh-history-withheld-3.json')},target=g.baseAction.targetId,actor=g.actor;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);let checks=0;const result={};
for(const [name,j] of Object.entries(runs)){
 const c=j.contacts.find(c=>c.actorId===actor&&c.t>=g.t&&c.request.targetId===target&&c.completion.result.code==='object_held');
 a(c);const paid=validatePaidReceipt(actor,c);a(paid.ok);checks+=2;
 a(!c.start.inventory.includes(target));a.deepEqual(c.end.inventory,[...c.start.inventory,target]);checks+=2;
 const x=c.start.objects.filter(o=>o.id===target),y=c.end.objects.filter(o=>o.id===target);
 a.equal(x.length,1);a.equal(y.length,1);a.deepEqual(x,y);checks+=3;
 const frames=j.frames.filter(f=>f.actor===actor&&f.epoch===c.start.epoch&&f.scene===c.start.scene&&f.t>=c.t&&f.t<=c.endTick);
 result[name]={t:c.t,endTick:c.endTick,paid:paid.clock.paidSeconds,typed:classifyTypedOutcome(actor,c),startInventory:c.start.inventory,endInventory:c.end.inventory,source:x[0],startPosition:c.start.position,endPosition:c.end.position,displacement:distance(c.start.position,c.end.position),ownFrameCount:frames.length,maxObservedDistance:Math.max(distance(c.start.position,x[0].position),distance(c.end.position,x[0].position),...frames.map(f=>distance(f.position,x[0].position)))};
}
const out={checks,observedInventoryGainEarlierSeconds:(result.ordinary.endTick-result.active.endTick)/60,strictUnknown:true,result};
fs.writeFileSync('history-physical-observation-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,earlier:out.observedInventoryGainEarlierSeconds,result:Object.fromEntries(Object.entries(result).map(([k,v])=>[k,{t:v.t,endTick:v.endTick,displacement:v.displacement,reason:v.typed.reason??v.typed.effect,maxObservedDistance:v.maxObservedDistance}]))},null,2));
