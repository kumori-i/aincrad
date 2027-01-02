import a from 'node:assert/strict';import {createNativeCustodyRelationPort as create} from './native-custody-relation-port.mjs';
const scope={actor:'a',session:'life',epoch:1},s={...scope,scene:'v'},p={x:0,y:0},bp={x:10,y:0},look={shape:'round',color:'cream',texture:'smooth'},port=create(scope);
let seq=0,rs=0,event=0;
function f(t,id,rel,role='own'){const x={...s,t,awake:true,position:p,objects:rel==='scene'?[{id,scene:'v',motion:'still',count:1,appearance:look,position:p}]:[],own:{id:'a',position:p,grips:[],handling:{visibility:'still'}},peer:{id:'b',position:bp,grips:[],handling:{visibility:'still'}}};if(rel==='body')x[role].grips=[{visibility:'occupied',position:role==='own'?p:bp,body:{id,appearance:look}}];return x;}
function episode(id,window,from,to,delta,alter=false){
 const start=window-60,finish=window+10,token={session:'life',actor:'a',epoch:1,sequence:++seq},action={type:delta===1?'grasp':delta===-1?'release':'inspect_object',targetId:id},startPos={scene:'v',epoch:1,at:start/60,position:p},finishPos={...startPos,at:finish/60},eid=++event;
 const request={kind:'request',token,start:startPos,recordSequence:++rs},dispatch={kind:'dispatch-return',token,normalizedRequest:action,admitted:true,threw:false,synchronousCompletion:false,result:{ok:true},recordSequence:++rs},result={ok:true,code:'physical',durationSeconds:1,...(delta===1?{materialId:id}:{})},completion={kind:'completion',token,request:action,link:'exact-active-or-synchronous-request',result,eventId:eid,end:finishPos,recordSequence:++rs};
 const b={...s,t:start,at:start/60,phase:'decision',action,inventory:from==='body'?[id]:[]},e={...s,t:finish,at:finish/60,phase:'completion',action,inventory:to==='body'?[id]:[],receipt:{token,eventId:eid,result:alter?{...result,ok:false}:result}};
 port.capture(start,request,[b]);port.capture(start,dispatch,[b]);port.frame(f(window,id,from));port.capture(finish,completion,[e]);port.frame(f(window+15,id,to));
}
for(let i=0;i<4;i++)episode('held'+i,120+i*120,'scene','body',1);
for(let i=0;i<4;i++)episode('loose'+i,600+i*120,'body','scene',-1);
episode('stable',1150,'scene','scene',0);
episode('invalid',1300,'scene','body',1,true);
a.equal(port.finish().training.length,9);
port.frame(f(1500,'new','scene','peer'));port.frame(f(1515,'new','body','peer'));
const q=port.finish().queries.at(-1);a.equal(q.observation.subject,'b');a.equal(q.observation.target,'new');a.equal(q.delta,1);a.equal(q.local.distinct,4);a.equal(q.probabilities[2],5/7);
a.ok(port.finish().training.every(x=>x.record.subject==='a'&&x.record.actor==='a'));
a.equal(port.finish().excluded['unverified-own-paid-delta'],1);
port.close();console.log('Native private paid delta, own sensor window, peer-only forecast, neutral and unlinked receipt checks passed');
