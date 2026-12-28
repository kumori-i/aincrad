import a from 'node:assert/strict';import {directRank} from './direct-rank.mjs';import {createSocialObserver} from './social-observer.mjs';import {cue} from './peer-cue.mjs';import {createMotionMemory,readGeometry,distance} from './motion-memory.mjs';import {bodyShape,projectMotor,sceneMotor} from './motor-presentation.mjs';
const o={id:'object:1',scene:'valley',position:{x:10,y:0},appearance:{shape:'shape',color:'color',texture:'texture'},count:4,motion:'still'};
const e={t:105,view:{actor:'mira',epoch:0,scene:'valley',position:{x:0,y:0},objects:[o]},body:{sleep:'awake'},lifecycle:'AWAKE',records:[],tried:[],trace:{selected:0,sequence:-1,freeHand:-1,choices:[{action:{type:'inspect_object',targetId:o.id},score:8},{action:{type:'pull',targetId:o.id},score:7}]}};
const h={q:{reason:'visible-change-near-peer',observer:'mira',peer:'aster',epoch:0,scene:'valley',source:o.id,appearance:cue(o),anchor:o.position,t:90},body:{reason:'observed-source-and-new-carried-body'},prediction:{reason:'tentative-own-motion-match',label:'pull'}};
let n=0;function test(name,f){f();console.log('PASS',name);n++}
test('same-source optional alternative admitted by inference',()=>a.equal(directRank(e,[h]).index,1));
for(const [name,edit] of [
 ['no own learned motion',(x,y)=>y.prediction={label:null,reason:'no-complete-peer-motion'}],['no visible body',(x,y)=>y.body.reason='none'],['no source change',(x,y)=>y.q.reason='none'],['stale',(x,y)=>x.t=812],['prior own matching success',(x,y)=>x.records.push({cue:y.q.appearance})],['prior own attempt',(x,y)=>x.tried.push(o.id)],['unseen',(x,y)=>x.view.objects=[]],['empty',(x,y)=>x.view.objects[0].count=0],['body veto',(x,y)=>x.body.thirst='thirsty'],['scene',(x,y)=>y.q.scene='cave'],['epoch',(x,y)=>y.q.epoch=1],['foreign observer',(x,y)=>y.q.observer='other'],['native base different target',(x,y)=>x.trace.choices[0].action.targetId='object:2'],['different offered target',(x,y)=>x.trace.choices[1].action.targetId='object:2'],['protected sequence',(x,y)=>x.trace.sequence=0],['protected freehand',(x,y)=>x.trace.freeHand=1],['strict score bound',(x,y)=>x.trace.choices[1].score=6.5],['already native command',(x,y)=>x.trace.choices[0].action.type='pull'],['not within reach',(x,y)=>{x.view.objects[0].position.x=81;y.q.anchor.x=81}],['shifted source',(x,y)=>x.view.objects[0].position.x=20]
])test(name,()=>{const x=structuredClone(e),y=structuredClone(h);edit(x,y);a.equal(directRank(x,[y]),null)});
test('observer cannot receive foreign receipt',()=>{const m=createSocialObserver('mira');a.throws(()=>m.step({actor:'mira'},[{actorId:'aster'}],[]))});
const sample=(r,t,dx=0,dy=0,rot=0)=>({t,geometry:{body:{x:dx,y:dy},hands:[-4,4].map(k=>({x:dx+r*Math.cos(rot)-k*Math.sin(rot),y:dy+r*Math.sin(rot)+k*Math.cos(rot)}))}});
const seg=(vs,begin,peer='mira',dx=0,dy=0,rot=0)=>({observer:'mira',peer,epoch:0,scene:'valley',begin,first:begin+15,last:begin+60,end:begin+75,samples:vs.map((x,i)=>sample(x,begin+(i+1)*15,dx,dy,rot))});
const v=[3,20,10,3],z=[3,-10,20,3],proof=(s,label,event)=>({actor:'mira',epoch:0,scene:'valley',end:s.end,event,command:label});
function trained(){const m=createMotionMemory('mira',0,'valley'),x=seg(v,0),y=seg(z,75);a.ok(m.remember(x,proof(x,'alpha',1)).ok);a.ok(m.remember(y,proof(y,'beta',2)).ok);return m}
test('rotation/translation invariant own geometry',()=>a.ok(distance(readGeometry(seg(v,0).samples),readGeometry(seg(v,0,'mira',100,50,1.1).samples))<1e-9));
test('arbitrary learned motor labels',()=>{const m=trained();a.equal(m.recognize(seg(v,200,'aster')).label,'alpha');a.equal(m.recognize(seg(z,200,'aster')).label,'beta')});
test('cold start abstains',()=>a.equal(createMotionMemory('mira',0,'valley').recognize(seg(v,200,'aster')).label,null));
test('strict history before peer onset',()=>a.equal(trained().recognize(seg(v,150,'aster')).label,null));
test('no movement abstains',()=>a.equal(trained().recognize({...seg(v,200,'aster'),samples:[]}).label,null));
test('foreign action cannot teach own motion',()=>{const m=trained(),x=seg(v,200,'aster');a.equal(m.remember(x,proof(x,'alpha',3)).ok,false)});
test('geometry has no semantic label',()=>a.deepEqual(Object.keys(bodyShape({x:0,y:0},{x:30,y:0},.5,'pull')).sort(),['body','hands']));
test('unpaid fabricated action not presented',()=>a.deepEqual(sceneMotor({id:'aster',position:{x:0,y:0},lifecycle:'AWAKE',scene:'valley',active:{kind:'interaction',request:{type:'pull',targetId:'object:1'},seconds:5,worked:2,startScene:'valley',startPosition:{x:0,y:0}}},{}),{visibility:'unknown'}));
console.log(n+' reconstructed guards passed');
