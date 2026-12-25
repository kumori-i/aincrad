// General action-outcome rule; it does not know verb, plant kind, or world rule.
// Exact firsthand paid receipt plus source count change and a newly perceptible
// object. A second actor's experience cannot satisfy the receipt.
export function attestedChange(n,a){
 const row=a.completion,r=row.result;
 if(row.token?.actor!==n.id||JSON.stringify(row.token)!==JSON.stringify(a.dispatch.token)||!a.dispatch.admitted||
   r.ok!==true||!(r.durationSeconds>0)||!Number.isFinite(r.durationSeconds))return null;
 const id=r.materialId??r.resultObjectId;if(!id||id===a.request.targetId)return null;
 const before=a.start.objects.find(o=>o.id===a.request.targetId),after=a.end.objects.find(o=>o.id===a.request.targetId);
 if(!before||!after||!(before.count===after.count+1)||!a.end.objects.some(o=>o.id===id)||a.start.objects.some(o=>o.id===id))return null;
 const live=n.discovery.experiments.find(e=>e.actionId===row.eventId&&e.primitive===a.request.type&&e.ok&&
    e.code===r.code&&e.targetId===a.request.targetId&&(e.materialId??e.resultObjectId)===id&&e.durationSeconds===r.durationSeconds);
 if(!live)return null;
 return {before,after,id,live};
}
export function chooseFromExperience(n,a,cs,views,attempts,arm,t){
 const evidence=attestedChange(n,a);if(!evidence)return null;
 const {before,live}=evidence;
 const sorted=cs.map((c,index)=>({...c,index})).sort((a,b)=>b.score-a.score);
 const next=sorted.find(option=>{
  const id=option.action.targetId,p=views.find(o=>o.id===id);
  return option.action.type===live.primitive&&id!==before.id&&p?.count>0&&
   ['shape','color','texture'].every(k=>typeof before.appearance[k]==='string'&&p.appearance[k]===before.appearance[k])&&
   !n.discovery.experiments.some(e=>e.targetId===id)&&!attempts.some(q=>q.actorId===n.id&&q.action.targetId===id);
 });
 if(!next)return null;
 const gap=sorted[0].score-next.score,attested=arm!=='omit',detail=arm!=='mask';
 return {t,base:sorted[0],next,gap,attested,detail,selected:attested&&detail&&gap>0&&gap<1.5?next.index:null};
}
