// Generic dependency memory over trusted sensory evidence. No engine, motor list,
// physical geometry, task reward, target creation, or body controller is imported.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),clone=structuredClone;
export const DEPENDENCY_RULES=Object.freeze({maxHistory:64,maxChains:16,nearTie:1.5});
export function createDependencyLearner(actor,adapter,{retainAcrossTravel=true}={}){
 if(typeof actor!=='string'||!actor||!['read','views','ids','sameEntities','context','afterKey','location'].every(k=>typeof adapter?.[k]==='function'))throw new TypeError('trusted dependency adapter and actor required');
 const read=adapter.read,views=adapter.views,idsFor=adapter.ids,exact=adapter.sameEntities,context=adapter.context,keyAfter=adapter.afterKey,location=adapter.location;
 const history=[],chains=[],tried=new Set();let last=null;
 function clear(){history.length=0;chains.length=0;tried.clear();last=null;return null;}
 function receive(r){
  const a=read(actor,r),x=clone(a?.evidence),t=x?.token;
  if(!a||!x||typeof a.boundary!=='boolean'||x.actor!==actor||t?.actor!==actor||typeof t.session!=='string'||!t.session||!Number.isSafeInteger(t.epoch)||!Number.isSafeInteger(t.sequence)||t.sequence<1||!Number.isSafeInteger(x.event)||x.event<1||!same(t,r?.completion?.token)||x.event!==r?.completion?.eventId||x.target!==r?.request?.targetId||typeof x.target!=='string'||!x.target||!Number.isFinite(x.paidSeconds)||x.paidSeconds<=0||x.paidSeconds!==r?.completion?.result?.durationSeconds||r?.completion?.result?.ok!==true)return clear();
  if(a.boundary&&x.kind!=='travel')return clear();
  if(!a.boundary&&(!['change','unchanged','unknown'].includes(x.kind)||x.verb!==r?.request?.type||typeof x.verb!=='string'||!x.verb||x.kind!=='unknown'&&(typeof x.cue!=='string'||!x.cue||typeof x.neighbor!=='string'||!x.neighbor)))return clear();
  if(last&&(!same([last.x.token.actor,last.x.token.session,last.x.token.epoch,last.settled.scene],[t.actor,t.session,t.epoch,r.start.scene])||t.sequence!==last.x.token.sequence+1||x.event!==last.x.event+1||!same(last.settled,r.start)))return clear();
  if(!last&&t.sequence!==1)return null;
  if(a.boundary){
   history.length=0;if(!retainAcrossTravel)chains.length=0;
   last={x,start:clone(r.start),settled:clone(r.settled)};return null;
  }
  const item={x,start:clone(r.start),settled:clone(r.settled)};
  last=item;tried.add(x.target);
  let learned=null;
  if(x.kind==='change'){
   // Search for a paid first change with same stationary neighbor, distinct target.
   for(let j=history.length-1;j>=0&&!learned;j--){
    const a=history[j],f=a.x;if(f.kind!=='change'||f.target===x.target||f.neighbor!==x.neighbor)continue;
    const ids=[f.target,x.target,x.neighbor];
    if(!exact(views(a.settled),views(item.start),ids))continue;
    if(history.slice(j+1).some(z=>!exact(views(a.settled),views(z.start),ids)||!exact(views(a.settled),views(z.settled),ids)))continue;
    const sb=context(views(a.start),x.target),sa=context(views(a.settled),x.target);
    if(!sb||!sa||sb.anchor!==x.neighbor||sa.anchor!==x.neighbor||sb.key!==x.cue||sa.key!==x.cue)continue;
    for(let k=j-1;k>=0;k--){
     const fail=history[k],b=fail.x;
     if(b.kind!=='unchanged'||b.target!==x.target||b.neighbor!==x.neighbor||b.verb!==x.verb||b.cue!==x.cue)continue;
     if(!exact(views(fail.settled),views(a.start),ids)||history.slice(k+1,j).some(z=>!exact(views(a.start),views(z.start),ids)||!exact(views(a.start),views(z.settled),ids)))continue;
     const first=context(views(a.start),f.target);
     if(!first||first.key!==f.cue)continue;
     const rec={firstCue:f.cue,firstAfter:keyAfter(first,f),secondCue:x.cue,secondAfter:keyAfter(sb,x),firstVerb:f.verb,secondVerb:x.verb,firstTarget:f.target,secondTarget:x.target,neighbor:x.neighbor,evidence:[b.event,f.event,x.event],tokens:[b.token,f.token,x.token],sourcePosition:clone(location(a.start))};
     const signature=JSON.stringify([rec.firstCue,rec.firstAfter,rec.secondCue,rec.secondAfter,rec.firstVerb,rec.secondVerb]);
     learned={...rec,signature};const ix=chains.findIndex(z=>z.signature===signature);if(ix>=0)chains.splice(ix,1);chains.push(learned);if(chains.length>DEPENDENCY_RULES.maxChains)chains.shift();break;
    }
   }
  }
  history.push(item);if(history.length>DEPENDENCY_RULES.maxHistory)history.shift();
  return clone(learned);
 }
 function opportunities(cs,observations,native,singleRecords=[]){
  if(!chains.length||!last||!same(views(last.settled),observations))return [];
  const base=cs[native.selected];if(!base)return [];const contexts=new Map(idsFor(observations).map(id=>[id,context(observations,id)]));
  const incumbent=contexts.get(base.action.targetId), known=incumbent&&singleRecords.filter(r=>r.cue===incumbent.key&&r.verb===base.action.type).at(-1)?.kind==='change';
  const result=[];
  for(const rec of chains){
   for(const [id,p] of contexts){
    if(!p||id===rec.firstTarget||id===rec.secondTarget||p.anchor===rec.neighbor)continue;
    // Both prerequisite and successor are actually sensed, with unambiguous shared anchor.
    const kind=p.key===rec.firstCue?'initiation':p.key===rec.firstAfter?'continuation':null;if(!kind)continue;
    const others=[...contexts.values()].filter(q=>q&&q.subject!==id&&q.anchor===p.anchor&&q.key===rec.secondCue);
    if(others.length!==1)continue;const q=others[0],second=q.subject;
    if(second===rec.firstTarget||second===rec.secondTarget||tried.has(second)||kind==='initiation'&&tried.has(id))continue;
    const target=kind==='initiation'?id:second,verb=kind==='initiation'?rec.firstVerb:rec.secondVerb;
    const ix=cs.findIndex(z=>z.action.targetId===target&&z.action.type===verb);if(ix<0)continue;
    const score=cs[ix].score,gap=base.score-score;
    result.push({kind,first:id,second,neighbor:p.anchor,target,verb,selected:ix===native.selected,gap,blockedByKnown:!!native.ranked||!!known,rankable:!native.ranked&&!known&&gap>0&&gap<DEPENDENCY_RULES.nearTie,proof:rec.evidence,sourcePosition:clone(rec.sourcePosition)});
   }
  }
  return clone(result);
 }
 return Object.freeze({receive,opportunities,inspect:()=>clone(chains)});
}
