import a from 'node:assert/strict';import {createContextForecast,RULES,brier} from './context-forecast.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;};const ok=x=>{a.ok(x);checks++;};
const create=()=>createContextForecast('aster','s',0,['sensation'],(_,e)=>e?.verified?e.record:null);
const q=(i,value='one',cue='left',at=i*10,lifecycle='AWAKE')=>({actor:'aster',session:'s',epoch:0,sequence:i,at,lifecycle,body:{sensation:value},context:{opaque:cue,constant:'same'}});
const m=create(),send=r=>m.observe({verified:true,record:r});
eq(m.observe(q(1)),null);eq(send({...q(1),actor:'mira'}),null);eq(send({...q(1),epoch:2}),null);eq(send({...q(1),session:'elsewhere'}),null);
let z=send(q(1));eq(z.forecast.estimates.sensation.chosen,null);eq(z.forecast.estimates.sensation.experts,[]);
eq(send(q(1)),null);eq(send(q(2,'one','left',9)),null);
for(let i=2;i<=12;i++)send(q(i));
let events=[];for(let i=13;i<=16;i++){const p=send(q(i,'two'));events.push(...p.surprises);}
eq(events.length,1);eq(events[0].type,'novel-body-value');eq(events[0].cause,'unknown');
eq(m.trust(),{}); // constant feature never qualified
const before=m.inspect();const copy=m.inspect();copy[0].body.sensation='fake';eq(m.inspect(),before);
z=send(q(17,'two','right',170,'COLLAPSED'));eq(z.reason,'inactive');eq(m.inspect(),[]);eq(send(q(18,'two','right',169)),null);
z=send(q(18,'one','right',180));eq(z.forecast.estimates.sensation.priorCount,0);
z=send(q(19,'one','right',240));eq(z.forecast.estimates.sensation.priorCount,0);
m.close();eq(send(q(20)),null);
const n=create();let choices=0,staticChoices=0,seenVariation=0;
for(let i=1;i<=300;i++){
 // Synthetic guard only: alternating opaque cues with recurrent deterministic
 // same-state transitions; no meaningful sensory label or innate mapping.
 const phase=i%12,body=phase>=3&&phase<=5?'two':'one',cue=phase<=2?'left':'right';
 const p=n.observe({verified:true,record:q(i,body,cue)});ok(p);const e=p.forecast.estimates.sensation;choices+=Number(e.chosen==='opaque');staticChoices+=Number(e.chosen==='constant');seenVariation+=Number(e.experts.some(x=>x.feature==='opaque'));
 for(const x of e.experts){ok(x.matching>=RULES.matching&&x.other>=RULES.otherMatching);ok(Math.abs(x.probabilities.reduce((a,b)=>a+b,0)-1)<1e-10);}
}
ok(seenVariation>0);ok(choices>0);eq(staticChoices,0);eq(n.inspect().length,RULES.limit);
eq(brier(['x',null],[.8,.2],'never-seen'),1.2800000000000002);n.close();eq(n.inspect(),[]);
console.log(JSON.stringify({checks,syntheticSelected:choices},null,2));
