// Private experiential intention. An ordinary chosen/paid approach can
// preserve a hypothesis about a familiar-looking new identity through care.
// The host attests own physical receipts and prior bodily feedback only;
// this module neither supplies a route nor identifies food.
import {createBodyChainMemory} from './body-chain-memory.mjs';
import {appraiseOpportunityFeasibility} from './opportunity-feasibility-appraisal.mjs';
import {OPPORTUNITY_INTENTION_RULES as R} from './private-opportunity-intention.mjs';
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,time=x=>Number.isFinite(x)&&x>=0,same=(s,x)=>x&&K.every(k=>x[k]===s[k]),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),point=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y),cue=o=>o?.appearance&&['shape','color','texture'].every(k=>str(o.appearance[k]))?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null,detail=o=>o?.appearance?.details??null,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),no=(reason,extra={})=>({reason,authority:false,index:0,...extra});
const good=r=>['sustained','water relief'].includes(r.effect)&&r.pain==='none'&&['hunger','thirst','energy'].some(k=>r[k]==='easing');
const harm=r=>r.pain!=='none'||r.effect==='discomfort';
export function createPrivatePersonalPurpose(scope,attest){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!stamp(scope.epoch)||typeof attest!=='function')throw TypeError('private personal purpose scope/attestation');
 const s=structuredClone(scope);let intent=null,last=-1,closed=false;
 function verify(kind,raw){try{const e=attest(s,kind,raw);return same(s,e)&&e.kind===kind?e:null}catch{return null}}
 function retire(reason){const previous=intent;intent=null;return no(reason,{previous:structuredClone(previous)});}
 function matches(own,target,c,d,at,t){return (Array.isArray(own)?own:[]).filter(x=>same(s,x.record)&&stamp(x.t)&&x.t<t&&x.record.recognizedAt<at&&x.record.sourceTarget!==target&&x.record.sourceCue===c&&x.sourceDetail===d);}
 function form(raw){
  if(closed||intent)return no('occupied');
  const e=verify('arrival',raw);
  if(!e||!stamp(e.t)||e.t<=last||!stamp(e.decisionTick)||e.decisionTick>=e.t||!time(e.startedAt)||!time(e.at)||e.at<=e.startedAt||!Number.isFinite(e.paid)||e.paid<=0||e.paid>e.at-e.startedAt+1e-8||!str(e.target)||e.before?.id!==e.target||e.after?.id!==e.target||e.before.scene!==s.scene||e.after.scene!==s.scene||!cue(e.before)||cue(e.before)!==cue(e.after)||detail(e.before)!==detail(e.after)||e.after.motion!=='still'||!(e.after.count>0)||e.selected!==0||e.need!=='understanding'||e.action?.type!=='move'||!eq(e.action,e.actual)||e.novel!==true||e.reached!==true||!str(e.receipt))return no('invalid-own-arrival');
  const prior=matches(e.own,e.target,cue(e.before),detail(e.before),e.startedAt,e.decisionTick);
  if(prior.some(x=>harm(x.record)))return no('own-adverse-history');
  const relief=prior.filter(x=>good(x.record));if(!relief.length)return no('no-own-bodily-purpose');
  intent={...s,target:e.target,cue:cue(e.before),detail:detail(e.before),formedAt:e.at,formedTick:e.t,deadline:e.at+R.maximumAgeSeconds,arrival:e.receipt,prior:structuredClone(relief),interruption:null,paidCare:null};last=e.t;
  return no('retain-personal-purpose',{intent:structuredClone(intent)});
 }
 function record(raw){
  if(closed||!intent)return no('no-intention');
  const e=verify('decision',raw);if(!e||!stamp(e.t)||e.t<=last||!time(e.at)||e.at<intent.formedAt||typeof e.care!=='boolean'||!str(e.action?.type))return no('unverified-decision');last=e.t;
  if(e.at>intent.deadline)return retire('expired');
  if(e.action.targetId===intent.target)return retire('own-investigation-selected');
  if(e.care&&!intent.paidCare){intent.interruption={t:e.t,at:e.at,action:e.action.type};return no('suspended-for-care',{intent:structuredClone(intent)});}
  return no(e.care?'care-still-prioritized':'retained');
 }
 function care(raw){
  if(closed||!intent||!intent.interruption||intent.paidCare)return no('no-unconfirmed-care');
  const e=verify('care-completion',raw),i=intent.interruption;
  if(!e||e.decisionTick!==i.t||e.action!==i.action||!stamp(e.t)||e.t<=i.t||e.startedAt!==i.at||!time(e.at)||e.at<=i.at||!Number.isFinite(e.paid)||e.paid<=0||e.paid>e.at-i.at+1e-8||e.ok!==true||!str(e.receipt))return no('unverified-care');
  if(e.at>intent.deadline)return retire('expired');
  intent.paidCare={t:e.t,at:e.at,receipt:e.receipt,paid:e.paid};return no('care-completed-intention-retained',{intent:structuredClone(intent)});
 }
 function read(q,readiness){
  if(closed||!intent)return no('no-intention');
  if(!same(s,q)||!stamp(q.t)||q.t<=last||!time(q.at)||q.at<intent.formedAt||!Array.isArray(q.choices)||q.choices.length>R.maxOptions||!Array.isArray(q.view?.objects)||!Array.isArray(q.view?.inventory)||!point(q.view.position)||!Number.isFinite(q.reach)||q.reach<=0||q.view.actor!==s.actor||q.view.epoch!==s.epoch||q.view.scene!==s.scene||!q.body||typeof readiness?.predict!=='function')return no('invalid-current-menu');
  if(q.at>intent.deadline)return retire('expired');
  if(q.view.inventory.includes(intent.target))return retire('already-held');
  const x=q.view.objects.filter(o=>o.id===intent.target&&o.scene===s.scene);
  if(x.length!==1)return no('not-positively-visible');
  if(!cue(x[0])||!Number.isFinite(x[0].count)||(intent.detail!==null&&detail(x[0])===null))return no('unknown-current-cue');
  if(cue(x[0])!==intent.cue||x[0].count===0||(detail(x[0])!==null&&intent.detail!==null&&detail(x[0])!==intent.detail))return retire('positive-cue-contradiction');
  if(detail(x[0])!==intent.detail)return no('new-detail-requires-reappraisal');
  if(!intent.interruption)return no('no-actual-care-interruption');
  if(!intent.paidCare||intent.paidCare.t>=q.t)return no('no-completed-paid-care');
  if(q.bodySafe!==true||q.protectedRank!==false||q.sequence===0||q.freeHand===0)return no('preserve-care-and-rank');
  function visible(id){const xs=q.view.objects.filter(o=>o.id===id&&o.scene===s.scene);return xs.length===1&&!q.view.inventory.includes(id)&&point(xs[0].position)&&xs[0].motion==='still'&&Number.isFinite(xs[0].count)&&xs[0].count>0&&cue(xs[0])&&dist(xs[0].position,q.view.position)<=q.reach?xs[0]:null;}
  if(!visible(intent.target))return no('not-currently-reachable');
  if(!Array.isArray(q.own))return no('invalid-private-history');
  function appraise(o,motor,offered){
   const prior=matches(q.own,o.id,cue(o),detail(o),q.at,q.t);
   const mem=createBodyChainMemory(s.actor,s.session,s.epoch,(_,r)=>r);
   for(const x of prior)mem.receive(x.record);
   const z=appraiseOpportunityFeasibility(s,{...s,t:q.t,at:q.at,target:o.id,cue:cue(o),motor,context:String(q.view.inventory.length),body:q.body,present:true,reachable:true,offered,bodySafe:q.bodySafe,protectedRank:q.protectedRank},readiness,mem);mem.close();return z;
  }
  const b=q.choices[0],base=visible(b?.action?.targetId);if(!base||!str(b.action?.type)||!Number.isFinite(b.score))return no('no-current-feasible-incumbent');
  const incumbent=appraise(base,b.action.type,true);
  if(incumbent.reason==='current-optional-purpose-supported')return no(base.id===intent.target?'native-already-resumes-purpose':'preserve-current-supported-purpose',{incumbent});
  const known=matches(q.own,intent.target,intent.cue,intent.detail,q.at,q.t);
  if(known.some(x=>harm(x.record)))return no('own-adverse-history');
  const motors=[...new Set(known.filter(x=>good(x.record)).map(x=>x.record.firstMotor))],appraisals=motors.map(motor=>{
   const index=q.choices.findIndex(c=>c.action?.targetId===intent.target&&c.action?.type===motor);
   return {motor,index,appraisal:appraise(x[0],motor,index>=0)};
  });
  const options=appraisals.filter(y=>y.index>0&&y.index!==q.sequence&&y.index!==q.freeHand&&y.appraisal.reason==='current-optional-purpose-supported'&&Number.isFinite(q.choices[y.index].score)&&b.score-q.choices[y.index].score>=0&&b.score-q.choices[y.index].score<=R.maximumScoreGap);
  if(!options.length)return no('no-current-supported-purpose',{appraisals,incumbent});
  options.sort((a,b)=>q.choices[b.index].score-q.choices[a.index].score||a.index-b.index);
  const z=options[0];return no('eligible-resumed-personal-purpose',{index:z.index,base:structuredClone(b),choice:structuredClone(q.choices[z.index]),appraisals,incumbent,intent:structuredClone(intent)});
 }
 return Object.freeze({form,record,care,read,inspect:()=>structuredClone(intent),close(){closed=true;intent=null;}});
}
