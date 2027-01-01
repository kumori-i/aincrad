import a from 'node:assert/strict';import {createOwnOutputContinuity,OUTPUT_CONTINUITY_RULES} from '../experimental/own-output-continuity.mjs';
const scope={actor:'A',session:'s',epoch:0,scene:'w'},origin=(event,output,extra={})=>({...scope,source:'source'+event,sourceCue:'s',output,outputCue:'o',motor:'m',outputState:'loose',event,started:event*2,at:event*2+1,paid:1,...extra});
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;},ok=x=>{a.ok(x);checks++;};
const m=createOwnOutputContinuity(scope,(_,e)=>e,(_,e)=>e),sample=(t,rows,extra={})=>({...scope,t,at:t,awake:true,rows,...extra}),visible=(output)=>({output,status:'visible',cue:'o',position:{x:1,y:1}}),unknown=output=>({output,status:'unknown'}),held=output=>({output,status:'held'});
eq(m.query({...scope,t:1,output:'o'}),null);eq(m.originate(origin(1,'o')),origin(1,'o'));eq(m.ids(),['o']);
eq(m.originate(origin(1,'duplicate')),null);eq(m.originate(origin(2,'o')),null);eq(m.originate(origin(2,'x',{outputState:'held'})),null);
const before=m.inspect();
for(const bad of [null,sample(4,[]),sample(4,[unknown('stranger')]),sample(4,[unknown('o'),unknown('o')]),sample(4,[{...visible('o'),position:{x:NaN,y:0}}]),sample(4,[{...visible('o'),cue:''}]),sample(4,[{...held('o'),position:{x:0,y:0}}]),sample(4,[visible('o')],{awake:false}),sample(4,[unknown('o')],{actor:'B'}),sample(4,[unknown('o')],{session:'b'}),sample(4,[unknown('o')],{epoch:1}),sample(4,[unknown('o')],{scene:'q'}),sample(2,[unknown('o')]),sample(-1,[unknown('o')])]){eq(m.observe(bad),null);eq(m.inspect(),before);}
eq(m.observe(sample(4,[visible('o')])).length,1);eq(m.observe(sample(4,[held('o')])),null);
eq(m.observe(sample(5,[visible('o')])).length,0);eq(m.observe(sample(6,[unknown('o')])).length,1);eq(m.observe(sample(7,[held('o')])).length,1);
const q=m.query({...scope,t:8,output:'o'});eq(q.lastStatus,'held');eq(q.unknown,1);eq(q.observedVisible,2);eq(q.observedHeld,1);eq(q.continuityGuaranteed,false);eq(m.query({...scope,t:7,output:'o'}),null);eq(m.query({...scope,t:8,output:'o',actor:'B'}),null);
eq(m.originate(origin(3,'new')),origin(3,'new'));eq(m.observe(sample(8,[unknown('o'),visible('new')])).length,2);
const snap=m.inspect();snap[0].segments[0].status='hidden';eq(m.inspect()[0].segments[0].status,'visible');
for(let t=9;t<9+OUTPUT_CONTINUITY_RULES.segments+3;t++)ok(m.observe(sample(t,[t%2?held('o'):unknown('o'),unknown('new')])));
eq(m.inspect()[0].segments.length,OUTPUT_CONTINUITY_RULES.segments);
const cap=createOwnOutputContinuity(scope,(_,e)=>e,(_,e)=>e);for(let i=1;i<=OUTPUT_CONTINUITY_RULES.outputs+1;i++)ok(cap.originate(origin(i,'x'+i)));eq(cap.ids().length,OUTPUT_CONTINUITY_RULES.outputs);eq(cap.ids().includes('x1'),false);
m.close();eq(m.query({...scope,t:999,output:'o'}),null);eq(m.observe(sample(999,[unknown('o')])),null);eq(m.originate(origin(999,'closed')),null);eq(m.ids(),[]);
console.log(checks+' own-output observation boundaries passed');
