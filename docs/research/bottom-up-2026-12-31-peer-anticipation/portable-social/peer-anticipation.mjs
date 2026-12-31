import {cue,distance} from './visual-context.mjs';
const str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite;
const uniqueTop=v=>{const m=Math.max(...v),i=v.indexOf(m);return v.filter(x=>Math.abs(x-m)<1e-12).length===1?i:-1;};
export function anticipatePeerEffect(frame,recognition,scope,sequence,model,labels){
 if(!frame?.awake||!frame.peer?.id||!scope||frame.actor!==scope.actor||frame.epoch!==scope.epoch||frame.scene!==scope.scene||frame.peer.id===frame.actor||recognition?.actor!==frame.actor||recognition.peer!==frame.peer.id||recognition.t!==frame.t||recognition.all?.reason!=='tentative-consistent-prefix'||!str(recognition.all.label)||frame.peerLocalContact?.visibility!=='radius'||!finite(frame.peerLocalContact.value)||frame.peerLocalContact.value<=0||frame.peerLocalContact.value>24||!Number.isSafeInteger(sequence)||sequence<=0||!model||!Array.isArray(labels)||labels.length<2)return {reason:'scope-or-no-current-motion'};
 const motor=recognition.all.label,radius=frame.peerLocalContact.value;
 const ids=new Set(frame.grips?.filter(g=>g.visibility==='occupied').map(g=>g.body?.id)??[]),candidates=[];
 for(const o of frame.objects??[]){
  if(!str(o.id)||o.scene!==scope.scene||o.motion!=='still'||!(o.count>0)||ids.has(o.id)||!cue(o)||distance(o.position,frame.peer.position)>radius+1e-8)continue;
  const prediction=model.predict({...scope,target:o.id,cue:cue(o),motor,sequence,at:frame.at});
  if(!prediction||!prediction.hierarchical?.probabilities||!prediction.motor?.probabilities)continue;
  candidates.push({target:o.id,cue:cue(o),distance:distance(o.position,frame.peer.position),prediction:{specificCount:prediction.hierarchical.specificCount,specificEvents:prediction.hierarchical.specificEvents,otherCount:prediction.hierarchical.otherCount,hierarchical:prediction.hierarchical.probabilities,general:prediction.motor.probabilities}});
 }
 if(!candidates.length)return {reason:'no-visible-candidate',motor,radius,candidates};
 const mean=k=>labels.map((_,i)=>candidates.reduce((s,c)=>s+c.prediction[k][i],0)/candidates.length),hierarchical=mean('hierarchical'),general=mean('general'),top=candidates.map(c=>uniqueTop(c.prediction.hierarchical));
 const tentative=candidates.every(c=>c.prediction.specificCount>0)&&top[0]>=0&&top.every(i=>i===top[0])?labels[top[0]]:null;
 return {reason:tentative?'tentative-shared-effect':'ambiguous-or-insufficient-own-context',motor,radius,candidates,hierarchical,general,uniform:labels.map(()=>1/labels.length),tentative,targetGuaranteed:false};
}
