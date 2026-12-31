import a from 'node:assert/strict';import {createSelectiveFeaturePredictor} from '../experimental/selective-feature.mjs';const appearanceKeys=['shape','color','texture'];const appearanceFeatures=cue=>{try{const f=JSON.parse(cue);return Array.isArray(f)&&f.length===3?Object.fromEntries(appearanceKeys.map((k,i)=>[k,f[i]])):null;}catch{return null;}};
const actor='a',session='s',epoch=0,labels=['detach','hold','none'],proof=(_,c)=>c.proof;
const g=createSelectiveFeaturePredictor(actor,session,epoch,labels,proof,appearanceKeys,appearanceFeatures);
const cue=(shape,color,texture)=>JSON.stringify([shape,color,texture]),red=cue('red-shape','red','rough'),green=i=>cue('shape-'+i,'green','texture-'+i);
const q=(cue,target='new',at=1000,sequence=500,motor='touch',scene='world')=>({actor,session,epoch,scene,target,cue,motor,at,sequence});
const receipt=(i,target,cue,effect,motor='touch',scene='world')=>{const token={actor,session,epoch,sequence:i};return {request:{type:motor,targetId:target},completion:{token,eventId:i},proof:{...token,scene,target,cue,motor,event:i,startedAt:i*2,at:i*2+1,paid:1,effect}};};
let n=0;const check=f=>{f();n++},abstains=x=>a.deepEqual(x.featureSelective,x.hierarchical.probabilities);
check(()=>abstains(g.predict(q(green(0)))));
for(let i=1;i<=6;i++)g.receive(receipt(i,'red'+i,red,'none'));
g.receive(receipt(7,'g1',green(1),'detach'));
check(()=>abstains(g.predict(q(green(2))))); // zero reliability
g.receive(receipt(8,'g2',green(2),'detach'));
check(()=>abstains(g.predict(q(green(3))))); // one reliability target
g.receive(receipt(9,'g3',green(3),'detach'));
let z=g.predict(q(green(4))),e=z.selectiveExperts.find(e=>e.key==='color');
check(()=>a(e.supported));check(()=>a.equal(e.value,'green'));check(()=>a.deepEqual(e.calibrationTargets,['g2','g3']));check(()=>a(e.logRatio>0&&e.weight>0));check(()=>a(z.featureSelective[0]>z.hierarchical.probabilities[0]));
check(()=>abstains(g.predict(q(green(5),'g2')))); // current target cannot supply calibration
check(()=>abstains(g.predict(q(green(5),'new',18,9)))); // before second receipt
check(()=>abstains(g.predict(q(green(5),'new',1000,500,'other'))));
check(()=>abstains(g.predict(q(green(5),'new',1000,500,'touch','other'))));
check(()=>abstains(g.predict(q(cue('x','blue','new')))));
for(const [k,v] of [['actor','foreign'],['session','foreign'],['epoch',1],['sequence',0],['at',Infinity]])check(()=>a.equal(g.predict({...q(green(4)),[k]:v}),null));
check(()=>{const p=g.predict(q(green(4)));p.selectiveExperts[0].probabilities[0]=999;a.notEqual(g.predict(q(green(4))).selectiveExperts[0].probabilities[0],999);});
check(()=>a.equal(g.receive(receipt(9,'g3',green(3),'detach')),null));
check(()=>a.equal(g.receive({...receipt(10,'g4',green(4),'detach'),completion:{token:{actor:'foreign',session,epoch,sequence:10},eventId:10}}),null));
check(()=>a.equal(g.receive(receipt(10,'g4',green(4),'unknown')),null));
for(let i=10;i<=80;i++)g.receive(receipt(i,'n'+i,red,'none'));
check(()=>a.equal(g.inspect().length,64));check(()=>a.equal(g.inspectCalibration().length,64));
check(()=>abstains(g.predict(q(green(4))))); // evidence evicted
check(()=>{g.close();a.equal(g.predict(q(green(4))),null);a.equal(g.inspect().length,0);a.equal(g.receive(receipt(81,'a',green(5),'detach')),null)});
console.log(n+' selective feature guards passed');
