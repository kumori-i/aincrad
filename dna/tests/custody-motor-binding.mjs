import a from 'node:assert/strict';
import {bindVisibleCustodyMotor,bindVisibleCustodyMotorWithResolvedIdentity,createTentativeCustodyMotorMemory as make,CUSTODY_MOTOR_BINDING_RULES as R} from '../experimental.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},reject=f=>{a.throws(f);checks++};
const scope={actor:'a',session:'s',epoch:0,scene:'scene'},appearance={shape:'rod',color:'blue',texture:'rough'},cue=JSON.stringify(['rod','blue','rough']),pos={x:0,y:0},src={id:'o1',scene:'scene',motion:'still',appearance,position:pos,count:1},other={...src,id:'o2',position:{x:1,y:0}};
const h={reason:'visible-custody-transition',observer:'a',peer:'b',epoch:0,scene:'scene',begin:45,t:60,at:1,source:'o1',cue,anchor:pos,slot:0,body:{id:'o1',appearance},effect:'custody-observed',provenance:'tentative-observation',motor:null};
const r={actor:'a',peer:'b',scene:'scene',begin:15,t:60,all:{calibrated:{label:'motor-a',reason:'tentative-own-motion-match',distance:.03,ownEvent:5,ownEnd:12,calibration:{bound:.05,distance:.03,events:[4,5]}}}};
function frame(t,end=false,clutter=false){
 return {t,actor:'a',epoch:0,scene:'scene',peer:{id:'b',position:pos},position:{x:3,y:0},awake:true,peerMotor:{visibility:t===15||end?'still':'unknown'},peerLocalContact:t===15||end?{visibility:'unknown'}:{visibility:'radius',value:10},objects:[...(!end?[src]:[]),...(clutter?[other]:[])],grips:[{slot:0,visibility:end?'occupied':'empty',...(end?{body:{id:'o1',appearance}}:{})},{slot:1,visibility:'empty'}]};
}
const frames=[15,30,45,60].map(t=>frame(t,t===60)),clutter=[15,30,45,60].map(t=>frame(t,t===60,true)),att=(actor,x)=>actor==='a'&&x===h?h:null;
const strict=(f=frames,...args)=>bindVisibleCustodyMotor(scope,h,r,f,[],att,...args),resolved=(f=clutter)=>bindVisibleCustodyMotorWithResolvedIdentity(scope,h,r,f,[],att);
const x=strict();eq(x.reason,'tentative-custody-motor-binding');eq(x.authority,false);eq(x.record.motor,'motor-a');eq(x.record.uncertain,true);
eq(strict(clutter).reason,'ambiguous-contact-envelope');eq(strict(clutter,true).reason,'ambiguous-contact-envelope'); // extra arg cannot switch strict
const y=resolved();eq(y.reason,'tentative-custody-motor-binding');eq(y.record.resolvedCompetitors,['o2']);eq(y.authority,false);
for(const mutate of [f=>({...f,objects:f.objects.filter(o=>o.id!=='o2')}),f=>({...f,objects:f.objects.map(o=>o.id==='o2'?{...o,count:2}:o)}),f=>({...f,objects:f.objects.map(o=>o.id==='o2'?{...o,position:{x:2,y:0}}:o)}),f=>({...f,grips:[f.grips[0],{slot:1,visibility:'occupied',body:{id:'o2',appearance}}]})]){
 const bad=clutter.slice();bad[3]=mutate(bad[3]);eq(resolved(bad).reason,'unresolved-competing-source');
}
const noAtt=bindVisibleCustodyMotor(scope,h,r,frames,[],()=>null);eq(noAtt.reason,'unqualified-custody');
eq(bindVisibleCustodyMotor(scope,h,{...r,all:{calibrated:{...r.all.calibrated,calibration:{bound:.05,distance:.03,events:[5]}}}},frames,[],att).reason,'unqualified-motion');
eq(bindVisibleCustodyMotor(scope,h,r,frames,[{actor:'a',epoch:0,scene:'scene',target:'o1',start:15,end:60}],att).reason,'own-contact-overlap');
const m=make(scope,(actor,z)=>actor==='a'&&z?.proof===true?z:null);
reject(()=>make({},()=>null));reject(()=>make(scope,null));
eq(m.remember(y.record),null);eq(m.remember({...y.record,proof:true,peerPrivateLabel:'not-a-visible-field'}),y.record); // private extra fields stripped
eq(m.inspect(),[y.record]);eq(m.remember({...y.record,proof:true}),null);
eq(m.query({...scope,cue,t:60}).records,[]);eq(m.query({...scope,cue,t:61}).records,[y.record]);eq(m.query({...scope,cue:'other',t:61}).records,[]);
for(const change of [{actor:'b'},{session:'other'},{epoch:1},{scene:'other'},{peer:'a'},{effect:'firsthand'},{provenance:'peer-private'},{uncertain:false},{source:''},{cue:''},{motor:''},{t:59},{begin:61},{ownMotionEnd:15},{calibrationEvents:[5]},{calibrationEvents:[1,2]},{visibleFrames:1},{sourceCount:0},{sourcePosition:{x:NaN,y:0}},{at:-1},{resolvedCompetitors:['o1']},{resolvedCompetitors:['o2','o2']}])eq(m.remember({...y.record,t:61,proof:true,...change}),null);
const returned=m.query({...scope,cue,t:61});returned.records[0].motor='mutated';eq(m.inspect()[0].motor,'motor-a');
const mutable={...scope};const m2=make(mutable,(a,z)=>a==='a'?z:null);mutable.actor='b';eq(m2.remember(y.record),y.record);eq(m2.query({...mutable,cue,t:61}).reason,'scope');
const m3=make(scope,(a,z)=>a==='a'?z:null);
for(let i=0;i<R.limit+3;i++){const record={...y.record,source:'new'+i,t:100+i,at:5+i};ok(m3.remember(record));}
eq(m3.inspect().length,R.limit);eq(m3.inspect()[0].source,'new3');eq(m3.query({...scope,cue,t:999}).records.length,R.limit);
m3.close();eq(m3.inspect(),[]);eq(m3.remember(y.record),null);eq(m3.query({...scope,cue,t:999}).authority,false);
console.log(checks+' custody-motor binding and private-memory guards passed');

// Exact verified hardened source, rather than implementation drift.
import {readFileSync} from 'node:fs';
a.deepEqual(readFileSync(new URL('../experimental/bind-visible-custody-motor.mjs',import.meta.url)),readFileSync(new URL('../../docs/research/bottom-up-2027-01-01-integrated-native-genome/rich-social-live/hardened/bind-visible-custody-motor.mjs',import.meta.url)));
