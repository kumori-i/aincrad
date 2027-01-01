import {createContextAppraisal} from './context-appraisal.mjs';
import {attest,outcomes} from './native-prediction-port.mjs';
import {cue} from './peer-cue.mjs';
const key=x=>JSON.stringify(x);
export function createNativeContextAppraisalPort(scope){
 const models=new Map(),pending=new Map();let closed=false,accepted=0,rejected=0;
 const own=r=>r?.actor===scope.actor&&r.session===scope.session&&r.epoch===scope.epoch&&typeof r.scene==='string';
 function forecast(f,token){
  if(closed||!own(f?.query)||token?.actor!==scope.actor||token.session!==scope.session||token.epoch!==scope.epoch||token.sequence!==f.query.sequence||!Array.isArray(f.prediction?.hierarchical?.probabilities)||pending.size>=16||pending.has(key(token)))return false;
  pending.set(key(token),structuredClone(f));return true;
 }
 function contact(c){
  const token=c?.completion?.token,k=key(token),f=pending.get(k);if(closed||!f)return null;pending.delete(k);
  const r=attest(scope.actor,c);if(!own(r)||r.startedAt!==f.query.at||r.target!==f.query.target||r.cue!==f.query.cue||r.motor!==f.query.motor||r.sequence!==f.query.sequence||r.at<=f.query.at){rejected++;return null;}
  const p=f.prediction.hierarchical.probabilities[outcomes.indexOf(r.effect)];if(!Number.isFinite(p)||p<=0||p>1){rejected++;return null;}
  if(!models.has(r.scene)){
   let permit=null;const mdl=createContextAppraisal({...scope,scene:r.scene},(actor,x)=>actor===scope.actor&&x===permit?x:null);
   models.set(r.scene,{mdl,receive(x){permit=x;try{return mdl.receive(x)}finally{permit=null;}}});
  }
  const z=models.get(r.scene).receive({...r,probability:p});if(z)accepted++;else rejected++;return z;
 }
 function query(entry,choice){
  if(closed||!entry?.view||entry.view.actor!==scope.actor||entry.view.epoch!==scope.epoch)return null;
  const a=choice?.action,o=entry.view.objects.find(o=>o.id===a?.targetId);
  if(!o||o.scene!==entry.view.scene||!cue(o)||!['strike','grasp','pull'].includes(a.type))return null;
  const q={...scope,scene:o.scene,target:o.id,cue:cue(o),motor:a.type,at:entry.at};
  const mdl=models.get(o.scene)?.mdl;
  const blank={value:0,count:0,events:[],lastAt:null};
  return {q,state:mdl?mdl.query(q):{global:0,target:blank,targetMotor:blank,cueOther:blank,cueMotorOther:blank}};
 }
 return Object.freeze({forecast,contact,censored(token){return pending.delete(key(token));},query,stats:()=>({accepted,rejected,pending:pending.size,scenes:models.size}),close(){closed=true;for(const {mdl} of models.values())mdl.close();models.clear();pending.clear();}});
}
