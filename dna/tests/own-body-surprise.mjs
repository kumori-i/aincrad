import a from 'node:assert/strict';import {createOwnBodySurprise,BODY_SURPRISE_RULES as R} from '../experimental/own-body-surprise.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;};const ok=x=>{a.ok(x);checks++;};
const make=(i,actual='steady',resolved=[],at=i*10,lifecycle='AWAKE')=>({actor:'aster',session:'s',epoch:0,sequence:i,at,lifecycle,body:{energy:actual},resolved});
const receipt=(at,from='steady',actual='low',p=.1,known=true,matchedCount=10)=>({at:at-30,ended:at,before:{energy:from},after:{energy:actual},estimates:{energy:{states:known?[from,actual,null]:[from,null],learned:known?[1-p-.01,p,.01]:[1-p,p],matchedCount}}});
const begin=()=>createOwnBodySurprise('aster','s',0,(_,x)=>x?.verified?x.record:null),m=begin(),send=q=>m.observe({verified:true,record:q});
eq(m.observe(make(1)),null);eq(send({...make(1),actor:'mira'}),null);eq(send({...make(1),epoch:1}),null);eq(send({...make(1),session:'other'}),null);
eq(send(make(1)).events,[]);eq(send(make(2)).events,[]);eq(send(make(3)).events,[]);
eq(send(make(4,'low',[{...receipt(40),ended:undefined}])),null);eq(send(make(4,'low',[{...receipt(40),ended:39}])),null);
eq(send(make(4,'low',[receipt(40),receipt(40)])),null);
let r=send(make(4,'low',[receipt(40)]));eq(r.events.length,1);eq(r.events[0].type,'unexpected-known-transition');eq(r.events[0].strength,.9);eq(r.events[0].cause,'unknown');
eq(send(make(4,'low',[receipt(40)])),null);eq(send(make(5,'low',[receipt(50)])).events,[]); // same transition's overlapping endpoint
eq(send(make(6,'steady',[receipt(60,'low','steady',.3)])).events,[]);
r=send(make(7,'unseen',[receipt(70,'steady','unseen',.05,false,0)]));eq(r.events.length,1);eq(r.events[0].type,'novel-body-value');eq(r.events[0].probability,null);eq(r.events[0].unknownProbability,.05);
eq(send(make(8,'steady',[receipt(80,'unseen','steady',.01,true,1)])).events,[]); // insufficient prior
eq(send(make(9,'low',[receipt(100)],100)).events,[]); // gap
eq(send(make(10,'low',[],110,'COLLAPSED')).events,[]);
eq(send(make(11,'steady',[receipt(120,'low','steady')],120)).events,[]); // inactive reset
const copied=m.inspect();copied[0].cause='fake';eq(m.inspect()[0].cause,'unknown');
m.close();eq(send(make(12)),null);eq(m.inspect(),[]);
const n=begin();let from='a';for(let i=1;i<90;i++){const actual=i<4?'a':from==='a'?'b':'a',rs=i<4?[]:[receipt(i*10,from,actual,.01,true,20)];ok(n.observe({verified:true,record:make(i,actual,rs)}));from=actual;}
eq(n.inspect().length,R.maxEvents);console.log(JSON.stringify({checks},null,2));
