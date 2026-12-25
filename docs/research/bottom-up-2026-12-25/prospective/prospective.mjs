import {newConnectionLearner} from './connection.mjs';
const get=(xs,id)=>xs?.find(o=>o.id===id);
const cue=o=>o?.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
export function newProspectiveLearner(actor,{enabled=true}={}){
 const base=newConnectionLearner(actor),events=[];
 let offer=null,intention=null,used=false;
 function close(reason,at){if(intention){events.push({type:'closed',reason,at,first:intention.first});intention=null;}}
 function receive(r){
  const earlier=base.inspect(),record=base.receive(r),now=base.inspect();
  if(now.paid===earlier.paid)return record;
  const selection=offer;offer=null;
  if(intention){
   const p=intention,before=get(r.start.objects,p.output),after=get(r.end.objects,p.output);
   if(p.expires<now.paid||cue(before)!==p.path.outputCue||cue(after)!==p.path.outputCue){close('lost-or-expired',now.paid);}
   else if(r.request.targetId===p.output){
    const resultId=r.completion.result.resultObjectId??r.completion.result.materialId;
    const result=get(r.end.objects,resultId);
    const good=record?.kind==='change'&&record.verb===p.path.operation&&cue(result)===p.path.resultCue&&resultId!==p.output;
    events.push({type:'second-completion',first:p.first,event:r.completion.eventId,target:p.output,expected:p.path.operation,actual:r.request.type,success:good,at:now.paid});
    close(good?'completed':'contradicted-or-unknown',now.paid);
   }
  }
  if(!selection||used||selection.paid!==earlier.paid||r.request.type!==selection.action.type||r.request.targetId!==selection.action.targetId)return record;
  used=true;
  const resultId=r.completion.result.resultObjectId??r.completion.result.materialId;
  const visible=get(r.end.objects,resultId);
  const good=record?.kind==='change'&&record.cue===selection.path.producerCue&&record.verb===selection.path.producerVerb&&cue(visible)===selection.path.outputCue;
  events.push({type:'first-completion',event:r.completion.eventId,source:r.request.targetId,expected:selection.path.outputCue,actual:cue(visible),output:resultId,success:good,prior:[selection.path.first,selection.path.second],at:now.paid});
  if(good)intention={path:selection.path,source:r.request.targetId,output:resultId,first:r.completion.eventId,expires:now.paid+4};
  return record;
 }
 function choose(cs,views,{optional=true}={}){
  offer=null;
  const ordinary=base.choose(cs,views,{optional});
  if(!optional){close('nonoptional',base.inspect().paid);return ordinary;}
  if(!enabled||!ordinary)return ordinary;
  const state=base.inspect(),sorted=cs.map((c,index)=>({...c,index})).sort((a,b)=>b.score-a.score);
  if(intention){
   const p=intention,seen=get(views,p.output);
   if(state.paid>=p.expires||cue(seen)!==p.path.outputCue||!(seen.count>0)){close('lost-or-expired',state.paid);return ordinary;}
   if(ordinary.curiosity)return ordinary;
   const candidate=sorted.find(c=>c.action.targetId===p.output&&c.action.type===p.path.operation&&ordinary.base.score-c.score<1.5);
   if(!candidate||candidate.index===ordinary.selected)return ordinary;
   const gap=ordinary.base.score-candidate.score;if(!(gap>=0&&gap<1.5))return ordinary;
   return {...ordinary,selected:candidate.index,ranked:false,evidence:null,connection:undefined,prospective:{phase:'second',first:p.first,output:p.output,prior:[p.path.first,p.path.second],gap}};
  }
  if(used||ordinary.curiosity||ordinary.connection)return ordinary;
  const options=sorted.flatMap(c=>{
   if(ordinary.base.score-c.score>=1.5)return [];
   const o=get(views,c.action.targetId);
   if(!(o?.count>0)||state.base.experiments.some(e=>e.targetId===o.id))return [];
   const q=state.paths.findLast(q=>q.source!==o.id&&q.producerCue===cue(o)&&q.producerVerb===c.action.type);
   return q?[{candidate:c,path:q}]:[];
  });
  if(!options.length)return ordinary;
  // If base already chooses a viable remembered first, this adds no evidence.
  if(options.some(x=>x.candidate.index===ordinary.selected))return ordinary;
  const {candidate,path}=options[0],gap=ordinary.base.score-candidate.score;
  if(!(gap>=0&&gap<1.5))return ordinary;
  offer={paid:state.paid,action:structuredClone(candidate.action),path};
  return {...ordinary,selected:candidate.index,ranked:false,evidence:null,prospective:{phase:'first',prior:[path.first,path.second],source:candidate.action.targetId,gap}};
 }
 return Object.freeze({receive,choose,inspect:()=>({base:base.inspect(),intention:structuredClone(intention),used,events:structuredClone(events)})});
}
