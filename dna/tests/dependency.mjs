import assert from 'node:assert/strict';
import {createDependencyLearner,createRelationalDependencyLearner,continuationGate,DEPENDENCY_RULES} from '../experimental.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let n=0;const check=f=>{f();n++;};
const clone=structuredClone;
// Non-geometric synthetic contract fixture. Not a second simulated world.
function fixture(){
 const actor='blank-visitor',scope={actor,session:'contract',epoch:0,scene:'fixture'},entities=(prefix)=>[{id:prefix+'1',family:'alpha',phase:'low'},{id:prefix+'2',family:'beta',phase:'low'},{id:prefix+'0',family:'base',phase:'low'}];
 let s={...scope,site:'left',entities:entities('a')},seq=0;
 const adapter={
  read:(a,r)=>r.evidence?.evidence?.actor===a?clone(r.evidence):null,
  views:s=>s.entities,ids:vs=>vs.map(v=>v.id),
  sameEntities:(a,b,ids)=>ids.every(id=>a.some(x=>x.id===id)&&same(a.find(x=>x.id===id),b.find(x=>x.id===id))),
  context:(vs,id)=>{const v=vs.find(x=>x.id===id),anchor=vs.find(x=>x.family==='base');return v&&anchor&&v!==anchor?{subject:v.id,anchor:anchor.id,key:v.family+'/'+v.phase}:null;},
  afterKey:(ctx,x)=>x.after,
  location:s=>s.site
 };
 const m=createDependencyLearner(actor,adapter),other=createDependencyLearner('other',adapter);
 function receipt(type,target,changed,{move=false}={}){
  const start=clone(s),token={...scope,sequence:++seq};delete token.scene;
  const before=adapter.context(start.entities,target),evidence={actor,token,event:seq,target,verb:type,paidSeconds:1,kind:move?'travel':changed?'change':'unchanged'};
  if(move){s={...scope,site:'right',entities:entities('b')};evidence.from=start.site;evidence.to=s.site;}
  else{evidence.cue=before.key;evidence.neighbor=before.anchor;if(changed)s.entities.find(x=>x.id===target).phase='high';evidence.after=adapter.context(s.entities,target).key;}
  return {request:{type,targetId:target},completion:{token,eventId:seq,result:{durationSeconds:1,ok:true}},start,settled:clone(s),evidence:{boundary:move,evidence}};
 }
 const receive=(...args)=>m.receive(receipt(...args));
 const form=()=>{receive('pulse-y','a2',false);receive('pulse-x','a1',true);return receive('pulse-y','a2',true);};
 const travel=()=>receive('shift-area','portal',false,{move:true});
 const begin=()=>{form();travel();receive('pulse-x','b1',true);};
 const view=()=>clone(s);
 const menu=[{action:{type:'sample',targetId:'b1'},score:7},{action:{type:'pulse-y',targetId:'b2'},score:6}];
 const args=()=>({menu,native:{selected:0},offers:m.opportunities(menu,view().entities,{selected:0}),position:s.site,seen:new Map(['b0','b1','b2'].map(x=>[x,4])),moves:[{ok:true,event:4,to:'right'}],isTravel:a=>a.type==='shift-area'});
 return {actor,m,other,adapter,receipt,receive,form,travel,begin,view,args,menu};
}
check(()=>assert.throws(()=>createDependencyLearner('a',{})));
check(()=>{const f=fixture(),r=f.form();assert.deepEqual(r.evidence,[1,2,3]);assert.equal(r.firstVerb,'pulse-x');assert.equal(r.secondVerb,'pulse-y');assert.equal(r.sourcePosition,'left');assert.equal(f.other.inspect().length,0);});
check(()=>{const f=fixture();f.begin();const g=continuationGate(f.args());assert.equal(g.target,'b2');assert.equal(g.index,1);assert.equal(g.sourcePosition,'left');assert.equal(g.kind,'continuation');});
check(()=>{const f=fixture();f.begin();const args=f.args();args.offers[0].proof[0]=999;assert.equal(f.m.inspect()[0].evidence[0],1);});
check(()=>{const f=fixture();f.begin();assert(!continuationGate({...f.args(),care:true}));});
check(()=>{const f=fixture();f.begin();const a=f.args();a.menu[0].action.type='shift-area';assert(!continuationGate(a));});
check(()=>{const f=fixture();f.begin();const a=f.args();delete a.isTravel;assert(!continuationGate(a));});
check(()=>{const f=fixture();f.begin();const a=f.args();a.native.ranked=true;assert(!continuationGate(a));});
check(()=>{const f=fixture();f.form();const r=f.receipt('shift-area','portal',false,{move:true});r.completion.token.actor='stranger';f.m.receive(r);assert.equal(f.m.inspect().length,0);});
check(()=>{const f=fixture();f.form();const r=f.receipt('shift-area','portal',false,{move:true});r.completion.eventId++;f.m.receive(r);assert.equal(f.m.inspect().length,0);});
check(()=>{const f=fixture();f.form();const r=f.receipt('shift-area','portal',false,{move:true});r.completion.result.durationSeconds=0;f.m.receive(r);assert.equal(f.m.inspect().length,0);});
check(()=>{const f=fixture();f.form();const r=f.receipt('shift-area','portal',false,{move:true});r.start.site='elsewhere';f.m.receive(r);assert.equal(f.m.inspect().length,0);});
check(()=>{const f=fixture();f.form();const r=f.receipt('shift-area','portal',false,{move:true});f.m.receive(r);f.m.receive(r);assert.equal(f.m.inspect().length,0);});
check(()=>{const f=fixture();f.begin();const a=f.args();a.seen.set('b0',0);assert(!continuationGate(a));});
check(()=>{const f=fixture();f.begin();assert.deepEqual(f.m.opportunities(f.menu,[],{selected:0}),[]);});
check(()=>{const f=fixture();f.begin();assert.deepEqual(f.m.opportunities(f.menu,f.view().entities,{selected:0},[{kind:'change',cue:'alpha/high',verb:'sample'}]).map(x=>x.rankable),[false]);});
check(()=>assert.deepEqual(DEPENDENCY_RULES,{maxHistory:64,maxChains:16,nearTie:1.5}));
check(()=>assert.equal(createRelationalDependencyLearner('new').inspect().length,0));
console.log(n+' dependency interface and authority guards passed');
