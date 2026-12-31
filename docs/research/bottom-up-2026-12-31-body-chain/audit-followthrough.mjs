import fs from 'node:fs';import a from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync(p)),j=read('body-chain-results.json'),out=[];
for(const run of j.runs){
 if(!run.queries.length)continue;
 const trace=read('../'+run.dir+'/'+run.file);
 for(const q of run.queries){
  const c=trace.contacts.find(c=>c.actorId===q.actor&&c.t===q.t&&c.completion.eventId===q.actualFirstEvent);
  a(c);const material=c.completion.result.materialId,t=c.completion.token;
  const subsequent=trace.rows.filter(x=>x.actorId===q.actor&&x.row.kind==='completion'&&x.row.token.epoch===t.epoch&&x.row.token.session===t.session&&x.row.recordSequence>c.completion.recordSequence&&x.row.request.targetId===material).map(x=>({t:x.t,req:x.row.request.type,code:x.row.result.code,ingestionId:x.row.result.ingestionId??null}));
  // Raw trace only explains missing follow-through; cannot supply positive
  // body evidence lacking the exact retained recognition chain.
  const firstBreak=subsequent.findIndex(x=>['release','grasp','strike','catch'].includes(x.req));
  const sample=subsequent.slice(0,firstBreak<0?undefined:firstBreak).find(x=>x.req==='sample'&&x.code==='SWALLOWED');
  const menu=trace.menuBodies.find(m=>m.t===q.t&&m.actor===q.actor);
  out.push({group:run.group,i:run.i,actor:q.actor,t:q.t,source:q.q.sourceTarget,material,qPhysical:q.physical,needs:menu?{hunger:menu.body.hunger,energy:menu.body.energy,thirst:menu.body.thirst}:null,followThrough:sample?'swallowed-before-interruption-no-retained-feedback':firstBreak>=0?'physical-interruption-before-sample':'no-sample-before-horizon',sample:sample??null,firstBreak:firstBreak>=0?subsequent[firstBreak]:null});
 }
}
fs.writeFileSync('followthrough.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
