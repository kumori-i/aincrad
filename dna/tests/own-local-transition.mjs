import {readFileSync} from 'node:fs';
import a from 'node:assert/strict';import {createOwnLocalTransition as create} from '../experimental.mjs';
const s={actor:'one',session:'local-1',epoch:0,scene:'valley'},cue={id:'feature:1',position:{x:0,y:0},motion:'still',appearance:{shape:'curve',texture:'rough',color:'gray'}},ambient={weather:'rainy',timeOfDay:'dawn',warmth:'cold',wind:'gusty',precipitation:'rain'},f=(at,x,inside=false,extra={})=>({...s,at,position:{x,y:0},awake:true,cues:[structuredClone(cue)],ambient:{...ambient,...(inside?{warmth:'comfortable',wind:'calm',precipitation:'none'}:{})},...extra});
const seq=[f(1,45),f(1.25,38),f(1.5,25,true),f(1.75,38),f(2,45)];
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++};
function run(xs=seq){const m=create(s);for(const x of xs)m.receive(structuredClone(x));return m;}
const m=run();eq(m.inspect().length,1);eq(m.inspect()[0].inside.ambient,['comfortable','calm','none']);eq(m.inspect()[0].before.at,1);eq(m.inspect()[0].after.at,2);
const q={...s,at:3,appearance:['curve','rough','gray'],context:['rainy','dawn'],ambient:['cold','gusty','rain']};
eq(m.recall(q),{expected:['comfortable','calm','none'],support:1,distinctFeatures:1,authority:false});
for(const [key,value] of Object.entries({actor:'peer',session:'some-other',epoch:1,scene:'other',at:1.9,appearance:['other'],context:['clear','dawn'],ambient:['hot','gusty','rain']}))eq(m.recall({...q,[key]:value}),null);
function reject(edit){const xs=structuredClone(seq);edit(xs);eq(run(xs).inspect().length,0);}
reject(x=>x.splice(0,1));reject(x=>x.splice(4,1));reject(x=>x[2].at=8);reject(x=>x[2].awake=false);reject(x=>x[2].actor='peer');reject(x=>x[2].epoch=1);reject(x=>x[2].scene='other');reject(x=>x[2].ambient.weather='clear');reject(x=>x[2].ambient.timeOfDay='morning');reject(x=>x[2].cues=[]);reject(x=>x[2].cues[0].motion='moving');reject(x=>x[2].cues[0].position.x=500);reject(x=>x[2].cues[0].appearance.shape='other');reject(x=>x[2].ambient=ambient);reject(x=>x[4].ambient=x[2].ambient);reject(x=>x[2].cues.push({...x[2].cues[0],id:'second'}));reject(x=>x[4].cues=[]);
const ignored=structuredClone(seq);ignored[2].ambient.shelter='open air';ignored[2].ambient.temperature=-99;eq(run(ignored).inspect(),run().inspect());
const repeated=create(s);for(const x of seq)repeated.receive(structuredClone(x));
for(const x of seq){const y=structuredClone(x);y.at+=3;if(y.at===4.5)y.ambient.warmth='warm';repeated.receive(y);}
eq(repeated.inspect().length,2);eq(repeated.recall({...q,at:6}),null);
const bounded=create(s);for(let i=0;i<70;i++)for(const x of seq){const y=structuredClone(x);y.at+=3*i;bounded.receive(y);}
eq(bounded.inspect().length,64);eq(bounded.inspect()[0].at,20);eq(bounded.recall({...q,at:1000}).support,64);
m.close();eq(m.inspect(),[]);eq(m.recall(q),null);
console.log(checks+' own local transition guards passed');

a.deepEqual(readFileSync(new URL('../experimental/own-local-transition.mjs',import.meta.url)),readFileSync(new URL('../../docs/research/bottom-up-2027-01-01-integrated-native-genome/thermal-recess/live/own-local-transition.mjs',import.meta.url)));
