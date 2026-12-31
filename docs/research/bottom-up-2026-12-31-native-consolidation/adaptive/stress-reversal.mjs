import fs from 'node:fs';import a from 'node:assert/strict';import {createReliableConsolidation} from './reliable-consolidation.mjs';
const labels=['positive','negative'],m=createReliableConsolidation('a','s',0,labels,(_,r)=>r.record),sums={},rows=[];let checks=0;
function score(k,p,y){const z=sums[k]??={n:0,brier:0};z.n++;z.brier+=p.reduce((s,x,i)=>s+(x-(i===y?1:0))**2,0)/2;}
for(let i=1;i<=192;i++){
 const r={actor:'a',session:'s',epoch:0,scene:'v',target:'t'+i,cue:'same',motor:'touch',sequence:i,event:i,startedAt:i*2,at:i*2+1,paid:1,effect:i<=96?'positive':'negative'};
 const q={...r,at:r.startedAt},p=m.predict(q),y=labels.indexOf(r.effect),phase=i<=96?'initial':i<=112?'first16-after-reversal':'later-after-reversal';
 let scores={recent:p.baseline.hierarchical.probabilities,archive:p.consolidated.probabilities,reliable:p.reliable.probabilities};
 for(let [k,v] of Object.entries(scores))score(phase+':'+k,v,y);
 rows.push({i,phase,truth:r.effect,scores,weight:p.reliable.weight,evidence:p.reliable.events});
 a(m.receive({completion:{token:{actor:'a',session:'s',epoch:0,sequence:i},eventId:i},request:{type:'touch',targetId:r.target},record:r}));checks++;
}
for(const z of Object.values(sums))z.brier/=z.n;
const result={checks,metrics:sums,rows};fs.writeFileSync('stress-reversal-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,metrics:sums,weights:rows.filter(r=>[65,80,96,97,100,104,112,120,160,192].includes(r.i)).map(r=>({i:r.i,w:r.weight}))},null,2));
