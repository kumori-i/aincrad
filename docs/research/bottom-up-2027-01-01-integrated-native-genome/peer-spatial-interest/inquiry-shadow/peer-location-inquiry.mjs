// Seeing another body approach a location may motivate a tentative personal
// inquiry, not transmit purpose or benefit. Reuse generic spatial novelty,
// existing prior protections and the previously used social near-tie bound.
// No imported peer knowledge, body state, reward, action authority or new
// motor. Both route and observation are attested by the trusted host.
import {assessSpatialNovelty} from './spatial-novelty-arbitration.mjs';
export const PEER_LOCATION_INQUIRY_RULES=Object.freeze({nearTie:1.5});
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,x)=>valid(s)&&x&&K.every(k=>x[k]===s[k]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),no=reason=>({reason,authority:false});
export function assessPeerLocationInquiry(scope,view,visits,attestRoute,attestVisit){
 if(!match(scope,view)||typeof attestRoute!=='function'||typeof attestVisit!=='function'||!Array.isArray(visits))return no('scope-or-invalid');
 const ordinary=assessSpatialNovelty(scope,view,attestRoute);
 if(ordinary.reason!=='no-new-route-outranks-ordinary-option')return no(ordinary.reason==='eligible'?'preserve-independent-curiosity':'preserve-prior-protection');
 const evidence=new Map();
 for(const w of visits){
  const a=attestVisit(scope,w);
  if(!a||!match(scope,a)||a.authority!==false||a.provenance!=='personally-visible-peer-near-encounter'||!str(a.peer)||a.peer===scope.actor||!str(a.id)||!point(a.position)||!Array.isArray(a.appearance)||a.appearance.length!==3||!a.appearance.every(str)||!Number.isFinite(a.confirmedAt)||a.confirmedAt>=view.at)continue;
  if(!view.candidates.some(c=>c.id===a.id&&same(c.position,a.position)&&same(c.appearance,a.appearance)))continue;
  const p={...Object.fromEntries(K.map(k=>[k,scope[k]])),id:a.id,position:{...a.position},appearance:[...a.appearance],peer:a.peer,confirmedAt:a.confirmedAt,provenance:a.provenance,authority:false};
  const old=evidence.get(p.id);if(!old||old.confirmedAt<p.confirmedAt)evidence.set(p.id,p);
 }
 if(!evidence.size)return no('no-matching-prior-peer-visit');
 const lowered={...view,base:{...view.base,score:view.base.score-PEER_LOCATION_INQUIRY_RULES.nearTie},candidates:view.candidates.filter(c=>evidence.has(c.id)),routes:view.routes.filter(r=>evidence.has(r.id))};
 const z=assessSpatialNovelty(scope,lowered,attestRoute);if(z.reason!=='eligible')return no('no-social-near-tie');
 const original=z.choice.score,score=original+PEER_LOCATION_INQUIRY_RULES.nearTie;
 if(original>view.base.score||!(score>view.base.score))return no('no-social-near-tie');
 return {reason:'eligible-peer-location-inquiry',authority:false,choice:{...z.choice,ordinaryScore:original,score},base:structuredClone(view.base),observation:evidence.get(z.choice.id)};
}
