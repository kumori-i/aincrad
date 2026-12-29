import assert from 'node:assert/strict';
import {createExperienceLearner,EXPERIENCE_RULES} from '../index.mjs';
let n=0;const check=f=>{f();n++;};
// A synthetic non-geometric sensor adapter used solely for API unit tests.
// It does not describe an integrated or learned world. The host must ensure
// receipts and observations are canonical; this fixture manufactures only tests.
const adapter={
 attest:(actor,r)=>{
  if(!r.paid||r.completion.token.actor!==actor||r.before.cue!==r.after.cue||r.before.id!==r.request.targetId||r.after.id!==r.before.id)return null;
  return {ok:true,kind:r.before.signal===r.after.signal?'unchanged':'change',actor,token:r.completion.token,event:r.completion.eventId,target:r.request.targetId,verb:r.request.type,cue:r.before.cue,paidSeconds:r.paid};
 },
 contextFor:(views,id)=>views.find(v=>v.id===id)?.cue??null
};
const r=(seq,target,{actor='A',cue='texture:rough',verb='tap',change=true,session='s',epoch=0,paid=1}={})=>({completion:{token:{actor,session,epoch,sequence:seq},eventId:seq},request:{targetId:target,type:verb},before:{id:target,cue,signal:0},after:{id:target,cue,signal:change?1:0},paid});
const menu=(id='b',gap=1)=>[{action:{type:'sweep',targetId:id},score:9},{action:{type:'tap',targetId:id},score:9-gap}],view=(id='b',cue='texture:rough')=>[{id,cue}];
const make=()=>createExperienceLearner('A',adapter);
check(()=>{const l=make();assert.equal(l.inspect().length,0);assert.equal(l.choose(menu(),view()).selected,0);});
check(()=>{const l=make();l.receive(r(1,'a'));assert.equal(l.choose(menu(),view()).selected,1);});
check(()=>{const l=make(),other=createExperienceLearner('B',adapter);l.receive(r(1,'a'));assert.equal(other.choose(menu(),view()).selected,0);assert.equal(other.receive(r(2,'a')),null);});
check(()=>{const l=make();l.receive(r(1,'a'));assert.equal(l.choose(menu(),view('b','texture:smooth')).selected,0);});
check(()=>{const l=make();l.receive(r(1,'a'));l.receive(r(2,'a',{change:false}));assert.equal(l.choose(menu(),view()).selected,0);});
check(()=>{const l=make();l.receive(r(1,'a'));l.receive(r(2,'a',{change:false}));l.receive(r(3,'c'));assert.equal(l.choose(menu(),view()).selected,1);});
check(()=>{const l=make();l.receive(r(1,'a'),{mask:true});assert.equal(l.choose(menu(),view()).selected,0);assert.equal(l.receive(r(1,'a')),null);});
check(()=>{const l=make();l.receive(r(1,'a'));assert.equal(l.choose(menu(),view(),'native').selected,0);assert.equal(l.choose(menu(),view(),'shadow').selected,0);});
check(()=>{const l=make();l.receive(r(1,'a'));assert.equal(l.choose(menu('b',EXPERIENCE_RULES.nearTie),view()).selected,0);});
check(()=>{const l=make();l.receive(r(1,'a'));l.receive(r(2,'b',{verb:'sweep',change:false}));assert.equal(l.choose(menu(),view()).selected,0);});
check(()=>{const l=make();l.receive(r(1,'a'));const a=l.inspect();a[0].kind='unchanged';const c=l.choose(menu(),view());assert.equal(c.selected,1);c.evidence.kind='unchanged';assert.equal(l.inspect()[0].kind,'change');});
check(()=>{const l=make();l.receive(r(1,'a'));assert.equal(l.receive(r(2,'c',{actor:'B'})),null);assert.equal(l.receive(r(3,'c',{session:'other'})),null);assert.equal(l.receive(r(3,'c',{epoch:1})),null);assert.equal(l.inspect().length,1);});
check(()=>{const l=make();assert.equal(l.receive(r(1,'a',{paid:0})),null);assert.equal(l.choose(menu(),view()).selected,0);});
check(()=>{const l=make();for(let i=1;i<=70;i++)l.receive(r(i,'a'+i));assert.equal(l.inspect().length,64);assert.equal(l.inspect()[0].event,7);});
check(()=>{const l=make();assert.equal(l.choose([],[]).selected,null);assert.throws(()=>l.choose([{action:{type:'tap',targetId:'x'},score:NaN}],view()));});
check(()=>{const l=createExperienceLearner('A',{...adapter,attest:(actor,receipt)=>({...adapter.attest(actor,receipt),target:'forged'})});assert.equal(l.receive(r(1,'a')),null);});
console.log(n+' portable core guards passed');
