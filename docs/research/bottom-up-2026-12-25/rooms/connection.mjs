import {createCuriousLearner} from './curiosity.mjs';
const snapshot=(views,id)=>views?.find(x=>x.id===id);
const cue=o=>o?.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
export function newConnectionLearner(actor,{enabled=true}={}){
 const base=createCuriousLearner(actor),pending=[],paths=[],events=[];
 let paid=0;
 function receive(r){
  const prior=base.inspect(),record=base.receive(r),now=base.inspect();
  if(now.paidCount===prior.paidCount)return record;
  paid++;
  // Continuous visibility and compatible appearance of actual intermediate,
  // checked at each paid observation. No inferred links over a sight gap.
  for(let i=pending.length-1;i>=0;i--){
   const p=pending[i],before=snapshot(r.start.objects,p.output),after=snapshot(r.end.objects,p.output);
   if(p.expires<paid||cue(before)!==p.outputCue||cue(after)!==p.outputCue){pending.splice(i,1);continue;}
   if(r.request.targetId!==p.output)continue;
   if(record?.kind==='change'&&record.target===p.output&&record.event>p.event){
    const resultId=r.completion.result.resultObjectId??r.completion.result.materialId;
    const result=snapshot(r.end.objects,resultId);
    if(cue(result)&&resultId!==p.source&&resultId!==p.output){
     const path={first:p.event,second:record.event,source:p.source,output:p.output,producerCue:p.sourceCue,producerVerb:p.verb,outputCue:p.outputCue,operation:record.verb,resultCue:cue(result)};
     paths.push(path);if(paths.length>32)paths.shift();
     events.push({type:'chain',...path});
    }
   }
   // Permit one investigative continuation only for untouched intermediate.
   pending.splice(i,1);
  }
  if(record?.kind==='change'){
   const output=r.completion.result.resultObjectId??r.completion.result.materialId,visible=snapshot(r.end.objects,output);
   if(cue(visible)&&!pending.some(p=>p.output===output)){
    pending.push({event:record.event,source:record.target,sourceCue:record.cue,verb:record.verb,output,outputCue:cue(visible),expires:paid+12});
    if(pending.length>32)pending.shift();
   }
  }
  return record;
 }
 function choose(cs,views,{optional=true}={}){
  const ordinary=base.choose(cs,views,'adaptive',{optional});
  if(!enabled||!optional||!ordinary||ordinary.curiosity)return ordinary;
  const sorted=cs.map((c,index)=>({...c,index})).sort((a,b)=>b.score-a.score);
  const candidate=sorted.find(c=>{
   if(ordinary.base.score-c.score>=1.5)return false;
   const o=snapshot(views,c.action.targetId);
   if(!(o?.count>0))return false;
   return pending.some(p=>p.output===o.id&&p.outputCue===cue(o)&&p.expires>=paid&&paths.some(q=>q.second<p.event&&q.source!==p.source&&q.output!==p.output&&q.producerCue===p.sourceCue&&q.producerVerb===p.verb&&q.outputCue===p.outputCue&&q.operation===c.action.type));
  });
  if(!candidate||candidate.index===ordinary.selected)return ordinary;
  const p=pending.find(p=>p.output===candidate.action.targetId);
  const q=paths.findLast(q=>q.second<p.event&&q.source!==p.source&&q.output!==p.output&&q.producerCue===p.sourceCue&&q.producerVerb===p.verb&&q.outputCue===p.outputCue&&q.operation===candidate.action.type);
  const gap=ordinary.base.score-candidate.score;
  if(!(gap>=0&&gap<1.5))return ordinary;
  return {...ordinary,selected:candidate.index,ranked:false,evidence:null,connection:{prior:[q.first,q.second],source:p.source,output:p.output,produced:p.event,candidate:candidate.action,gap}};
 }
 return Object.freeze({receive,choose,inspect:()=>({base:base.inspect(),paid,pending:structuredClone(pending),paths:structuredClone(paths),events:structuredClone(events)})});
}
