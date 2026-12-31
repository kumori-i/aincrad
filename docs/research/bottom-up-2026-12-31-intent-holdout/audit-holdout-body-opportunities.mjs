import fs from 'node:fs';
import a from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createBodyChainMemory} from './body-chain-memory.mjs';
import {bodyOpportunity} from './body-relevance-opportunity.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {attest} from './native-prediction-port.mjs';
import {cue} from './peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k)=>o[k]=(o[k]??0)+1,hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const panel=read('fresh-panel.json'),sites=[];
let checks=0;
for(let i=0;i<panel.length;i++){
 const f='fresh-intent-withheld-'+i+'.json';if(!fs.existsSync(f)){sites.push({i,status:'not-yet-run'});continue;}
 const j=read(f);a.deepEqual(j.site,panel[i]);a.equal(j.seconds,960);a.equal(j.proofDiagnostics.length,0);

 const scopeKey=x=>JSON.stringify([x.actor,x.session,x.epoch]);
 const scopes=new Map(),rs=j.chainReceipts;
 for(const x of j.rows){
  const t=x.row.token;if(!t)continue;const k=scopeKey(t);
  if(!scopes.has(k))scopes.set(k,{scope:{actor:t.actor,session:t.session,epoch:t.epoch},start:x.t});
 }
 for(const [k,v] of scopes){
  v.rs=rs.filter(x=>scopeKey(x.record)===k);v.cursor=0;
  const byEvent=new Map(v.rs.map(x=>[x.record.recognitionEvent,x.record]));
  v.memory=createBodyChainMemory(v.scope.actor,v.scope.session,v.scope.epoch,(_,id)=>byEvent.get(id));
  v.known=j.contacts.filter(c=>scopeKey(c.completion.token)===k).flatMap(c=>{
   const r=attest(v.scope.actor,c);return r?[{...r,endTick:c.endTick}]:[];
  });
  v.acquisitions=j.contacts.filter(c=>scopeKey(c.completion.token)===k).flatMap(c=>{
   const p=classifyTypedOutcome(v.scope.actor,c);if(!p.ok)return [];
   const o=p.effect==='material-detached'?p.evidence.successor:p.effect==='custody-acquired'?p.evidence.sourceAfter:null;
   if(!o||!cue(o)||!cue(p.evidence.sourceBefore)||!c.end.inventory.includes(o.id))return [];
   return [{...v.scope,scene:c.start.scene,sourceTarget:c.request.targetId,sourceCue:cue(p.evidence.sourceBefore),firstMotor:c.request.type,firstEvent:p.eventId,outputTarget:o.id,outputCue:cue(o),acquiredAt:p.clock.endedAt,completedTick:c.endTick}];
  });
 }
 const counters={acquisition:{},continuation:{}},eligible=[];
 a.equal(j.menus.length,j.menuBodies.length);
 for(let n=0;n<j.menus.length;n++){
  const m=j.menus[n],b=j.menuBodies[n];a.equal(b.t,m.t);a.equal(b.actor,m.view.actor);
  const vs=[...scopes.values()].filter(v=>v.scope.actor===m.view.actor&&v.scope.epoch===m.view.epoch&&v.start<m.t).sort((a,b)=>b.start-a.start);
  const v=vs[0],entry={...m,trace:{...m.trace,selected:0},body:b.body,lifecycle:b.lifecycle};
  if(!v){for(const kind of Object.keys(counters))inc(counters[kind],'no-existing-scope');continue;}
  while(v.cursor<v.rs.length&&v.rs[v.cursor].t<m.t){
   const r=v.rs[v.cursor++].record;a.deepEqual(v.memory.receive(r.recognitionEvent),r);checks++;
  }
  const own=v.known.filter(r=>r.endTick<m.t&&r.at<m.at).slice(-64),history=j.decisions.filter(d=>d.t<m.t&&d.actor===m.view.actor&&d.epoch===m.view.epoch&&d.t>=v.start).slice(-512);
  const acq=v.acquisitions.filter(r=>r.completedTick<m.t&&r.acquiredAt<m.at);
  for(const kind of Object.keys(counters)){
   const p=bodyOpportunity(entry,v.scope,v.memory,own,history,acq,kind);inc(counters[kind],p.reason);checks++;
   if(p.reason==='eligible'){
    a(p.assessment.support.every(x=>x.supports.every(r=>r.recognizedAt<m.at)));a.equal(m.trace.choices[p.index].action.targetId,m.trace.choices[0].action.targetId);
    const empty=createBodyChainMemory(v.scope.actor,v.scope.session,v.scope.epoch,()=>null);
    a.notEqual(bodyOpportunity(entry,v.scope,empty,own,history,acq,kind).reason,'eligible');checks+=3;
    eligible.push({kind,t:m.t,at:m.at,actor:m.view.actor,body:b.body,base:m.trace.choices[0],proposal:p});
   }
  }
 }
 const actual=j.proposals.filter(p=>['acquisition','continuation'].includes(p.proposal.kind));
 for(const p of actual){a(eligible.some(e=>e.t===p.t&&e.actor===p.actor&&e.kind===p.proposal.kind&&e.proposal.index===p.proposal.index),'live proposal matches prior menu audit');checks++;}
 sites.push({i,menuCount:j.menus.length,liveFeedback:rs.length,counters,eligible,actualProposals:actual.length,scopeCount:scopes.size});
}
const result={checks,sites};fs.writeFileSync('fresh-body-opportunity-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
