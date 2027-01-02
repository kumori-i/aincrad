import a from 'node:assert/strict';import {createNativeSocialAccessPort as create} from './native-social-access-port.mjs';
const s={actor:'a',epoch:1,session:'life'},p={x:0,y:0},scene='v',port=create(s);let sequence=0,event=0,recordSequence=0;
function frame(t,target,where='grip'){const f={actor:'a',epoch:1,scene,t,position:p,awake:true,peer:{id:'b'},objectIds:where==='scene'?[target]:[],grips:where==='grip'?[{visibility:'occupied',body:{id:target}}]:[{visibility:'unknown'}]};return port.frame(f,{...f,peer:where==='handling'?{visibility:'handling',item:{id:target}}:{visibility:'unknown'}});}
function receipts(t,target,refused,modify){
 const token={...s,sequence:++sequence},action={type:'grasp',targetId:target},at=t/60,end=refused?t:t+60,pos={scene,epoch:1,at,position:p},e=++event,request={kind:'request',token,start:pos,recordSequence:++recordSequence},done={kind:'completion',token,link:'exact-active-or-synchronous-request',request:action,eventId:e,result:{ok:!refused,code:refused?'unexplained-no-work':'unexplained-work',durationSeconds:refused?0:1},end:{...pos,at:end/60}},dispatch={kind:'dispatch-return',token,admitted:!refused,threw:false,synchronousCompletion:refused,normalizedRequest:refused?null:action,result:{ok:!refused,eventId:e}};
 const middle=refused?[done,dispatch]:[dispatch,done];for(const r of middle)r.recordSequence=++recordSequence;
 const decision={t,actor:'a',epoch:1,at,action,need:'understanding'};
 const rr={request,done,dispatch,decision};if(modify)modify(rr);
 port.capture(t,request,[decision]);for(const r of middle)port.capture(r.kind==='completion'?end:t,r,[]);
}
for(let i=0;i<4;i++){const t=100+i*100;a.ok(frame(t-1,'held'+i,'grip'));receipts(t,'held'+i,true);}
a.ok(frame(499,'new','handling'));const prediction=port.read(scene,{target:'new',motor:'grasp',t:500,position:p});a.equal(prediction.probability,5/6);a.equal(prediction.context.kind,'peer-contact');a.ok(prediction.supported);
a.ok(frame(514,'new','scene'));a.equal(port.read(scene,{target:'new',motor:'grasp',t:515,position:p}).context.kind,'scene-visible');
receipts(515,'new',false);
a.equal(port.finish().results.length,5);a.equal(port.finish().results.at(-1).refused,false);
a.ok(frame(599,'bad','grip'));receipts(600,'bad',true,x=>{x.done.request={...x.done.request,targetId:'different'};});a.equal(port.finish().results.length,5);
a.ok(frame(699,'bad-2','grip'));receipts(700,'bad-2',true,x=>{x.dispatch.result.eventId=9e6;});a.equal(port.finish().results.length,5);
a.ok(frame(799,'bad-3','grip'));receipts(800,'bad-3',true,x=>{x.decision.actor='b';});a.equal(port.finish().results.length,5);
a.ok(frame(900,'late','grip'));a.equal(port.read(scene,{target:'late',motor:'grasp',t:900,position:p}).context.kind,'unresolved');
port.close();
console.log('native access bridge: exact owned request, synchronous no-work, paid completion, positive scene sight, no private peer labels and no same-tick leakage validated');
