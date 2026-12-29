import {attestedRelation,pairContext} from './relation-evidence.mjs';
// Experimental ablation: omit ONLY initial relation band from the association key.
const omitBand=k=>JSON.stringify(JSON.parse(k).filter((_,i)=>i!==2));
export function createBlindLearner(actor){
 const records=[],tried=new Set();let session=null,epoch=null,serial=0,event=0;
 function receive(receipt,{mask=false}={}){
  const token=receipt?.completion?.token;
  if(token?.actor!==actor||typeof token.session!=='string'||!Number.isSafeInteger(token.epoch)||!Number.isSafeInteger(token.sequence)||token.sequence<=serial||!Number.isSafeInteger(receipt.completion.eventId)||receipt.completion.eventId<=event||session!==null&&(session!==token.session||epoch!==token.epoch))return null;
  const x=attestedRelation(actor,receipt);
  if(!x.ok)return null;
  session=token.session;epoch=token.epoch;serial=token.sequence;event=x.event;tried.add(x.target);
  if(mask)return null;
  records.push(x);if(records.length>64)records.shift();return structuredClone(x);
 }
 function choose(cs,views,mode='active'){
  const sorted=cs.map((c,index)=>({...c,index})).sort((a,b)=>b.score-a.score),base=sorted[0];
  const no={base,selected:base.index,evidence:null,ranked:false};
  if(mode!=='active')return no;
  const context=id=>pairContext(views,id);
  const match=c=>{const a=context(c.action.targetId);return a?records.filter(r=>omitBand(r.cue)===omitBand(a.key)&&r.verb===c.action.type).at(-1):null;};
  if(match(base)?.kind==='change')return no;
  for(const z of sorted.slice(1)){
   const gap=base.score-z.score;if(gap>=1.5)break;if(!(gap>0)||tried.has(z.action.targetId))continue;
   const r=match(z);if(!r||r.kind!=='change'||r.target===z.action.targetId)continue;
   return {base,selected:z.index,evidence:structuredClone(r),ranked:true,gap};
  }
  return no;
 }
 return Object.freeze({receive,choose,inspect:()=>structuredClone(records)});
}
