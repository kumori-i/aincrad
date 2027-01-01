// World-neutral private experience of sensory continuity over an observed
// interval. The host attests starts and actual subsequent visible/missing
// samples. This is a prediction of available information, not a reward,
// target identity/intent forecast or action authority.
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch),match=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),no=reason=>({reason,authority:false});
export const VISIBILITY_CONTINUITY_RULES=Object.freeze({priorMass:3,distanceBands:[.5,.8],motionThreshold:.025,sourceLimit:64});
const R=VISIBILITY_CONTINUITY_RULES,fresh=()=>({count:0,loss:0}),add=(x,loss)=>{x.count++;x.loss+=loss?1:0;},sub=(x,y)=>({count:x.count-y.count,loss:x.loss-y.loss}),mean=x=>(x.loss+1)/(x.count+2),shrink=(x,p)=>(x.loss+R.priorMass*p)/(x.count+R.priorMass);
function profile(x){
 if(!Number.isFinite(x?.rangeFraction)||x.rangeFraction<0||x.rangeFraction>1+1e-9||!(x.radialFractionPerSecond===null||Number.isFinite(x.radialFractionPerSecond)))return null;
 const d=x.rangeFraction<R.distanceBands[0]?'inner':x.rangeFraction<R.distanceBands[1]?'middle':'edge',v=x.radialFractionPerSecond;
 const m=v===null?'unknown':v>R.motionThreshold?'receding':v<-R.motionThreshold?'approaching':'steady';
 return {d,m};
}
export function createOwnVisibilityContinuityMemory(scope,horizonTicks,attest){
 if(!valid(scope)||!stamp(horizonTicks)||!horizonTicks||typeof attest!=='function')throw new TypeError('invalid private visibility scope');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),total=fresh(),distances=new Map(),specifics=new Map(),sources=new Map();let last=-1,closed=false,saturated=false;
 const slot=(m,k)=>{if(!m.has(k))m.set(k,fresh());return m.get(k);};
 function receive(r){
  if(closed)return no('closed');const x=attest(s,r);
  if(!x||!same(x,r)||!match(s,x)||x.authority!==false||x.provenance!=='own-visible-continuity-observation'||!str(x.source)||!stamp(x.startTick)||!stamp(x.recognizedTick)||x.recognizedTick!==x.startTick+horizonTicks||x.recognizedTick<last||x.visibleAtStart!==true||x.complete!==true||typeof x.loss!=='boolean')return no('unverified-or-foreign-window');
  const p=profile(x.features);if(!p)return no('invalid-own-features');
  const previous=sources.get(x.source);if(previous!==undefined&&x.startTick<previous)return no('overlapping-or-reused-window');
  if(previous===undefined&&sources.size>=R.sourceLimit){saturated=true;return no('source-capacity');}
  sources.set(x.source,x.recognizedTick);last=x.recognizedTick;
  add(total,x.loss);add(slot(distances,p.d),x.loss);add(slot(specifics,p.d+'|'+p.m),x.loss);
  return {reason:'retained-own-visibility-window',authority:false,bucket:p,loss:x.loss,count:total.count};
 }
 function predict(q){
  if(closed||!match(s,q)||!str(q.source)||!stamp(q.t)||q.t<=last||q.visible!==true)return no('scope-stale-or-unseen');
  const p=profile(q.features);if(!p)return no('invalid-own-features');
  if(!total.count)return {reason:'no-earlier-complete-window',authority:false,uncertain:true,general:null,distance:null,specific:null};
  const d=distances.get(p.d)??fresh(),j=specifics.get(p.d+'|'+p.m)??fresh(),otherD=sub(total,d),otherMotion=sub(d,j);
  const general=mean(total),priorD=mean(otherD),distance=d.count?shrink(d,priorD):general,priorMotion=otherMotion.count?shrink(otherMotion,priorD):priorD,specific=j.count?shrink(j,priorMotion):distance;
  return {reason:'own-observed-continuity-estimate',authority:false,uncertain:true,bucket:p,general:{p:general,count:total.count},distance:{p:distance,count:d.count},specific:{p:specific,count:j.count},sourceHistorySaturated:saturated};
 }
 return Object.freeze({receive,predict,inspect:()=>structuredClone({scope:s,horizonTicks,total,distances:[...distances],specifics:[...specifics],sourceCount:sources.size,saturated}),close(){closed=true;distances.clear();specifics.clear();sources.clear();total.count=0;total.loss=0;}});
}
