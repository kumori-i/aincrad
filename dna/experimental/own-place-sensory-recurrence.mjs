// Private own sensory-place exposure. No source position, hidden presence,
// identity intent, task reward or movement authority enters this module.
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),match=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]),no=reason=>({reason,authority:false});
export const PLACE_SENSORY_RECURRENCE_RULES=Object.freeze({historyLimit:64,priorMass:3,cellLimit:128});
const R=PLACE_SENSORY_RECURRENCE_RULES,cnt=x=>({count:x.length,event:x.filter(y=>y.eventOccurred).length}),mean=x=>(x.event+1)/(x.count+2),shrink=(x,p)=>(x.event+R.priorMass*p)/(x.count+R.priorMass);
export function createOwnPlaceSensoryRecurrence(scope,{cellSize,cadenceTicks,windowTicks},attestFrame){
 if(!valid(scope)||!Number.isFinite(cellSize)||cellSize<=0||!stamp(cadenceTicks)||cadenceTicks===0||!stamp(windowTicks)||windowTicks<cadenceTicks||windowTicks%cadenceTicks||typeof attestFrame!=='function')throw new TypeError('invalid private place configuration');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),history=[],seenCells=new Set(),count={};let lastTick=-1,lastCell=null,lastPosition=null,lastSourceVisible=null,pending=null,closed=false,saturated=false;
 const cell=p=>JSON.stringify([Math.floor(p.x/cellSize),Math.floor(p.y/cellSize)]),inc=k=>count[k]=(count[k]??0)+1;
 function censor(reason){if(pending)inc(reason);pending=null;}
 function receive(f){
  if(closed||!match(s,f)||!stamp(f.t)||f.t<=lastTick)return no('closed-scope-or-clock');
  const x=attestFrame(s,f);if(!x||!same(x,f)||x.provenance!=='own-visible-place-sample'||x.authority!==false||!point(x.position)||typeof x.awake!=='boolean'||typeof x.observedSourceVisible!=='boolean')return no('unattested-sample');
  const now=cell(x.position),continuous=lastTick<0||x.t-lastTick===cadenceTicks,changed=now!==lastCell;
  if(!continuous||!x.awake)censor('incomplete-visit');
  if(changed){censor('short-visit');if(!seenCells.has(now)&&seenCells.size>=R.cellLimit)saturated=true;
   if(!saturated){seenCells.add(now);if(x.awake&&continuous)pending={...s,cell:now,entryTick:x.t,entryPosition:{...x.position},entrySourceVisible:x.observedSourceVisible,eventOccurred:false,samples:1};else inc('unknown-entry');}}
  lastTick=x.t;lastCell=now;lastPosition=x.awake?{...x.position}:null;lastSourceVisible=x.awake?x.observedSourceVisible:null;
  if(!pending)return no('no-complete-new-visit');
  if(x.t>pending.entryTick){pending.samples++;if(x.observedSourceVisible)pending.eventOccurred=true;}
  if(x.t-pending.entryTick<windowTicks)return no('visit-in-progress');
  if(x.t-pending.entryTick!==windowTicks||pending.samples!==windowTicks/cadenceTicks+1){censor('incomplete-visit');return no('incomplete-visit');}
  const r={...pending,recognizedTick:x.t,windowTicks,cadenceTicks,provenance:'own-completed-place-sensory-exposure',authority:false};history.push(r);if(history.length>R.historyLimit)history.shift();pending=null;inc('completed');if(r.eventOccurred)inc('witnessed');return {reason:'retained-own-completed-place-exposure',authority:false,record:structuredClone(r)};
 }
 function predict(q){
  if(closed||saturated||!match(s,q)||!stamp(q.t)||q.t<=lastTick||q.t-lastTick>cadenceTicks||!lastPosition||!point(q.position)||!same(q.position,lastPosition)||!point(q.target)||typeof q.entrySourceVisible!=='boolean'||q.entrySourceVisible!==lastSourceVisible)return no('scope-stale-or-unobserved');
  const c=cell(q.target),prior=history.filter(x=>x.recognizedTick<q.t&&x.entrySourceVisible===q.entrySourceVisible),own=prior.filter(x=>x.cell===c),other=prior.filter(x=>x.cell!==c);if(!own.length)return {reason:'no-prior-comparable-own-place-visit',authority:false,uncertain:true,cell:c,general:prior.length?{p:mean(cnt(prior)),count:prior.length}:null,conditioned:null};
  const a=cnt(own),o=cnt(other),p=o.count?shrink(a,mean(o)):mean(a);return {reason:'own-place-sensory-estimate',authority:false,uncertain:true,cell:c,general:{p:mean(cnt(prior)),count:prior.length},conditioned:{p,count:a.count,witnessed:a.event},other:{p:mean(o),count:o.count},historyLimit:R.historyLimit};
 }
 return Object.freeze({receive,predict,cell,inspect:()=>structuredClone({scope:s,history,seenCells:[...seenCells],counts:count,saturated}),close(){closed=true;history.length=0;seenCells.clear();pending=null;lastPosition=null;lastSourceVisible=null;}});
}
