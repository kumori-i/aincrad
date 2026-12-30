import a from 'node:assert/strict';
import fs from 'node:fs';
import {classifyNativeOutcome} from './native-counterevidence.mjs';
import {createOutcomeMemory} from './native-counterevidence.mjs';
import {candidate} from './decision-regulation.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),counts=(o,k)=>o[k]=(o[k]??0)+1;
const runs=[];
for(const dir of ['social','fresh']){
 const panels=JSON.parse(fs.readFileSync('../'+dir+'/panel.json'));
 for(const i of panels.keys()){
  const j=JSON.parse(fs.readFileSync('../'+dir+'/shadow-'+i+'.json')),stats={},gates=[],memory=new Map(),records=[],contacts=j.contacts.slice().sort((x,y)=>x.endTick-y.endTick),attempts=[];
  let ci=0,di=0;
  const epochs=new Map();for(const row of j.rows){const key=row.actorId,epoch=row.row.token.epoch;if(epochs.has(key))a.equal(epochs.get(key),epoch,'stable epoch');epochs.set(key,epoch);}
  for(const f of j.final)a.equal(epochs.get(f.id),f.epoch);
  for(const [k,m] of j.menus.entries()){
   const b=j.menuBodies[k];a.equal(b.actor,m.view.actor);a.equal(b.t,m.t);
   while(ci<contacts.length&&contacts[ci].endTick<m.t){
    const c=contacts[ci++],token=c.completion.token,scope=JSON.stringify([c.actorId,token.session,token.epoch]);if(!memory.has(scope))memory.set(scope,createOutcomeMemory(c.actorId,token.session,token.epoch));
    const x=memory.get(scope).receive(c);
    if(x.ok){records.push({...x.record,scene:c.start.scene});}
   }
   while(di<j.decisions.length&&j.decisions[di].t<m.t){
    const d=j.decisions[di++];const epoch=epochs.get(d.actor);
    if(Number.isSafeInteger(epoch))attempts.push({...d,epoch});
   }
   if(!m.actualMatch||m.need!=='understanding'){counts(stats,'non-match');continue;}
   const scoped=records.filter(r=>r.actor===m.view.actor&&r.epoch===m.view.epoch).slice(-64);
   const g=candidate({...m,body:b.body,lifecycle:b.lifecycle},scoped,attempts);
   counts(stats,g.reason);
   if(g.reason!=='eligible')continue;
   const contact=j.contacts.find(x=>x.actorId===m.view.actor&&x.t===m.t&&same(x.request,m.actual));
   const outcome=contact?classifyNativeOutcome(m.view.actor,contact):{ok:false,reason:'no-completion'};
   counts(stats,outcome.ok?'native-'+outcome.kind:'native-unknown');
   gates.push({t:m.t,actor:m.view.actor,at:m.at,source:m.actual.targetId,...g,nativeOutcome:outcome.ok?outcome.kind:outcome.reason});
  }
  runs.push({dir,i,stats,gates});console.log(dir,i,stats);
 }
}
const totals={};for(const r of runs)for(const [k,v] of Object.entries(r.stats))totals[k]=(totals[k]??0)+v;
fs.writeFileSync('audit-results.json',JSON.stringify({totals,runs},null,2)+'\n');console.log(totals);
