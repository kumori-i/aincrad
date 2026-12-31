import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {projectBodyChains} from './native-body-chain-port.mjs';
import {createBodyChainMemory} from './body-chain-memory.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {cue} from './peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1;
const panel=[...['active','shadow'].flatMap(m=>[0,1].map(i=>({dir:'native-lifetime',file:'long-'+m+'-'+i+'.json',group:'calibration-'+m,i}))),...[0,1].map(i=>({dir:'native-selective-feature',file:'mixed-shadow-'+i+'.json',group:'fresh-mixed',i}))],runs=[],groups={};let checks=0;
for(const {dir,file,group,i} of panel){
 const j=read('../'+dir+'/'+file),stats={},queries=[],feedback=[];
 for(const n of j.final){
  const port=projectBodyChains(n,j.contacts,j.rows);a(port.ok);for(const [k,v] of Object.entries(port.stats))stats[k]=(stats[k]??0)+v;
  const own=port.records;feedback.push(...own);
  const scopes=new Map(),cursor=new Map(),records=new Map();
  for(const r of own){const k=JSON.stringify([r.actor,r.session,r.epoch]);if(!records.has(k))records.set(k,[]);records.get(k).push(r);}
  const contacts=j.contacts.filter(c=>c.actorId===n.id&&['pull','grasp'].includes(c.request.type)).sort((a,b)=>a.t-b.t);
  for(const c of contacts){
   const token=c.completion.token,k=JSON.stringify([token.actor,token.session,token.epoch]),rs=records.get(k)??[];
   if(!scopes.has(k)){const witness=new Map(rs.map(r=>[r.recognitionEvent,r]));scopes.set(k,createBodyChainMemory(token.actor,token.session,token.epoch,(actor,id)=>witness.get(id)));cursor.set(k,0);}
   const model=scopes.get(k),at=c.start.elapsed;
   while(cursor.get(k)<rs.length&&rs[cursor.get(k)].recognizedAt<at){const k0=cursor.get(k),r=rs[k0];a.deepEqual(model.receive(r.recognitionEvent),r);cursor.set(k,k0+1);checks++;}
   const source=c.start.objects.find(o=>o.id===c.request.targetId&&o.scene===c.start.scene),key=cue(source);
   if(!key){inc(stats,'no-source-cue');continue;}
   const q={actor:n.id,session:token.session,epoch:token.epoch,scene:c.start.scene,sourceTarget:c.request.targetId,sourceCue:key,firstMotor:c.request.type,at},z=model.expect(q);a(z&&!z.guaranteed);
   inc(stats,'acquisition-queries');
   const eligible=z.paths.flatMap(p=>Object.entries(p.effects).filter(([,e])=>e.reason==='conditional-relief').map(([need,e])=>({need,outputCue:p.outputCue,secondMotor:p.secondMotor,...e})));
   // Independent verification of every support against canonical actual
   // receipt, scope, distinct source and earlier recognition time.
   for(const p of eligible){a(p.supports.length>=2&&new Set(p.supports.map(s=>s.sourceTarget)).size===p.supports.length&&!p.harms.length);
    for(const s of p.supports){const r=rs.find(r=>r.recognitionEvent===s.recognitionEvent);a(r&&r.recognizedAt<at&&r.actor===q.actor&&r.session===q.session&&r.epoch===q.epoch&&r.scene===q.scene&&r.sourceTarget!==q.sourceTarget&&r.sourceCue===q.sourceCue&&r.firstMotor===q.firstMotor&&r.outputCue===p.outputCue&&r.secondMotor===p.secondMotor&&r[p.need]==='easing');checks++;}
   }
   a(model.inspect().length<=64);checks++;
   if(!eligible.length){inc(stats,'no-conditional-expectation');continue;}
   inc(stats,'conditional-acquisition-query');
   const physical=classifyTypedOutcome(n.id,c),actual=rs.filter(r=>r.firstEvent===c.completion.eventId);
   const output=physical.ok&&(physical.effect==='material-detached'?physical.evidence.successor:physical.effect==='custody-acquired'?physical.evidence.sourceAfter:null);
   const outcomes=eligible.map(p=>{
    const matching=actual.filter(r=>r.outputCue===p.outputCue&&r.secondMotor===p.secondMotor&&r.recognizedAt>at);
    const evidence=matching.filter(r=>r[p.need]==='easing'&&r.effect!=='discomfort'&&r.pain==='none');
    let status=evidence.length?'observed-conditional-relief':matching.some(r=>r.effect==='discomfort'||r.pain!=='none')?'observed-adverse':matching.length?'observed-other-feedback':physical.ok&&physical.effect==='observed-nondetachment'?'acquisition-nondetachment':!physical.ok?'acquisition-unknown':!output||cue(output)!==p.outputCue?'different-output':'no-retained-matching-feedback';
    inc(stats,'path:'+status);return {...p,status,feedback:evidence.map(r=>({recognitionEvent:r.recognitionEvent,recognizedAt:r.recognizedAt,sourceTarget:r.sourceTarget}))};
   });
   queries.push({t:c.t,actor:n.id,q,physical:physical.ok?physical.effect:physical.reason,actualFirstEvent:c.completion.eventId,outcomes});
  }
 }
 const r={dir,file,group,i,inputHash:hash({contacts:j.contacts,rows:j.rows,final:j.final.map(n=>({id:n.id,epoch:n.epoch,experience:n.experience,experiments:n.discovery.experiments,effects:n.discovery.effects}))}),stats,feedback,queries};
 runs.push(r);const agg=groups[group]??={};for(const[k,v]of Object.entries(stats))agg[k]=(agg[k]??0)+v;
}
const compact={checks,streams:runs.length,groups,runs:runs.map(({feedback,queries,...r})=>({...r,firstConditional:queries[0]??null,firstSuccessful:queries.find(q=>q.outcomes.some(p=>p.status==='observed-conditional-relief'))??null,feedbackCount:feedback.length,queryCount:queries.length})),rawHash:hash(runs)};
fs.writeFileSync('body-chain-results.json',JSON.stringify({compact,runs},null,2)+'\n');fs.writeFileSync('body-chain-compact.json',JSON.stringify(compact,null,2)+'\n');
console.log(JSON.stringify({checks,groups,rawHash:compact.rawHash},null,2));
