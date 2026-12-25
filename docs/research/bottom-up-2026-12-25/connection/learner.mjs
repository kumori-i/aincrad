import {attestedChange} from './outcome-rule.mjs';
const fingerprint=o=>{
 const a=o?.appearance;
 return a&&['shape','color','texture'].every(k=>typeof a[k]==='string')?JSON.stringify([a.shape,a.color,a.texture]):null;
};
const target=(objects,id)=>objects?.find(x=>x.id===id);
export function createLearner(actor,{limit=64,cap=1.5}={}){
 if(typeof actor!=='string'||!Number.isInteger(limit)||limit<1||!Number.isFinite(cap)||cap<=0)throw Error('bad learner config');
 const records=[],experiments=[];
 let lastSequence=0,lastEvent=0,session=null,epoch=null;
 function receive(r){
  const row=r?.completion, token=row?.token,x=row?.result,req=r?.request;
  if(!r?.dispatch?.admitted||token?.actor!==actor||JSON.stringify(token)!==JSON.stringify(r.dispatch.token)||
    !Number.isSafeInteger(token.sequence)||token.sequence<=lastSequence||!Number.isSafeInteger(row.eventId)||row.eventId<=lastEvent||
    (session!==null&&(session!==token.session||epoch!==token.epoch))||
    !req||typeof req.type!=='string'||typeof req.targetId!=='string'||x?.ok!==true||!Number.isFinite(x.durationSeconds)||x.durationSeconds<=0||
    !Number.isFinite(r.end?.elapsed)||!Number.isFinite(r.start?.elapsed)||r.end.elapsed-r.start.elapsed!==x.durationSeconds)return null;
  session=token.session;epoch=token.epoch;lastSequence=token.sequence;lastEvent=row.eventId;
  const e={id:row.eventId,actionId:row.eventId,primitive:req.type,targetId:req.targetId,ok:x.ok,code:x.code,durationSeconds:x.durationSeconds,...(x.resultObjectId?{resultObjectId:x.resultObjectId}:{}),...(x.materialId?{materialId:x.materialId}:{})};
  experiments.push(e);if(experiments.length>limit)experiments.shift();
  const before=target(r.start.objects,req.targetId),after=target(r.end.objects,req.targetId),cue=fingerprint(before);
  // Only the observed "piece separates" consequence is modeled. A no-change
  // observation must see the same still-nonempty source before and after; absent
  // source or successor observation is unknown. No general negative reward.
  if(!cue||cue!==fingerprint(after)||!Number.isFinite(before.count)||before.count<=0)return null;
  const n={id:actor,discovery:{experiments}};
  const positive=!!attestedChange(n,r);
  const negative=!positive&&before.count===after.count&&!x.resultObjectId&&!x.materialId&&
   Array.isArray(r.start.objects)&&Array.isArray(r.end.objects)&&
   !r.end.objects.some(o=>!r.start.objects.some(p=>p.id===o.id));
  if(!positive&&!negative)return null;
  const outcome=Object.freeze({event:row.eventId,at:r.end.elapsed,cue,verb:req.type,target:req.targetId,kind:positive?'change':'unchanged'});
  records.push(outcome);if(records.length>limit)records.shift();
  return outcome;
 }
 function choose(cs,views,mode='adaptive'){
  const sorted=cs.map((c,index)=>({...c,index})).sort((a,b)=>b.score-a.score);
  const base=sorted[0];if(!base)return null;
  if(mode==='native')return {base,selected:base.index,evidence:null,ranked:false};
  const oldest=records.find(r=>r.kind==='change')??null;
  for(const candidate of sorted){
   if(candidate.index===base.index)continue;
   const gap=base.score-candidate.score;if(gap>=cap)break;
   if(!(gap>0))continue;
   const seen=target(views,candidate.action.targetId),cue=fingerprint(seen);
   if(!cue||!(seen.count>0))continue;
   const matches=records.filter(r=>r.cue===cue&&r.verb===candidate.action.type);
   const latest=mode==='oldest'?(oldest?.cue===cue&&oldest?.verb===candidate.action.type?oldest:null):matches.at(-1);
   if(!latest||latest.kind!=='change'||latest.target===seen.id)continue;
   // A stronger native choice already predicts change: leave choice alone
   // rather than manufacture a learning intervention.
   const bc=target(views,base.action.targetId),br=records.filter(r=>r.cue===fingerprint(bc)&&r.verb===base.action.type).at(-1);
   if(mode==='adaptive'&&br?.kind==='change'&&bc?.count>0)return {base,selected:base.index,evidence:null,ranked:false};
   if(mode==='oldest'&&oldest?.cue===fingerprint(bc)&&oldest?.verb===base.action.type&&bc?.count>0)return {base,selected:base.index,evidence:null,ranked:false};
   return {base,selected:candidate.index,evidence:latest,ranked:true,gap};
  }
  return {base,selected:base.index,evidence:null,ranked:false};
 }
 return Object.freeze({receive,choose,inspect:()=>structuredClone({records,experiments})});
}
