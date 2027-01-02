// Generic private time-to-observed-consequence learning. Earlier paid
// episodes without a recognized effect are right-censored at the current
// observation time, not labeled failure. Host channels are arbitrary
// sensed bodily/effect dimensions; no task reward or prescribed duration.
export const TIME_TO_EFFECT_RULES=Object.freeze({episodeLimit:128,maxWaves:16,maxChannels:32,minDistinct:2});
const R=TIME_TO_EFFECT_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,time=x=>Number.isFinite(x)&&x>=0,same=(s,x)=>x&&K.every(k=>s[k]===x[k]),no=(reason,extra={})=>({reason,authority:false,guaranteed:false,...extra});
export function createOwnTimeToEffect(scope,channels,attestSample,attestEffect){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||!Array.isArray(channels)||!channels.length||channels.length>R.maxChannels||!channels.every(str)||new Set(channels).size!==channels.length||typeof attestSample!=='function'||typeof attestEffect!=='function')throw TypeError('invalid time-to-effect ports');
 const s=structuredClone(scope),axes=new Set(channels),episodes=new Map();let lastSample=-1,lastEffect=-1,closed=false,lostAdverse=false;
 function register(raw){
  if(closed)return null;let r;try{r=attestSample(s,raw)}catch{return null}
  if(!same(s,r)||!['identity','target','cue','motor','receipt'].every(k=>str(r[k]))||r.detail!==null&&!str(r.detail)||!time(r.startedAt)||!time(r.paidAt)||r.paidAt<=r.startedAt||r.paidAt<lastSample||!time(r.paid)||r.paid<=0||r.paid>r.paidAt-r.startedAt+1e-8||episodes.has(r.identity))return null;
  const e={...s,...Object.fromEntries(['identity','target','cue','detail','motor','receipt','startedAt','paidAt','paid'].map(k=>[k,structuredClone(r[k])])),waves:[]};episodes.set(e.identity,e);lastSample=e.paidAt;
  if(episodes.size>R.episodeLimit){const k=episodes.keys().next().value;if(episodes.get(k).waves.some(w=>w.adverse))lostAdverse=true;episodes.delete(k);}
  return structuredClone(e);
 }
 function observe(raw){
  if(closed)return null;let r;try{r=attestEffect(s,raw)}catch{return null}
  const e=episodes.get(r?.identity);
  if(!same(s,r)||!e||!str(r.event)||!time(r.at)||r.at<=e.paidAt||r.at<lastEffect||typeof r.adverse!=='boolean'||!Array.isArray(r.positive)||new Set(r.positive).size!==r.positive.length||r.positive.some(k=>!axes.has(k))||e.waves.length>=R.maxWaves||e.waves.some(x=>x.event===r.event))return null;
  const w={event:r.event,at:r.at,positive:[...r.positive],adverse:r.adverse};e.waves.push(w);lastEffect=r.at;return structuredClone(w);
 }
 function query(q){
  if(closed||!same(s,q)||!time(q.at)||!['target','cue','motor'].every(k=>str(q[k]))||q.detail!==null&&!str(q.detail)||!axes.has(q.channel)||!time(q.horizon))return no('invalid-time-to-effect-query');
  const past=[...episodes.values()].filter(e=>e.target!==q.target&&e.motor===q.motor&&e.paidAt<q.at).map(e=>{
   const waves=e.waves.filter(w=>w.at<q.at),positive=waves.find(w=>w.positive.includes(q.channel)&&!w.adverse);
   return {target:e.target,cue:e.cue,detail:e.detail,identity:e.identity,follow:positive?positive.at-e.paidAt:q.at-e.paidAt,event:!!positive,adverse:waves.some(w=>w.adverse)};
  });
  // Equal contribution per distinct previously sampled physical identity.
  // Within an identity, repeated paid episodes are separate event/censor
  // windows but share unit total weight. Event absence is never a harm label.
  function estimate(es){
   const groups=new Map();for(const x of es){if(!groups.has(x.target))groups.set(x.target,[]);groups.get(x.target).push(x);}
   const rows=[...groups.values()].flatMap(xs=>xs.map(x=>({...x,weight:1/xs.length}))),times=[...new Set(rows.filter(x=>x.event).map(x=>x.follow))].sort((a,b)=>a-b);let survival=1,median=null;
   const curve=[];
   for(const t of times){const atRisk=rows.filter(x=>x.follow>=t-1e-6).reduce((v,x)=>v+x.weight,0),events=rows.filter(x=>x.event&&Math.abs(x.follow-t)<=1e-6).reduce((v,x)=>v+x.weight,0);
    // Collapse numerical roundoff-equivalent event times, not observations.
    if(curve.length&&Math.abs(curve.at(-1).at-t)<=1e-6)continue;
    survival*=Math.max(0,1-events/atRisk);if(median===null&&survival<=.5)median=t;curve.push({at:t,atRisk,events,cdf:1-survival});
   }
   const within=curve.filter(x=>x.at<=q.horizon+1e-6).at(-1),probability=within?.cdf??0,followed=rows.filter(x=>x.follow>=q.horizon-1e-6).reduce((v,x)=>v+x.weight,0);
   const supported=groups.size>=R.minDistinct&&(followed>0||probability>=1-1e-9);
   return {supported,distinct:groups.size,episodes:rows.length,observed:rows.filter(x=>x.event).length,censored:rows.filter(x=>!x.event).length,followedAtHorizon:followed,probability:supported?probability:null,median,curve};
  }
  const local=past.filter(x=>x.cue===q.cue),specific=local.filter(x=>x.detail===q.detail),broad=estimate(past.filter(x=>!x.adverse)),coarse=estimate(local.filter(x=>!x.adverse)),detail=estimate(specific.filter(x=>!x.adverse));
  const data={broad,coarse,detail,selected:detail.supported?'detail':coarse.supported?'coarse':null};
  if(lostAdverse||local.some(x=>x.adverse))return no('own-adverse-or-older-adverse-unresolved',data);
  return no(data.selected?'conditional-observed-effect-timing':'insufficient-prior-observation-horizon',data);
 }
 return Object.freeze({register,observe,query,inspect:()=>structuredClone([...episodes]),close(){closed=true;episodes.clear();}});
}
