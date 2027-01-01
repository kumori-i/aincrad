import a from 'node:assert/strict';import {createRetentionPredictor as make} from './retention-diversity.mjs';
const rec=(i,target='t'+i,cue='common',effect='alpha')=>({actor:'a',session:'s',epoch:0,scene:'x',target,cue,motor:'m',sequence:i,event:i,startedAt:i*2,at:i*2+1,paid:1,effect});
const wrap=r=>({completion:{token:{actor:r.actor,session:r.session,epoch:r.epoch,sequence:r.sequence},eventId:r.event},request:{targetId:r.target,type:r.motor},record:r});
const q=(target='new',cue='rare',seq=1000)=>({actor:'a',session:'s',epoch:0,scene:'x',target,cue,motor:'m',sequence:seq,at:seq*2});
const fifo=make('a','s',0,['alpha','beta','gamma'],(_,c)=>c.record,{limit:8,policy:'fifo'}),d=make('a','s',0,['alpha','beta','gamma'],(_,c)=>c.record,{limit:8,policy:'diverse'});
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;},ok=x=>{a(x);checks++;};
for(let i=1;i<=100;i++){const r=wrap(i===1?rec(i,'first','rare','beta'):rec(i));eq(d.receive(r),fifo.receive(r));eq(d.inspect(),fifo.inspect());ok(d.inspectArchive().length<=8);}
eq(fifo.stats().archived,8);eq(d.stats().archived,8);ok(d.stats().nonFifo>0);ok(!fifo.inspectArchive().some(x=>x[1]==='first'));ok(d.inspectArchive().some(x=>x[1]==='first'));
ok(d.predict(q()).consolidated.specificEvents.includes(1));ok(!d.predict(q('first')).consolidated.specificEvents.includes(1));
eq(d.predict({...q(),actor:'other'}),null);eq(d.receive(wrap({...rec(101),actor:'other'})),null);
eq(d.receive(wrap(rec(101,'first','rare','gamma'))),fifo.receive(wrap(rec(101,'first','rare','gamma'))));ok(!d.inspectArchive().some(x=>x[1]==='first'));ok(d.predict(q()).consolidated.specificEvents.includes(101));ok(!d.predict(q()).consolidated.specificEvents.includes(1));
eq(d.receive(wrap(rec(101))),null);eq(d.receive(wrap({...rec(102),epoch:1})),null);d.close();eq(d.inspectArchive(),[]);eq(d.predict(q()),null);eq(d.receive(wrap(rec(103))),null);
console.log(checks+' diversity retention capacity, rare-neutral class, overwrite, exact recent parity and isolation guards passed');
