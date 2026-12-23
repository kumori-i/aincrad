const a=require('node:assert/strict');
const norm=x=>JSON.parse(JSON.stringify(x,(k,v)=>k==='worldId'?'local-world':v));
const read=(v,m)=>require('./'+v+'/'+m+'.json');
let out={};
for(const verb of ['pull','strike']){
 const full=read(verb,'full'),mask=read(verb,'mask'),omit=read(verb,'omit');
 const fields=Object.keys(full).filter(k=>!['arm','staged','first','fired','gates'].includes(k));
 for(const k of fields)a.deepEqual(norm(mask[k]),norm(omit[k]),'control '+k);
 const gate=full.fired; a.ok(gate&&gate.selected!=null, 'expected learned selection');
 function attest(c){
  a.ok(c);a.equal(c.request.type,verb);a.equal(c.completion.result.code,'piece_displaced');a.ok(c.completion.result.durationSeconds>0);
  a.deepEqual(c.dispatch.token,c.completion.token);a.equal(c.completion.token.actor,'mira');
  const id=c.completion.result.resultObjectId,old=c.start.objects.find(o=>o.id===c.request.targetId),next=c.end.objects.find(o=>o.id===c.request.targetId);
  a.equal(old.count-next.count,1);a.ok(!c.start.objects.some(o=>o.id===id)&&c.end.objects.some(o=>o.id===id));a.ok(!c.end.inventory.includes(id));
  a.equal(c.liveExperiment.resultObjectId,id);a.equal(c.liveEvent.details.result.resultObjectId,id);a.equal(c.liveExperiment.actionId,c.liveEvent.id);
  a.equal(c.completion.result.materialId,undefined);a.equal(c.liveExperiment.materialId,undefined);
  return {start:c.t,end:c.endTick,id,count:[old.count,next.count],notHeld:true,paid:c.completion.result.durationSeconds};
 }
 const first=attest(full.first); a.equal(full.first.request.targetId,'object:530');
 const result={first,stage:full.staged,gate,controlsParity:true};
 for(const r of [full,mask,omit]){
  a.deepEqual(norm(r.staged),norm(full.staged));a.deepEqual(norm(r.first),norm(full.first));
  if(gate){
   a.ok(gate.gap>0&&gate.gap<1.5);
   a.deepEqual(norm(r.gates[0].base),norm(gate.base));a.deepEqual(norm(r.gates[0].next),norm(gate.next));
   for(const k of fields.filter(k=>k!=='site')){
    const cut=r=>r[k].filter(x=>(x.endTick??x.t)<gate.t);
    a.deepEqual(norm(cut(r)),norm(cut(full)),'prefix '+k);
   }
   a.equal(r.gates[0].t,gate.t);a.deepEqual(norm(r.menus.find(x=>x.actorId==='mira'&&x.t===gate.t)),norm(full.menus.find(x=>x.actorId==='mira'&&x.t===gate.t)));
  }
  const c=r.contact.find(x=>x.actorId==='mira'&&x.request.targetId===r.staged.id&&x.completion.result.code==='piece_displaced');
  const one=c?attest(c):null;
  if(gate&&r!==full){
   a.equal(r.fired,null);const ad=r.receipts.find(x=>x.actorId==='mira'&&x.t===gate.t&&x.row.kind==='dispatch-return');a.ok(ad.row.admitted);
   const alt=r.receipts.find(x=>x.actorId==='mira'&&x.row.kind==='completion'&&JSON.stringify(x.row.token)===JSON.stringify(ad.row.token));
   a.ok(alt?.row.result.ok===true&&alt.row.result.durationSeconds>0, 'real paid control alternative');
   result.controlAlternative={request:ad.row.normalizedRequest,result:alt?.row.result};
  }else if(gate&&r===full&&c){a.equal(c.t,gate.t);a.deepEqual(c.request,gate.next.action);}
  result[r.arm]={...one,foodFeedbackBefore:c?r.emissions.some(x=>x.actorId==='mira'&&x.t<=c.endTick):null};
 }
 if(result.full.end&&result.mask.end)result.savedSimSeconds=(result.mask.end-result.full.end)/60;
 a.ok(result.full.end && result.full.foodFeedbackBefore===false);
 if(verb==='pull'){a.equal(result.mask.end,undefined);a.equal(result.omit.end,undefined);}
 else{a.equal(result.savedSimSeconds,12.8);a.equal(result.mask.foodFeedbackBefore,false);a.equal(result.omit.foodFeedbackBefore,false);}
 out[verb]=result;
}
const left=read('pull','full'),right=read('strike','full'),stop=left.first.endTick;
a.equal(stop,301);
for(const k of ['contact','receipts','choices','menus','menuViews','samples','effects','emissions','attempts']){
 const prefix=r=>r[k].filter(x=>(x.endTick??x.t)<stop);
 a.deepEqual(norm(prefix(left)),norm(prefix(right)),'cross-world prefix '+k);
}
const p=right.contact.find(x=>x.actorId==='mira'&&x.t===left.first.t&&x.request.type==='pull');
a.equal(p.completion.result.ok,false);a.equal(p.endTick,stop);a.deepEqual(norm(p.start),norm(left.first.start));a.deepEqual(p.request,left.first.request);
a.deepEqual(left.staged.loc,right.staged.loc);
console.log(JSON.stringify(out,null,2));console.log('Identical recorded cross-world prefix and starting action confirmed');
