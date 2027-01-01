import a from 'node:assert/strict';import {validResultObjectRow,matchingResultObject} from './source/src/discovery-result-object.js';import {enableActionProvenance,beginActionRequest,endActionRequest,recordActionCompletion,drainActionProvenance,disposeActionProvenance} from './source/src/action-provenance-observer.js';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;},ok=x=>{a.ok(x);checks++;};
const req={type:'strike',targetId:'object:1'},res={ok:true,code:'piece_displaced',resultObjectId:'object:2',durationSeconds:1};
eq(validResultObjectRow(req.type,req.targetId,res),true);
for(const r of [{...res,ok:false},{...res,code:'object_struck'},{...res,resultObjectId:'object:1'},{...res,resultObjectId:'object:01'},{...res,resultObjectId:2},{...res,materialId:'object:2'},{...res,ingestionId:'ingestion:1'}])eq(validResultObjectRow(req.type,req.targetId,r),false);
eq(validResultObjectRow('pull',req.targetId,res),false);eq(validResultObjectRow('strike','invalid',res),false);
eq(validResultObjectRow('strike',req.targetId,{...res,code:'object_stopped_moving'}),true);
eq(validResultObjectRow('strike',req.targetId,{ok:true,code:'object_struck'}),true);
const exp={id:1,actionId:8,at:10,primitive:'strike',targetId:'object:1',...res},ev={id:8,at:10,type:'action',details:{action:req,result:res}};
eq(matchingResultObject(exp,ev),true);
for(const e of [{...ev,id:9},{...ev,at:11},{...ev,type:'condition'},{...ev,details:{action:{...req,targetId:'object:3'},result:res}},{...ev,details:{action:req,result:{...res,resultObjectId:'object:3'}}},{...ev,details:{action:req,result:{ok:true,code:'piece_displaced'}}}])eq(matchingResultObject(exp,e),false);
function capture(result,request=req){
 const n={id:'aster',epoch:0,elapsed:1,scene:'valley',position:{x:0,y:0},active:null,discovery:{},physiology:{}},s=enableActionProvenance(n),q=beginActionRequest(n,request);
 const active={request};n.active=active;endActionRequest(n,q,{ok:true,code:'STARTED'});n.elapsed=2;n.active=null;recordActionCompletion(n,active,request,result,{id:1});const out=drainActionProvenance(n,s);disposeActionProvenance(n,s);
 eq(out.counters.errors,0);eq(out.counters.dropped,0);eq(out.rows[2].link,'exact-active-or-synchronous-request');return out.rows[2].result;
}
eq(capture(res).resultObjectId,'object:2');
for(const r of [{...res,ok:false},{...res,resultObjectId:'object:1'},{...res,resultObjectId:'invalid'},{...res,materialId:'object:2'},{...res,materialId:undefined},{...res,ingestionId:'ingestion:1'},{...res,code:'object_struck'},{...res,code:'object_stopped_moving'}])ok(!Object.hasOwn(capture(r),'resultObjectId'));
ok(!Object.hasOwn(capture(res,{type:'pull',targetId:'object:1'}),'resultObjectId'));
console.log(JSON.stringify({checks},null,2));
