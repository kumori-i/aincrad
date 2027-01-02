// Learn immediate availability for one's OWN attempted motor from visual
// relationships and firsthand work receipts. This is neither ownership,
// consent, a peer-action classifier, nor proof that missing material is gone.
export const SOCIAL_ACCESS_RULES=Object.freeze({recordLimit:128,sightLimit:128,frameTicks:15,maxFrameAge:15,recentTicks:240,minimumDistinct:3,priorMass:2,highRefusal:.8});
const R=SOCIAL_ACCESS_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,integer=Number.isSafeInteger,finite=Number.isFinite,same=(s,x)=>x&&K.every(k=>x[k]===s[k]),point=x=>finite(x?.x)&&finite(x?.y),copy=structuredClone;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const contexts=['scene-visible','peer-contact','recent-peer-contact','unresolved'];
const no=(reason)=>({reason,authority:false,probability:null,supported:false});
export function createOwnSocialAccessExpectation(scope,attest){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!integer(scope.epoch)||scope.epoch<0||typeof attest!=='function')throw TypeError('private access scope and physical witness required');
 const s=copy(scope),records=[],lastSight=new Map(),open=new Map();let lastFrame=-1,lastSequence=-1,lastReceipt=-1,frame=null,closed=false;
 function observe(x){
  if(closed||!same(s,x)||!integer(x.t)||x.t<=lastFrame||typeof x.awake!=='boolean'||!point(x.position)||!Array.isArray(x.sceneIds)||!Array.isArray(x.peerIds)||x.sceneIds.some(y=>!str(y))||x.peerIds.some(y=>!str(y))||new Set(x.sceneIds).size!==x.sceneIds.length||new Set(x.peerIds).size!==x.peerIds.length||x.peerIds.length&&(!str(x.peer)||x.peer===s.actor)||x.peerIds.length&&!x.awake)return false;
  lastFrame=x.t;frame=copy(x);
  for(const target of x.sceneIds){if(!x.peerIds.includes(target)&&x.awake)lastSight.delete(target);}
  for(const target of x.peerIds){if(x.sceneIds.includes(target)){lastSight.delete(target);continue;}lastSight.delete(target);lastSight.set(target,{t:x.t,peer:x.peer});}
  for(const [id,p] of lastSight)if(x.t-p.t>R.recentTicks)lastSight.delete(id);
  while(lastSight.size>R.sightLimit)lastSight.delete(lastSight.keys().next().value);
  return true;
 }
 function context(q){
  if(closed||!same(s,q)||!integer(q.t)||!point(q.position)||!str(q.target)||!str(q.motor))return null;
  if(!frame||!frame.awake||frame.t>=q.t||q.t-frame.t>R.maxFrameAge||dist(q.position,frame.position)>8)return {kind:'unresolved',frameTick:null};
  const scene=frame.sceneIds.includes(q.target),peer=frame.peerIds.includes(q.target),p=lastSight.get(q.target);
  if(scene&&peer)return {kind:'unresolved',frameTick:frame.t};
  if(scene)return {kind:'scene-visible',frameTick:frame.t};
  if(peer)return {kind:'peer-contact',frameTick:frame.t,peer:frame.peer};
  if(p&&p.t<q.t&&q.t-p.t<=R.recentTicks)return {kind:'recent-peer-contact',frameTick:frame.t,lastPeerTick:p.t,peer:p.peer};
  return {kind:'unresolved',frameTick:frame.t};
 }
 function summarize(rows){
  // Each earlier distinct identity contributes ONE fractional vote. Repeated
  // refusals against a single target are not independent supporting objects.
  const groups=new Map();
  for(const r of rows){const g=groups.get(r.target)??[];g.push(r);groups.set(r.target,g);}
  const examples=[...groups].map(([target,gs])=>({target,refused:gs.filter(r=>r.refused).length/gs.length,events:gs.map(r=>r.event)}));
  const mean=examples.reduce((n,g)=>n+g.refused,0);
  return {probability:(1+mean)/(R.priorMass+examples.length),distinct:examples.length,examples};
 }
 function query(q){
  const c=context(q);if(!c)return no('invalid-access-query');
  const all=records.filter(r=>r.end<q.t&&r.target!==q.target&&r.motor===q.motor);
  const base=summarize(all),local=summarize(all.filter(r=>r.context.kind===c.kind));
  const supported=c.kind!=='unresolved'&&local.distinct>=R.minimumDistinct;
  return {reason:supported?'own-learned-visual-access':'insufficient-own-visual-access',authority:false,uncertain:true,context:c,supported,probability:supported?local.probability:base.probability,base,local};
 }
 function begin(q){
  if(closed||!same(s,q)||!integer(q.sequence)||q.sequence<=lastSequence||!integer(q.t)||!str(q.target)||!str(q.motor)||!point(q.position))return null;
  const prediction=query(q);if(!prediction.context)return null;
  lastSequence=q.sequence;const rec={...s,sequence:q.sequence,t:q.t,target:q.target,motor:q.motor,position:copy(q.position),prediction};
  open.set(q.sequence,rec);while(open.size>16)open.delete(open.keys().next().value);return copy(rec);
 }
 function finish(e){
  let r;try{r=attest(s,e)}catch{return null;}
  if(closed||!same(s,r)||!integer(r.sequence)||!integer(r.event)||r.event<=lastReceipt||!integer(r.end)||typeof r.refused!=='boolean'||!finite(r.paid))return null;
  const b=open.get(r.sequence);if(!b||r.target!==b.target||r.motor!==b.motor||r.start!==b.t||r.end<b.t||(r.refused?r.paid!==0||r.end!==b.t:r.paid<=0||r.end<=b.t))return null;
  open.delete(r.sequence);lastReceipt=r.event;
  const z={...s,sequence:b.sequence,event:r.event,target:b.target,motor:b.motor,start:b.t,end:r.end,context:b.prediction.context,refused:r.refused,paid:r.paid};
  records.push(z);if(records.length>R.recordLimit)records.shift();return copy({...z,prediction:b.prediction});
 }
 function abandon(seq){open.delete(seq);}
 return Object.freeze({observe,context,query,begin,finish,abandon,inspect:()=>copy(records),close(){closed=true;records.length=0;open.clear();lastSight.clear();frame=null;}});
}
