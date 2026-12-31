import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGeneralSpecificPredictor} from './general-specific.mjs';
import {outcomes,attest} from './native-prediction-port.mjs';
import {peerAttention as peerInquiry} from './peer-attention.mjs';
import {createPeerCustodyMemory} from './peer-custody-memory.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const panel=['social','fresh','native-holdout','native-prediction-fresh'].flatMap(dir=>read('../'+dir+'/panel.json').map((site,i)=>({dir,i,site})));
assert.equal(panel.length,21);
const runs=[],count=(o,k)=>o[k]=(o[k]??0)+1;
for(const {dir,i,site} of panel){
 const j=read('../'+dir+'/shadow-'+i+'.json');assert.deepEqual(j.site,site);
 const contacts=j.contacts.slice().sort((a,b)=>a.endTick-b.endTick),models=new Map(),scopes=new Map(),epochs=new Map(),attempts=[],offers=[],stats={},diagnostics=[];
 let ci=0,di=0,fi=0;
 const peer=new Map(),previous=new Map();
 for(const row of j.rows){const t=row.row.token;assert(!epochs.has(row.actorId)||epochs.get(row.actorId)===t.epoch);epochs.set(row.actorId,t.epoch);}
 for(const [k,m] of j.menus.entries()){
  const b=j.menuBodies[k];assert.equal(b.t,m.t);assert.equal(b.actor,m.view.actor);
  while(ci<contacts.length&&contacts[ci].endTick<m.t){
   const c=contacts[ci++],t=c.completion.token,key=JSON.stringify([t.actor,t.session,t.epoch]);
   if(!models.has(key))models.set(key,createGeneralSpecificPredictor(t.actor,t.session,t.epoch,outcomes,attest));
   scopes.set(t.actor,{actor:t.actor,session:t.session,epoch:t.epoch,key});
   const rec=models.get(key).receive(c);if(rec)count(stats,'accepted');
  }
  while(di<j.decisions.length&&j.decisions[di].t<m.t){const d=j.decisions[di++];attempts.push({...d,epoch:d.epoch??epochs.get(d.actor)});}
  while(fi<j.frames.length&&j.frames[fi].t<m.t){
   const f=j.frames[fi++],prev=previous.get(f.actor);
   if(!peer.has(f.actor))peer.set(f.actor,createPeerCustodyMemory(f.actor));
   const overlap=prev?contacts.filter(c=>c.actorId===f.actor&&c.t<=f.t&&c.endTick>prev.t).map(c=>c.request.targetId):[];
   peer.get(f.actor).step(f,overlap);previous.set(f.actor,f);
  }
  if(!m.actualMatch||m.need!=='understanding'){count(stats,'unmatched');continue;}
  count(stats,'menus');
  const scope=scopes.get(m.view.actor),model=scope&&models.get(scope.key),entry={...m,body:b.body,lifecycle:b.lifecycle};
  const h=peer.get(m.view.actor)?.available(m.view,m.t)??[];
  if(h.length)count(stats,'with-retained-peer-state');
  const z=peerInquiry(entry,model,scope,attempts,h);count(stats,z.reason);
  if(z.reason==='eligible'){
   offers.push({t:m.t,actor:m.view.actor,...z});
  }
  if(h.length&&['eligible','no-better-own-evidence','no-near-tie','already-tried-target','already-own-custody','preserve-known-success'].includes(z.reason))diagnostics.push({t:m.t,actor:m.view.actor,result:z,h});
 }
 runs.push({dir,i,input:hash({contacts:j.contacts,menus:j.menus,decisions:j.decisions,frames:j.frames}),stats,offers,diagnostics});
}
const total={};for(const r of runs)for(const [k,v] of Object.entries(r.stats))total[k]=(total[k]??0)+v;
const compact={sites:runs.length,gateSites:runs.filter(r=>r.offers.length).length,gates:runs.reduce((s,r)=>s+r.offers.length,0),total,runs:runs.map(r=>({dir:r.dir,i:r.i,input:r.input,stats:r.stats,offers:r.offers,diagnostics:r.diagnostics.length}))};
fs.writeFileSync('attention-audit.json',JSON.stringify({compact,runs},null,2)+'\n');
fs.writeFileSync('attention-compact.json',JSON.stringify(compact,null,2)+'\n');
console.log(JSON.stringify({sites:compact.sites,gateSites:compact.gateSites,gates:compact.gates,total,eligible:compact.runs.filter(r=>r.offers.length).map(r=>({dir:r.dir,i:r.i,first:r.offers[0]}))},null,2));
