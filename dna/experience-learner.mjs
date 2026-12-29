// Portable actor-owned learning mechanism, extracted from the frozen
// research relation learner. The adapter is trusted integration code, never
// supplied by another agent, a save, an observation, or an external message.
export const EXPERIENCE_RULES=Object.freeze({maxRecords:64,nearTie:1.5});
export function createExperienceLearner(actor,adapter){
 if(typeof actor!=='string'||!actor||typeof adapter?.attest!=='function'||typeof adapter?.contextFor!=='function')throw new TypeError('trusted evidence adapter and actor required');
 const attest=adapter.attest,contextFor=adapter.contextFor;
 const records=[],tried=new Set();let session=null,epoch=null,serial=0,event=0;
 function receive(receipt,{mask=false}={}){
  const token=receipt?.completion?.token;
  if(token?.actor!==actor||typeof token.session!=='string'||!token.session||!Number.isSafeInteger(token.epoch)||!Number.isSafeInteger(token.sequence)||token.sequence<=serial||!Number.isSafeInteger(receipt.completion.eventId)||receipt.completion.eventId<=event||session!==null&&(session!==token.session||epoch!==token.epoch))return null;
  const x=attest(actor,receipt);
  // The adapter establishes the actual paid physical outcome from the host's
  // own sensory/receipt evidence. This check binds it to the original action.
  if(!x?.ok||!['change','unchanged'].includes(x.kind)||x.actor!==actor||x.event!==receipt.completion.eventId||JSON.stringify(x.token)!==JSON.stringify(token)||x.target!==receipt.request?.targetId||x.verb!==receipt.request?.type||typeof x.cue!=='string'||!x.cue||typeof x.target!=='string'||!x.target||typeof x.verb!=='string'||!x.verb||!Number.isFinite(x.paidSeconds)||x.paidSeconds<=0)return null;
  session=token.session;epoch=token.epoch;serial=token.sequence;event=x.event;tried.add(x.target);
  if(mask)return null;
  records.push(structuredClone(x));if(records.length>EXPERIENCE_RULES.maxRecords)records.shift();
  return structuredClone(x);
 }
 function choose(cs,views,mode='active'){
  if(!Array.isArray(cs)||!cs.length)return {base:null,selected:null,evidence:null,ranked:false};
  if(cs.some(c=>!Number.isFinite(c?.score)||typeof c.action?.targetId!=='string'||typeof c.action?.type!=='string'))throw new TypeError('invalid feasible menu');
  const sorted=cs.map((c,index)=>({...c,index})).sort((a,b)=>b.score-a.score),base=sorted[0];
  const no={base,selected:base.index,evidence:null,ranked:false};
  if(mode!=='active')return no;
  const match=c=>{const cue=contextFor(views,c.action.targetId);return typeof cue==='string'?records.filter(r=>r.cue===cue&&r.verb===c.action.type).at(-1):null;};
  if(match(base)?.kind==='change')return no;
  for(const z of sorted.slice(1)){
   const gap=base.score-z.score;if(gap>=EXPERIENCE_RULES.nearTie)break;if(!(gap>0)||tried.has(z.action.targetId))continue;
   const r=match(z);if(!r||r.kind!=='change'||r.target===z.action.targetId)continue;
   return {base,selected:z.index,evidence:structuredClone(r),ranked:true,gap};
  }
  return no;
 }
 return Object.freeze({receive,choose,inspect:()=>structuredClone(records)});
}
