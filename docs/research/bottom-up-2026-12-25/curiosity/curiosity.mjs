import {createLearner} from './learner.mjs';
const cueOf=o=>{
 const a=o?.appearance;
 return a&&['shape','color','texture'].every(k=>typeof a[k]==='string')?JSON.stringify([a.shape,a.color,a.texture]):null;
};
const target=(objects,id)=>objects?.find(x=>x.id===id);
export function createCuriousLearner(actor,{enabled=true}={}){
 const base=createLearner(actor),events=[];
 let question=null,paidCount=0;
 const copy=structuredClone;
 function close(reason){if(question){events.push({type:'closed',reason,event:question.event,at:paidCount});question=null;}}
 function receive(receipt){
  // Baseline is the sole receiver/validator; a rejected/unknown event cannot
  // create contradiction. Compare exact actor's earlier records, not world.
  const prior=base.inspect(),record=base.receive(receipt),after=base.inspect();
  // Unknown but admitted, valid paid action may still advance the deadline.
  const admitted=after.experiments.at(-1)?.id===receipt?.completion?.eventId&&
    (prior.experiments.at(-1)?.id!==after.experiments.at(-1)?.id);
  if(!admitted)return record;
  paidCount++;
  const previous=prior.records.filter(x=>x.cue===record?.cue&&x.verb===record?.verb).at(-1);
  if(question){
   if(record?.cue===question.cue&&record.kind==='change'){close('observed-change');}
   else{
    // Count only actual attempted alternative controls, including the
    // native choice if it happened to investigate the same question.
    if(record?.cue===question.cue&&record.verb!==question.verb&&!question.tried.includes(record.verb)){
     question.tried.push(record.verb);
     events.push({type:'investigated',event:question.event,at:paidCount,verb:record.verb,target:record.target});
    }
    if(question.tried.length>=2)close('budget');
    else if(paidCount>=question.expires)close('expiry');
   }
  }
  if(enabled&&record?.kind==='unchanged'&&previous?.kind==='change'){
   close('new-contradiction');
   question={cue:record.cue,verb:record.verb,source:record.target,event:record.event,previous:previous.event,expires:paidCount+4,tried:[]};
   events.push({type:'opened',event:record.event,prior:previous.event,at:paidCount,cue:record.cue,verb:record.verb,source:record.target});
  }
  return record;
 }
 function choose(cs,views,mode='adaptive',{optional=true}={}){
  const ordinary=base.choose(cs,views,mode);
  if(!enabled||!question||!optional||mode!=='adaptive'||!ordinary)return ordinary;
  if(ordinary.ranked&&ordinary.evidence?.cue===question.cue&&ordinary.evidence.verb!==question.verb)return ordinary;
  const sorted=cs.map((c,index)=>({...c,index})).sort((a,b)=>b.score-a.score);
  const candidate=sorted.find(c=>{
   const o=target(views,c.action.targetId);
   return cueOf(o)===question.cue&&o.count>0&&c.action.type!==question.verb&&!question.tried.includes(c.action.type)&&
    ordinary.base.score-c.score<1.5;
  });
  if(!candidate||candidate.index===ordinary.selected)return ordinary;
  const gap=ordinary.base.score-candidate.score;
  if(!(gap>0))return ordinary;
  return {...ordinary,selected:candidate.index,ranked:false,evidence:null,curiosity:{event:question.event,previous:question.previous,verb:question.verb,candidate:candidate.action,gap,expires:question.expires}};
 }
 return Object.freeze({receive,choose,inspect:()=>({...base.inspect(),question:copy(question),events:copy(events),paidCount})});
}
