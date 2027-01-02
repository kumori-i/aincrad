// Compose prior firsthand consequence timing and visible peer evidence.
// A cue-specific delay can narrow what the other individual may have
// interacted with. The outward change is a tentative proprioceptive
// contrast match, not access to the peer's actual private state or cause.
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,time=x=>Number.isFinite(x)&&x>=0,same=(s,x)=>x&&K.every(k=>s[k]===x[k]),no=(reason,extra={})=>({reason,authority:false,guaranteed:false,...extra});
export const VISIBLE_DELAYED_RELIEF_RULES=Object.freeze({maxWitnesses:64,maxChannels:16,maxSensorUncertainty:2});
const R=VISIBLE_DELAYED_RELIEF_RULES;
export function appraiseVisibleDelayedRelief(scope,q,timing){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||!same(scope,q)||!str(q.peer)||q.peer===scope.actor||!time(q.at)||q.pose?.reason!=='tentative-own-pose-match'||q.pose?.category!=='bodilyRelief'||q.pose?.guaranteed!==false||!Array.isArray(q.channels)||!q.channels.length||q.channels.length>R.maxChannels||new Set(q.channels).size!==q.channels.length||!q.channels.every(str)||!time(q.sensorUncertainty)||q.sensorUncertainty>R.maxSensorUncertainty||!Array.isArray(q.witnesses)||q.witnesses.length>R.maxWitnesses||typeof timing?.query!=='function')return no('invalid-visible-relief-context');
 const witness=q.witnesses.filter(w=>same(scope,w)&&w.peer===q.peer&&str(w.identity)&&str(w.target)&&str(w.cue)&&str(w.motor)&&time(w.at)&&w.at<q.at),ids=new Set();
 if(witness.some(w=>ids.has(w.identity)||!ids.add(w.identity)))return no('duplicate-witness');
 const local=[],uncertain=[],checks=[];
 for(const w of witness){
  const age=q.at-w.at,axes=[],unknown=[];
  for(const need of q.channels){
   const result=timing.query({...scope,at:q.at,target:w.target,cue:w.cue,detail:null,motor:w.motor,need});
   const c=result?.coarse,b=result?.broad,within=f=>f?.supported&&age>=f.earliest-q.sensorUncertainty&&age<=f.latest+q.sensorUncertainty;
   if(result?.authority===false&&result.guaranteed===false&&within(c))axes.push({need,forecast:c});
   else if(result?.authority===false&&result.guaranteed===false&&!c?.supported&&within(b))unknown.push({need,forecast:b});
  }
  if(axes.length)local.push({...w,axes,age});
  if(unknown.length)uncertain.push({...w,unknown,age});
  checks.push({identity:w.identity,target:w.target,age,supportedAxes:axes.map(x=>x.need),unresolvedAxes:unknown.map(x=>x.need)});
 }
 // Multiple visible operations on the same physical identity are not
 // multiple possible source objects. Do NOT claim which portion caused it.
 const groups=[...new Set(local.map(x=>x.target))];
 const data={checks,local,uncertain,distinctTargets:groups};
 if(groups.length!==1)return no(groups.length?'ambiguous-visible-targets':'no-cue-supported-visible-source',data);
 const target=groups[0],other=uncertain.filter(x=>x.target!==target),candidate={target,witnesses:local.filter(x=>x.target===target),possibleAxes:[...new Set(local.flatMap(x=>x.axes.map(a=>a.need)))]};
 return no(other.length?'candidate-with-unresolved-other-sources':'tentative-cue-delayed-visible-source',{...data,candidate});
}
