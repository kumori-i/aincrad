// Two different statistical descriptions of the individual's OWN paid
// sensory history. The first retains right-censored pending episodes;
// the second estimates the conditional timing of already recognized
// effects. Neither is a guaranteed probability of physical success.
// An individual may calibrate trust in these predictions, without a
// hardcoded preference for a representation or any motor authority.
import {createOwnTimeToEffect,TIME_TO_EFFECT_RULES} from './own-time-to-effect.mjs';
import {createScenePortRegistryFactory} from './scene-port-registry.mjs';
export const TIMING_REPRESENTATION_NAMES=Object.freeze(['censor-aware','positive-only']);
export function createOwnTimingRepresentations(scope,channels,attestSample,attestEffect){
 const model=createOwnTimeToEffect(scope,channels,attestSample,attestEffect);
 function query(q){
  const timing=model.query(q),local=timing.selected==='detail'?timing.detail:timing.selected==='coarse'?timing.coarse:null;
  const result={timing,positiveOnly:null,pairedForecasts:null,authority:false};
  if(timing.reason!=='conditional-observed-effect-timing'||!local?.supported)return result;
  const groups=new Map(),detail=timing.selected==='detail';
  // Same distinct prior-output weights and local cue context as the
  // censor-aware description. Exclude the current physical identity and
  // same-tick/future events. Do not treat pending exposure as a failure.
  for(const [_,r] of model.inspect()){
   if(r.target===q.target||r.motor!==q.motor||r.cue!==q.cue||detail&&r.detail!==q.detail||r.paidAt>=q.at||r.waves.some(x=>x.at<q.at&&x.adverse))continue;
   const w=r.waves.find(x=>x.at<q.at&&x.positive.includes(q.channel)&&!x.adverse);
   if(!w)continue;
   if(!groups.has(r.target))groups.set(r.target,[]);
   groups.get(r.target).push(w.at-r.paidAt);
  }
  if(groups.size<TIME_TO_EFFECT_RULES.minDistinct)return result;
  const conditional=[...groups.values()].reduce((s,v)=>s+v.filter(x=>x<=q.horizon+1e-6).length/v.length,0)/groups.size;
  result.positiveOnly={p:conditional,count:groups.size};
  // Both descriptions must be independently supported. For this research
  // pair use the same broad-support admission as the prior frozen audit.
  if(timing.broad.supported)result.pairedForecasts=[
   {name:TIMING_REPRESENTATION_NAMES[0],context:timing.selected,p:local.probability,count:local.distinct},
   {name:TIMING_REPRESENTATION_NAMES[1],context:timing.selected,p:conditional,count:groups.size}
  ];
  return result;
 }
 return Object.freeze({register:r=>model.register(r),observe:r=>model.observe(r),query,inspect:()=>model.inspect(),close:()=>model.close()});
}
export function createTimingRepresentationsModule(channels,attestSample,attestEffect,{sceneLimit}={}){
 if(!Array.isArray(channels)||!channels.length||channels.length>TIME_TO_EFFECT_RULES.maxChannels||channels.some(x=>typeof x!=='string'||!x.length||x.length>512)||new Set(channels).size!==channels.length||typeof attestSample!=='function'||typeof attestEffect!=='function')throw new TypeError('invalid timing representation ports');
 const axes=Object.freeze([...channels]);
 const open=createScenePortRegistryFactory(s=>createOwnTimingRepresentations(s,axes,attestSample,attestEffect),sceneLimit===undefined?{}:{sceneLimit});
 return Object.freeze({id:'timingRepresentations',requires:Object.freeze([]),create:({scope})=>open(scope)});
}
