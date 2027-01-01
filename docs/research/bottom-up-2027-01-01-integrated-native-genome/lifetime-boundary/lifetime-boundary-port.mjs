import {createLifetimeHistory} from './lifetime-history.mjs';
import {attest,outcomes} from './native-prediction-port.mjs';
export function createBoundaryPort(n,session,life,world,actors){
 const memory=n.memory,discovery=n.discovery,scene=()=>n.scene,state=()=>n.lifecycle.toLowerCase();
 const sc=()=>({actor:n.id,life,session,epoch:n.epoch,scene:scene(),state:state()});
 let permit=null,permitTransition=null,lastLifecycleEvent=0;
 const sameBody=()=>actors.includes(n)&&n.memory===memory&&n.discovery===discovery&&world.agents===actors;
 const mdl=createLifetimeHistory(sc(),outcomes,(actor,c)=>{
  if(c!==permit||actor!==n.id||!sameBody())return null;
  const z=attest(actor,c);return z?{...z,life}:null;
 },(actor,lifetime,from,x)=>{
  if(x!==permitTransition||actor!==n.id||lifetime!==life||!sameBody()||x.event?.type!==x.kind||x.event.id<=lastLifecycleEvent||n.memory.experience.find(e=>e.id===x.event.id)!==x.event||n.epoch!==from.epoch+1||n.elapsed!==x.event.at||x.event.details?.collapseId!==n.collapseId)return null;
  return {kind:x.kind,from,to:sc(),at:n.elapsed,continuity:true};
 });
 return Object.freeze({receive(c){permit=c;try{return mdl.receive(c)}finally{permit=null}},transition(kind,event){const x={kind,event};permitTransition=x;try{const ok=mdl.transition(x);if(ok)lastLifecycleEvent=event.id;return ok;}finally{permitTransition=null}},query:mdl.historical,scope:mdl.scope,inspect:mdl.inspect,stats:mdl.stats,close:mdl.close});
}
