const a=require('assert/strict'),norm=x=>JSON.parse(JSON.stringify(x,(k,v)=>k==='worldId'?'local-world':v));
for(const i of [0,1]){
 const s=require('./site-'+i+'/shadow.json'),o=require('./site-'+i+'/offer.json'),r=require('./site-'+i+'/retain.json');
 for(const k of Object.keys(s).filter(k=>k!=='carry'))a.deepEqual(norm(s[k]),norm(o[k]),k);
 const p=r.carry.find(x=>x.kind==='probe');a.deepEqual(p.c,o.carry.find(x=>x.kind==='probe').c);
 const d=r.receipts.find(x=>x.actorId==='mira'&&x.t===p.tick&&x.row.kind==='dispatch-return');
 a.deepEqual(d.row.normalizedRequest,p.c.action);a.ok(d.row.admitted);
 const e=r.receipts.find(x=>x.actorId==='mira'&&x.row.kind==='completion'&&JSON.stringify(x.row.token)===JSON.stringify(d.row.token));
 a.equal(e.row.result.code,'ARRIVED');a.ok(e.row.result.distance>0&&e.row.result.durationSeconds>0);
 const left=Math.hypot(e.row.end.position.x-p.observed.position.x,e.row.end.position.y-p.observed.position.y);a.ok(left<=80);
 const c=r.contact.find(x=>x.actorId==='mira'&&x.request.targetId===p.id&&x.completion.result.code==='piece_detached');
 const result=c.completion.result; a.ok(c.t>e.t&&result.durationSeconds>0);a.deepEqual(c.dispatch.token,c.completion.token);
 const old=c.start.objects.find(x=>x.id===p.id),next=c.end.objects.find(x=>x.id===p.id);
 a.equal(old.count-next.count,1);a.ok(!c.start.inventory.includes(result.materialId)&&c.end.inventory.includes(result.materialId));
 a.ok(!r.emissions.some(x=>x.actorId==='mira'&&x.t<=c.endTick));
 a.ok(!s.contact.some(x=>x.actorId==='mira'&&x.request.targetId===p.id&&x.completion.result.code==='piece_detached'));
 const alt=s.receipts.find(x=>x.actorId==='mira'&&x.t>=p.tick&&x.row.kind==='completion'&&x.row.request?.targetId===s.site.alternate);
 console.log(JSON.stringify({seed:s.site.seed,probe:p.tick,arrival:e.t,left,pullStart:c.t,pullFinish:c.endTick,count:[old.count,next.count],material:result.materialId,priorAlternative:alt?.row.result,offerSameAsShadow:true}));
}
