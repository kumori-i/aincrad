// Shared genome mechanism: binary sensory-event predictions from earlier
// complete nonoverlapping observer windows. An event is a sensor property
// attested by the host, never a reward, task instruction or peer intention.
// Context descriptors and source identity are opaque, own-observed inputs.
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch),match=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),no=reason=>({reason,authority:false});
export const OBSERVED_WINDOW_RULES=Object.freeze({priorMass:3,sourceLimit:64,coarseLimit:64,specificLimit:128});
const R=OBSERVED_WINDOW_RULES,empty=()=>({count:0,event:0}),add=(x,y)=>{x.count++;x.event+=y?1:0;},sub=(x,y)=>({count:x.count-y.count,event:x.event-y.event}),mean=x=>(x.event+1)/(x.count+2),shrink=(x,p)=>(x.event+R.priorMass*p)/(x.count+R.priorMass),context=x=>x&&str(x.coarse)&&str(x.fine)?{coarse:x.coarse,fine:x.fine}:null;
export function createOwnObservedWindowPredictor(scope,horizonTicks,attest){
 if(!valid(scope)||!stamp(horizonTicks)||!horizonTicks||typeof attest!=='function')throw new TypeError('invalid private observed-window scope');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),total=empty(),coarse=new Map(),specific=new Map(),sources=new Map();let last=-1,closed=false,saturated=false;
 const slot=(m,k)=>{if(!m.has(k))m.set(k,empty());return m.get(k);},fineKey=p=>JSON.stringify([p.coarse,p.fine]);
 function receive(r){
  if(closed)return no('closed');const x=attest(s,r);
  if(!x||!same(x,r)||!match(s,x)||x.authority!==false||x.provenance!=='own-observed-window'||!str(x.source)||!stamp(x.startTick)||!stamp(x.recognizedTick)||x.recognizedTick!==x.startTick+horizonTicks||x.recognizedTick<last||x.observedAtStart!==true||x.complete!==true||typeof x.eventOccurred!=='boolean')return no('unverified-or-foreign-window');
  const p=context(x.context);if(!p)return no('invalid-own-context');const k=fineKey(p),previous=sources.get(x.source);if(previous!==undefined&&x.startTick<previous)return no('overlapping-or-reused-window');
  if(previous===undefined&&sources.size>=R.sourceLimit||!coarse.has(p.coarse)&&coarse.size>=R.coarseLimit||!specific.has(k)&&specific.size>=R.specificLimit){saturated=true;return no('capacity');}
  sources.set(x.source,x.recognizedTick);last=x.recognizedTick;add(total,x.eventOccurred);add(slot(coarse,p.coarse),x.eventOccurred);add(slot(specific,k),x.eventOccurred);
  return {reason:'retained-own-observed-window',authority:false,context:p,eventOccurred:x.eventOccurred,count:total.count};
 }
 function predict(q){
  if(closed||!match(s,q)||!str(q.source)||!stamp(q.t)||q.t<=last||q.observed!==true)return no('scope-stale-or-unobserved');
  const p=context(q.context);if(!p)return no('invalid-own-context');
  if(!total.count)return {reason:'no-earlier-complete-window',authority:false,uncertain:true,general:null,coarse:null,specific:null};
  const d=coarse.get(p.coarse)??empty(),j=specific.get(fineKey(p))??empty(),otherD=sub(total,d),otherFine=sub(d,j);
  const general=mean(total),priorD=mean(otherD),coarseP=d.count?shrink(d,priorD):general,priorFine=otherFine.count?shrink(otherFine,priorD):priorD,specificP=j.count?shrink(j,priorFine):coarseP;
  return {reason:'own-observed-window-estimate',authority:false,uncertain:true,context:p,general:{p:general,count:total.count},coarse:{p:coarseP,count:d.count},specific:{p:specificP,count:j.count},historySaturated:saturated};
 }
 return Object.freeze({receive,predict,inspect:()=>structuredClone({scope:s,horizonTicks,total,coarse:[...coarse],specific:[...specific],sourceCount:sources.size,saturated}),close(){closed=true;coarse.clear();specific.clear();sources.clear();total.count=0;total.event=0;}});
}
