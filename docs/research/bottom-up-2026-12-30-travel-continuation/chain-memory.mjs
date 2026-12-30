import {attestedRelation,pairContext} from './relation-evidence.mjs';
import {attestTravel} from './travel-proof.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),clone=structuredClone;
const pick=(os,ids)=>ids.map(id=>os.find(o=>o.id===id));
const exact=(a,b,ids)=>same(pick(a,ids),pick(b,ids));
const keyOf=(ctx,band)=>{const k=JSON.parse(ctx.key);k[2]=band;return JSON.stringify(k);};
export function createChainMemory(actor,{retainAcrossTravel=true}={}){
 const history=[],chains=[],tried=new Set();let last=null;
 function receive(r){
  if(r?.request?.type==='move'){
   const x=attestTravel(actor,r);
   if(!x.ok||(!last&&x.token?.sequence!==1)||last&&(!same(last.settled,r.start)||x.token.sequence!==last.x.token.sequence+1||x.event!==last.x.event+1)){
    history.length=0;chains.length=0;tried.clear();last=null;return null;
   }
   history.length=0;if(!retainAcrossTravel)chains.length=0;
   last={x,start:clone(r.start),settled:clone(r.settled)};return null;
  }
  let x=attestedRelation(actor,r);
  if(!same(r?.start?.position,r?.end?.position)||!same(r?.end?.position,r?.settled?.position)||!same(r?.start?.exits,r?.end?.exits)||!same(r?.end?.exits,r?.settled?.exits))x={ok:false,reason:'unlicensed-movement'};
  if(!x.ok){
   // An ambiguous nearest pair cannot supply evidence, but its already-validated
   // scope, paid receipt and settled observations can bridge an observed interval.
   if(x.reason==='ambiguous-pair'){x={kind:'unknown',token:clone(r.completion.token),event:r.event.id,target:r.request.targetId};}
   else{history.length=0;chains.length=0;tried.clear();last=null;return null;}
  }
  // Refuse cross-scope, replay, skipped receipts, or unexplained discontinuity.
  if(last&&(!same([last.x.token.actor,last.x.token.session,last.x.token.epoch,last.settled.scene],[x.token.actor,x.token.session,x.token.epoch,r.start.scene])||x.token.sequence!==last.x.token.sequence+1||x.event!==last.x.event+1||!same(last.settled,r.start))){
   history.length=0;chains.length=0;tried.clear();last=null;return null;
  }
  if(!last&&history.length===0&&x.token.sequence!==1){return null;}
  const item={x,start:clone(r.start),settled:clone(r.settled)};
  last=item;tried.add(x.target);
  let learned=null;
  if(x.kind==='change'){
   // Search for a paid first change with same stationary neighbor, distinct target.
   for(let j=history.length-1;j>=0&&!learned;j--){
    const a=history[j],f=a.x;if(f.kind!=='change'||f.target===x.target||f.neighbor!==x.neighbor)continue;
    const ids=[f.target,x.target,x.neighbor];
    if(!exact(a.settled.objects,item.start.objects,ids))continue;
    if(history.slice(j+1).some(z=>!exact(a.settled.objects,z.start.objects,ids)||!exact(a.settled.objects,z.settled.objects,ids)))continue;
    const sb=pairContext(a.start.objects,x.target),sa=pairContext(a.settled.objects,x.target);
    if(!sb||!sa||sb.neighbor.id!==x.neighbor||sa.neighbor.id!==x.neighbor||sb.key!==x.cue||sa.key!==x.cue)continue;
    for(let k=j-1;k>=0;k--){
     const fail=history[k],b=fail.x;
     if(b.kind!=='unchanged'||b.target!==x.target||b.neighbor!==x.neighbor||b.verb!==x.verb||b.cue!==x.cue)continue;
     if(!exact(fail.settled.objects,a.start.objects,ids)||history.slice(k+1,j).some(z=>!exact(a.start.objects,z.start.objects,ids)||!exact(a.start.objects,z.settled.objects,ids)))continue;
     const first=pairContext(a.start.objects,f.target);
     if(!first||first.key!==f.cue)continue;
     const rec={firstCue:f.cue,firstAfter:keyOf(first,f.to),secondCue:x.cue,secondAfter:keyOf(sb,x.to),firstVerb:f.verb,secondVerb:x.verb,firstTarget:f.target,secondTarget:x.target,neighbor:x.neighbor,evidence:[b.event,f.event,x.event],tokens:[b.token,f.token,x.token],sourcePosition:clone(a.start.position)};
     const signature=JSON.stringify([rec.firstCue,rec.firstAfter,rec.secondCue,rec.secondAfter,rec.firstVerb,rec.secondVerb]);
     learned={...rec,signature};const ix=chains.findIndex(z=>z.signature===signature);if(ix>=0)chains.splice(ix,1);chains.push(learned);if(chains.length>16)chains.shift();break;
    }
   }
  }
  history.push(item);if(history.length>64)history.shift();
  return clone(learned);
 }
 function opportunities(cs,views,native,singleRecords=[]){
  if(!chains.length||!last||!same(last.settled.objects,views))return [];
  const base=cs[native.selected], contexts=new Map(views.map(o=>[o.id,pairContext(views,o.id)]));
  const incumbent=contexts.get(base.action.targetId), known=incumbent&&singleRecords.filter(r=>r.cue===incumbent.key&&r.verb===base.action.type).at(-1)?.kind==='change';
  const result=[];
  for(const rec of chains){
   for(const [id,p] of contexts){
    if(!p||id===rec.firstTarget||id===rec.secondTarget||p.neighbor.id===rec.neighbor)continue;
    // Both prerequisite and successor are actually sensed, with unambiguous shared anchor.
    const kind=p.key===rec.firstCue?'initiation':p.key===rec.firstAfter?'continuation':null;if(!kind)continue;
    const others=[...contexts.values()].filter(q=>q&&q.subject.id!==id&&q.neighbor.id===p.neighbor.id&&q.key===rec.secondCue);
    if(others.length!==1)continue;const q=others[0],second=q.subject.id;
    if(second===rec.firstTarget||second===rec.secondTarget||tried.has(second)||kind==='initiation'&&tried.has(id))continue;
    const target=kind==='initiation'?id:second,verb=kind==='initiation'?rec.firstVerb:rec.secondVerb;
    const ix=cs.findIndex(z=>z.action.targetId===target&&z.action.type===verb);if(ix<0)continue;
    const score=cs[ix].score,gap=base.score-score;
    result.push({kind,first:id,second,neighbor:p.neighbor.id,target,verb,selected:ix===native.selected,gap,blockedByKnown:!!native.ranked||!!known,rankable:!native.ranked&&!known&&gap>0&&gap<1.5,proof:rec.evidence,sourcePosition:clone(rec.sourcePosition)});
   }
  }
  return result;
 }
 return Object.freeze({receive,opportunities,inspect:()=>clone(chains)});
}
