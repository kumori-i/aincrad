// An individually chosen, attested approach can leave a pending inquiry
// after care takes priority. No new action, route, task value, or peer label.
// The host certifies private arrival/decision/physical receipts; the memory
// never presumes that another's release grants access or that material is food.
export const OPPORTUNITY_INTENTION_RULES=Object.freeze({maximumAgeSeconds:180,maximumScoreGap:1.5,maxOptions:64,minimumDistinctOwn:1});
const R=OPPORTUNITY_INTENTION_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite,time=x=>finite(x)&&x>=0,tick=x=>Number.isSafeInteger(x)&&x>=0,same=(s,x)=>x&&K.every(k=>s[k]===x[k]),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),point=p=>finite(p?.x)&&finite(p?.y),cue=o=>o?.appearance&&['shape','color','texture'].every(k=>str(o.appearance[k]))?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),no=(reason,extra={})=>({reason,authority:false,index:0,...extra});
function privateScope(s){return s&&['actor','session','scene'].every(k=>str(s[k]))&&tick(s.epoch);}
export function createPrivateOpportunityIntention(scope,attest){
 if(!privateScope(scope)||typeof attest!=='function')throw TypeError('private opportunity intention scope and attestation');
 const s=structuredClone(scope);let intent=null,closed=false,lastTick=-1;
 const verify=(kind,raw)=>{try{const e=attest(s,kind,raw);return same(s,e)&&e.kind===kind?e:null}catch{return null}};
 function retire(reason){const previous=intent;intent=null;return no(reason,{previous:structuredClone(previous)});}
 function form(offer,raw){
  if(closed||intent||!same(s,offer?.scope)||offer?.result?.reason!=='eligible-observed-custody-approach'||offer.result.authority!==false||offer.actualNeed!=='understanding'||!eq(offer.actual,offer.result.choice?.action)||!tick(offer.t)||!time(offer.args?.at))return no('invalid-own-selection');
  const p=offer.result.priorObservation,o=p?.observation,target=offer.result.source?.id;
  if(!same(s,o)||o.subject===s.actor||p.supported!==true||p.delta!==-1||p.authority!==false||p.uncertain!==true||p.reason!=='own-learned-relative-custody'||o.relation!=='body-scene'||!tick(o.end)||o.end>=offer.t||offer.t-o.end>3600||!str(target)||o.target!==target||!str(o.cue)||p.local?.distinct<3||!finite(p.probabilities?.[0])||p.probabilities[0]<.75||!(p.probabilities[0]>p.base?.probabilities?.[0]))return no('unsupported-observation');
  const e=verify('arrival',raw);
  if(!e||e.target!==target||e.cue!==o.cue||e.decisionTick!==offer.t||!eq(e.action,offer.actual)||!tick(e.t)||e.t<=offer.t||e.t<=lastTick||e.startedAt!==offer.args.at||!time(e.at)||e.at<=e.startedAt||!finite(e.paid)||e.paid<=0||e.paid>e.at-e.startedAt+1e-8||e.reached!==true||e.visible!==true||!str(e.receipt))return no('unverified-arrival');
  const xs=offer.result.ownPaidCustodyExamples;
  const prior=Array.isArray(xs)?xs.filter(x=>same(s,x)&&x.target!==target&&str(x.target)&&x.cue===o.cue&&str(x.motor)&&x.delta===1&&x.ok===true&&time(x.at)&&x.at<e.startedAt&&finite(x.paid)&&x.paid>0&&((tick(x.event)&&x.event>0)||str(x.event))):[];
  if(new Set(prior.map(x=>x.target)).size<R.minimumDistinctOwn)return no('no-own-supported-operation');
  intent={...s,target,cue:o.cue,formedAt:e.at,formedTick:e.t,deadline:e.at+R.maximumAgeSeconds,arrival:e.receipt,observationEnd:o.end,peer:o.subject,ownExamples:structuredClone(prior),interruption:null,paidCare:null};lastTick=e.t;
  return no('retain-chosen-opportunity',{intent:structuredClone(intent)});
 }
 function record(raw){
  if(closed||!intent)return no('no-intention');
  const e=verify('decision',raw);if(!e||!tick(e.t)||e.t<=lastTick||!time(e.at)||e.at<intent.formedAt||typeof e.care!=='boolean'||!str(e.action?.type))return no('unverified-decision');
  lastTick=e.t;if(e.at>intent.deadline)return retire('expired');
  if(e.action.targetId===intent.target)return retire('own-investigation-selected'); // no repeated pressure after any exact attempt
  if(e.care&&!intent.paidCare){intent.interruption={t:e.t,at:e.at,action:e.action.type};return no('suspended-for-care',{intent:structuredClone(intent)});}
  return no(e.care?'care-still-prioritized':'retained');
 }
 function care(raw){
  if(closed||!intent||!intent.interruption||intent.paidCare)return no('no-unconfirmed-care');
  const e=verify('care-completion',raw);
  if(!e||e.decisionTick!==intent.interruption.t||e.action!==intent.interruption.action||!tick(e.t)||e.t<=e.decisionTick||!time(e.startedAt)||e.startedAt!==intent.interruption.at||!time(e.at)||e.at<=e.startedAt||!finite(e.paid)||e.paid<=0||e.paid>e.at-e.startedAt+1e-8||!str(e.receipt)||e.ok!==true)return no('unverified-care-completion');
  if(e.at>intent.deadline)return retire('expired');
  intent.paidCare={t:e.t,at:e.at,receipt:e.receipt,paid:e.paid};return no('care-completed-intention-retained',{intent:structuredClone(intent)});
 }
 function read(q){
  if(closed||!intent)return no('no-intention');
  if(!same(s,q)||!tick(q.t)||q.t<=lastTick||!time(q.at)||q.at<intent.formedAt||!Array.isArray(q.choices)||q.choices.length>R.maxOptions||!Array.isArray(q.view?.objects)||!Array.isArray(q.view?.inventory)||!point(q.view?.position)||!finite(q.reach)||q.reach<=0||q.view.actor!==s.actor||q.view.epoch!==s.epoch||q.view.scene!==s.scene||!Array.isArray(q.earlier))return no('invalid-current-menu');
  if(q.at>intent.deadline)return retire('expired');
  if(q.view.inventory.includes(intent.target))return retire('already-held');
  const x=q.view.objects.filter(o=>o.id===intent.target&&o.scene===s.scene);
  if(x.length!==1)return no('not-positively-visible');
  if(!cue(x[0])||!finite(x[0].count))return no('unknown-current-cue');
  if(cue(x[0])!==intent.cue||x[0].count===0)return retire('positive-cue-contradiction');
  if(!intent.interruption)return no('no-actual-care-interruption');
  if(!intent.paidCare||intent.paidCare.t>=q.t)return no('no-completed-paid-care');
  if(q.bodySafe!==true||q.protectedRank!==false||q.sequence===0||q.freeHand===0)return no('preserve-care-and-rank');
  function visible(id){const xs=q.view.objects.filter(x=>x.id===id&&x.scene===s.scene);return xs.length===1&&!q.view.inventory.includes(id)&&point(xs[0].position)&&xs[0].motion==='still'&&finite(xs[0].count)&&xs[0].count>0&&cue(xs[0])&&dist(xs[0].position,q.view.position)<=q.reach?xs[0]:null;}
  if(!visible(intent.target))return no('not-currently-reachable');
  const b=q.choices[0],base=visible(b?.action?.targetId);if(!base||!str(b.action?.type)||!finite(b.score))return no('no-current-feasible-incumbent');
  if(b.action.targetId===intent.target)return no('native-already-resumes',{intent:structuredClone(intent)});
  const earlier=q.earlier.filter(e=>same(s,e)&&str(e.target)&&str(e.motor)&&str(e.cue)&&time(e.at)&&e.at<q.at&&finite(e.paid)&&e.paid>0&&e.ok===true&&e.delta===1);
  if(earlier.some(e=>e.motor===b.action.type&&e.cue===cue(base)))return no('preserve-known-incumbent');
  const options=[];
  for(let i=1;i<q.choices.length;i++){
   const c=q.choices[i];if(i===q.sequence||i===q.freeHand||c?.action?.targetId!==intent.target||!finite(c.score)||b.score-c.score<0||b.score-c.score>R.maximumScoreGap)continue;
   const support=intent.ownExamples.filter(e=>e.motor===c.action.type&&earlier.some(r=>r.event===e.event&&r.target===e.target&&r.cue===e.cue&&r.motor===e.motor&&r.at===e.at));
   if(new Set(support.map(x=>x.target)).size<R.minimumDistinctOwn)continue;
   options.push({index:i,choice:structuredClone(c),gap:b.score-c.score,support:structuredClone(support)});
  }
  if(!options.length)return no('no-supported-current-alternative');
  options.sort((a,b)=>b.support.length-a.support.length||a.gap-b.gap||a.index-b.index);
  return no('eligible-resumed-own-opportunity',{...options[0],base:structuredClone(b),intent:structuredClone(intent)});
 }
 return Object.freeze({form,record,care,read,inspect:()=>structuredClone(intent),close(){closed=true;intent=null;}});
}
