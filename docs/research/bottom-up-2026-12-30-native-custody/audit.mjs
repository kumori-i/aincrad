import assert from 'node:assert/strict';
import fs from 'node:fs';
import {classifyNativeOutcome,createOutcomeMemory} from './native-counterevidence.mjs';
import {classifyTypedOutcome,createTypedOutcomeMemory} from './typed-outcome.mjs';
import {candidate} from './decision-regulation.mjs';
import {custodyOpportunity} from './custody-opportunity.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),count=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const read=p=>JSON.parse(fs.readFileSync(p)),runs=[];
const panel=[];
for(const dir of ['social','fresh'])for(let i=0;i<read('../'+dir+'/panel.json').length;i++)panel.push({kind:'ordinary-shadow',dir,i,path:'../'+dir+'/shadow-'+i+'.json'});
for(const [dir,i] of [['social',2],['fresh',0],['fresh',2]])for(const mode of ['active','shadow','withheld'])panel.push({kind:'causal-'+mode,dir,i,path:'../native-curiosity/'+dir+'-'+mode+'-'+i+'.json'});
for(const {kind,dir,i,path} of panel){
 const j=read(path),stats={},proofs=[],oldM=new Map(),typedM=new Map(),oldR=[],typedR=[],attempts=[],contacts=j.contacts.slice().sort((a,b)=>a.endTick-b.endTick);
 const epochs=new Map();for(const row of j.rows){const key=row.actorId,epoch=row.row.token.epoch;if(epochs.has(key))assert.equal(epochs.get(key),epoch);epochs.set(key,epoch);}
 for(const f of j.final)assert.equal(epochs.get(f.id),f.epoch);
 const classByToken=new Map();
 for(const c of contacts){
  const x=classifyNativeOutcome(c.actorId,c),y=classifyTypedOutcome(c.actorId,c);count(stats,'contacts');count(stats,'old:'+ (x.ok?x.kind:'unknown'));count(stats,'typed:'+(y.ok?y.effect:'unknown'));
  classByToken.set(JSON.stringify(c.completion.token),{x,y});
  if(c.completion.result.code==='object_held'){
   count(stats,'native-held-code');assert(!x.ok);
   if(y.ok){assert.equal(y.effect,'custody-acquired');proofs.push({t:c.t,endTick:c.endTick,actor:c.actorId,event:y.eventId,target:y.heldTarget,paid:y.clock.paidSeconds,cue:cueFor(y),before:y.evidence.inventoryBefore,after:y.evidence.inventoryAfter});}
   else count(stats,'custody-reject:'+y.reason);
  }else if(x.ok){const {effect,...sameX}=y;assert.deepEqual(sameX,x,'old proof changed');}
  else assert.deepEqual(y,x,'old unknown changed');
 }
 function receive(c){
  const token=c.completion.token,key=JSON.stringify([c.actorId,token.session,token.epoch]);
  if(!oldM.has(key)){oldM.set(key,createOutcomeMemory(c.actorId,token.session,token.epoch));typedM.set(key,createTypedOutcomeMemory(c.actorId,token.session,token.epoch));}
  const x=oldM.get(key).receive(c),y=typedM.get(key).receive(c);
  if(x.ok){oldR.push({...x.record,scene:c.start.scene});assert(y.ok,'typed lost old evidence');}
  if(y.ok)typedR.push(y.record);
 }
 let ci=0,di=0;const pressureDiffs=[],offers=[];
 for(const [k,m] of j.menus.entries()){
  const b=j.menuBodies[k];assert.equal(b.actor,m.view.actor);assert.equal(b.t,m.t);
  while(ci<contacts.length&&contacts[ci].endTick<m.t)receive(contacts[ci++]);
  while(di<j.decisions.length&&j.decisions[di].t<m.t){const d=j.decisions[di++],epoch=epochs.get(d.actor);if(Number.isSafeInteger(epoch))attempts.push({...d,epoch});}
  if(!m.actualMatch||m.need!=='understanding'){count(stats,'menu-unmatched');continue;}
  count(stats,'menus');const scope=r=>r.actor===m.view.actor&&r.epoch===m.view.epoch;
  const entry={...m,body:b.body,lifecycle:b.lifecycle},or=oldR.filter(scope).slice(-64),tr=typedR.filter(scope).slice(-64);
  const a=candidate(entry,or,attempts),z=candidate(entry,tr,attempts);
  count(stats,'pressureOld:'+a.reason);count(stats,'pressureTyped:'+z.reason);
  const comparable=x=>({reason:x.reason,index:x.index??null,value:x.value??null,events:x.evidence?.map(e=>e.event)??[]});
  if(!same(comparable(a),comparable(z))){
   count(stats,'pressure-diff');
   if(a.reason==='eligible'||z.reason==='eligible')pressureDiffs.push({t:m.t,actor:m.view.actor,action:m.actual,old:a.reason,typed:z.reason,oldValue:a.value??null,typedValue:z.value??null});
  }
  const g=custodyOpportunity(entry,tr,attempts);count(stats,'custody:'+g.reason);
  if(g.reason==='eligible'){
   const c=j.contacts.find(c=>c.actorId===m.view.actor&&c.t===m.t&&same(c.request,m.actual));
   const x=c?classifyTypedOutcome(m.view.actor,c):{ok:false,reason:'no-completion'};
   offers.push({t:m.t,at:m.at,actor:m.view.actor,...g,nativeEffect:x.ok?x.effect:x.reason});
  }
 }
 while(ci<contacts.length)receive(contacts[ci++]);
 // Scope independence and bounded ledger are checked for every real stream.
 for(const [key,m] of typedM){const [actor,session,epoch]=JSON.parse(key);assert(m.inspect().length<=64&&m.inspect().every(r=>r.actor===actor&&r.session===session&&r.epoch===epoch));}
 runs.push({kind,dir,i,stats,proofs,pressureDiffs,offers});
}
function cueFor(x){const a=x.evidence.sourceBefore.appearance;return [a.shape,a.color,a.texture];}
const sum=rs=>{const s={};for(const r of rs)for(const [k,v] of Object.entries(r.stats))count(s,k,v);return s;};
const compact={ordinary:sum(runs.filter(r=>r.kind==='ordinary-shadow')),causalActive:sum(runs.filter(r=>r.kind==='causal-active')),causalControls:sum(runs.filter(r=>r.kind==='causal-shadow'||r.kind==='causal-withheld')),runs:runs.map(r=>({kind:r.kind,dir:r.dir,i:r.i,held:r.proofs.length,pressureDiffs:r.pressureDiffs,offers:r.offers}))};
fs.writeFileSync('results.json',JSON.stringify({compact,runs},null,2)+'\n');console.log(JSON.stringify(compact,null,2));
