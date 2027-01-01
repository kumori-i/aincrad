import fs from 'node:fs';import a from 'node:assert/strict';import {createBodyTransitionPredictor} from './body-transition.mjs';
const rows=JSON.parse(fs.readFileSync(process.argv[2])),results=[],key=x=>JSON.stringify(x);
const totals=()=>({n:0,changes:0,score:{persistence:0,general:0,state:0,control:0,action:0},changedScore:{persistence:0,general:0,state:0,control:0,action:0},unchangedScore:{persistence:0,general:0,state:0,control:0,action:0},directional:0,correct:0,wrong:0,actualUnchanged:0});
const accum=(s,z,y,after)=>{s.n++;s.changes+=y;for(const k of Object.keys(s.score)){const p=k==='persistence'?0:z[k],loss=(p-y)**2;s.score[k]+=loss;s[y?'changedScore':'unchangedScore'][k]+=loss;}if(z.direction!==null){s.directional++;if(z.direction===after)s.correct++;else{s.wrong++;if(!y)s.actualUnchanged++;}}};
const done=rows.samples;const actors=[...new Set(done.map(r=>key([r.actor,r.token.session,r.token.epoch])))];
const all=totals(),byDimension={},byVerb={},directional=[];
for(const scope of actors){const rs=done.filter(r=>key([r.actor,r.token.session,r.token.epoch])===scope).sort((a,b)=>a.at-b.at||a.token.sequence-b.token.sequence);const first=rs[0],mem=createBodyTransitionPredictor(first.actor,first.token.session,first.token.epoch,(_,e)=>e),s=totals();let received=0;
 for(const r of rs){
  const q={actor:r.actor,token:r.token,scene:r.scene,at:r.at,verb:r.verb,bodyBefore:r.bodyBefore};
  const p=mem.predict(q);a.ok(p);a.ok(p.priorCount<=received);const previous=mem.inspect();a.ok(previous.every(x=>x.ended<=r.at));
  for(const [dimension,z] of Object.entries(p.estimates)){const after=r.bodyAfter[dimension],y=Number(z.from!==after);for(const k of ['general','state','control','action'])a.ok(Number.isFinite(z[k])&&z[k]>=0&&z[k]<=1);
   accum(all,z,y,after);accum(s,z,y,after);accum(byDimension[dimension]??=totals(),z,y,after);accum(byVerb[r.verb]??=totals(),z,y,after);if(z.direction!==null)directional.push({actor:r.actor,sequence:r.token.sequence,at:r.at,verb:r.verb,dimension,from:z.from,predicted:z.direction,actual:after,actionProbability:z.action,priorChanges:z.changedCount});
  }
  a.deepEqual(mem.receive(r),r);received++;
 }
 results.push({actor:first.actor,epoch:first.token.epoch,episodes:received,metrics:s});
}
const output={source:rows.counts,episodes:done.length,metrics:all,actors:results,byDimension,byVerb,directional};fs.writeFileSync(process.argv[3],JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify({episodes:done.length,metrics:all,directional},null,2));
