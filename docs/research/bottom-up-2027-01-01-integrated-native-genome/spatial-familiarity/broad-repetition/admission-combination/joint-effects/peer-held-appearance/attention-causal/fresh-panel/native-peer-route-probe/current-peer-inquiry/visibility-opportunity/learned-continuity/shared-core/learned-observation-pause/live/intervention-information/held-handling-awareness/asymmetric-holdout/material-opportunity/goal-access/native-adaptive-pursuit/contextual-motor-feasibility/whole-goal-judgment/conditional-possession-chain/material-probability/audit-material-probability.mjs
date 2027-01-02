import fs from 'node:fs';import a from 'node:assert/strict';import {createPrivateOutputStateMemory} from './private-output-state-memory-v2.mjs';import {attestOutputState} from './native-output-state-port.mjs';
const [out,...files]=process.argv.slice(2),K=['actor','session','epoch','scene'];let checks=0;const results=[];
for(const file of files){const d=JSON.parse(fs.readFileSync(file)),events=[],models=new Map();
 for(const c of d.contacts){const r=attestOutputState(c.actorId,c);if(!r||r.kind!=='source-effect')continue;events.push({kind:'query',at:r.startedAt,r},{kind:'receipt',at:r.endedAt,r});}events.sort((a,b)=>a.at-b.at||(a.kind==='receipt'?1:-1));
 const rows=[];for(const x of events){const r=x.r,s=Object.fromEntries(K.map(k=>[k,r[k]])),key=JSON.stringify(s);if(!models.has(key)){let permit=null;const m=createPrivateOutputStateMemory(s,(_,e)=>permit===e?e:null);models.set(key,{m,receive(e){permit=e;try{return m.receive(e)}finally{permit=null}}});}const m=models.get(key);
 if(x.kind==='receipt'){a.equal(m.receive(r).reason,'retained-own-observed-state');checks++;continue;}
 const q=m.m.readMaterialProbability({...s,at:x.at,target:r.target,cue:r.cue,detail:r.detail,motor:r.motor});a.equal(q.authority,false);checks++;
 if(!q.general.n&&!q.exact.count)continue;
 for(const id of [...q.general.events,...q.current.events,...q.matchingDetail.events,...q.exact.events]){const e=m.m.inspect().find(x=>x.event===id);a.ok(e&&e.endedAt<x.at&&e.actor===r.actor);checks++}
 rows.push({actor:r.actor,at:x.at,target:r.target,motor:r.motor,actual:r.state==='unchanged'?0:1,motorP:q.motorProbability,cueP:q.cueProbability,detailP:q.detailProbability,fullP:q.probability,distinct:q.general.n,exact:q.exact.count});
 }
 const brier=(xs,k)=>xs.reduce((s,r)=>s+(r[k]-r.actual)**2,0),summ=xs=>({n:xs.length,motor:brier(xs,'motorP'),cue:brier(xs,'cueP'),detail:brier(xs,'detailP'),full:brier(xs,'fullP'),neutral:xs.length*.25});const result={seed:d.site.ecologySeed,mode:d.mosaicArm,seconds:d.seconds,all:summ(rows),exact:summ(rows.filter(x=>x.exact>0)),newSource:summ(rows.filter(x=>x.exact===0)),rows};results.push(result);console.log(JSON.stringify({...result,rows:undefined}));
}
const total={checks,lives:results.length};for(const k of ['all','exact','newSource']){total[k]={};for(const j of ['n','motor','cue','detail','full','neutral'])total[k][j]=results.reduce((s,r)=>s+r[k][j],0);}
fs.writeFileSync(out,JSON.stringify({total,lives:results},null,2)+'\n');console.log(JSON.stringify(total));
