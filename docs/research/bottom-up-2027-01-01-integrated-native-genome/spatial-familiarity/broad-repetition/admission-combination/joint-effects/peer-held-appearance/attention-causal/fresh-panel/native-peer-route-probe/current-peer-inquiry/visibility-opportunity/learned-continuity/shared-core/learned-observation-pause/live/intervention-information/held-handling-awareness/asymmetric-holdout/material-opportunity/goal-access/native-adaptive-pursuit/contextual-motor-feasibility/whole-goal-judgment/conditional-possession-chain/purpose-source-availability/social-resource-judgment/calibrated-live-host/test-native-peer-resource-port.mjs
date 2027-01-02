import assert from 'node:assert/strict';
import {createNativePeerResourcePort as create} from './native-peer-resource-port.mjs';
const scope={actor:'a',session:'s',epoch:0},p=create(scope),appearance={shape:'rough oval',color:'green',texture:'rough'},scene='valley',still={visibility:'still'},handling=(id,i)=>({visibility:'handling',geometry:{body:{x:10,y:0},hands:[{x:15+i,y:i},{x:2,y:3}]},item:{id,appearance,position:{x:15+i,y:i},outlineRadius:2}});
function frame(t,own=still,peer=still,ids=[]){p.frame({t,actor:'a',epoch:0,scene,at:t/60,position:{x:0,y:0},awake:true,peer:{id:'b',position:{x:10,y:0}},objects:ids.map(id=>({id})),grips:[{slot:0,visibility:'empty'},{slot:1,visibility:'empty'}]},{t,actor:'a',epoch:0,scene,own,peer});}
function capture(n,t){
 const id='own'+n,token={actor:'a',session:'s',epoch:0,id:n},req={type:'sample',targetId:id},start={at:t/60,epoch:0,scene},end={at:(t+75)/60,epoch:0,scene},seq=n*3;
 p.capture(t,{kind:'request',token,start,recordSequence:seq,request:req});
 p.capture(t,{kind:'dispatch-return',token,admitted:true,threw:false,normalizedRequest:req,recordSequence:seq+1});
 for(let i=1;i<=4;i++)frame(t+i*15,handling(id,i));
 p.capture(t+75,{kind:'completion',token,request:req,result:{ok:true,durationSeconds:1,ingestionId:'ingestion'+n,finishedMaterial:true},link:'exact-active-or-synchronous-request',eventId:n,recordSequence:seq+2,end},{...scope,scene,kind:'own-completed-consumption',target:id,event:n,ingestion:'ingestion'+n,paid:1,at:end.at});
 frame(t+90);
}
for(let n=1;n<=4;n++)capture(n,n*120);
assert.equal(p.finish().training.length,4);
frame(600);for(let i=1;i<=4;i++)frame(600+i*15,still,handling('peer-object',i));frame(675);frame(690);
const x=p.finish();assert.equal(x.queries.length,1);assert.equal(x.queries[0].prediction.pose.probability,5/6);assert.equal(x.queries[0].prediction.extent.probability,5/6);
frame(705,still,still,['peer-object']);assert.equal(p.finish().sights[0].result,'reopened-by-positive-sight');
frame(750);for(let i=1;i<=4;i++)frame(750+i*15,still,handling('peer-other',i));frame(825,still,still,['peer-other']);frame(840);
assert.equal(p.finish().queries.length,1);
p.close();console.log('6 live private receipt, prediction, occlusion and sight checks passed');
