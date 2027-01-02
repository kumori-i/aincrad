// A private episode assesses access to a purpose, not the value of that
// purpose. Host-attested own paid attempts and current observed alternatives
// are required. No global coordinates, semantic duties or task rewards.
export const PURPOSE_ACCESS_RULES=Object.freeze({records:128,windowSeconds:90,minimumFailures:3,minimumBaseFailures:2,originRadius:40,maxRelativeCost:1.5,maxOptions:64});
const R=PURPOSE_ACCESS_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,pt=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),finite=Number.isFinite,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),within=(s,x)=>x&&K.every(k=>s[k]===x[k]),validScope=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0;
const no=(reason,extra={})=>({reason,authority:false,...extra});
const anchor=a=>a&&str(a.source)&&pt(a.position)&&finite(a.seenAt);
const action=x=>x&&str(x.type)&&pt(x.target);
const validOption=o=>o&&action(o.action)&&anchor(o.anchor)&&finite(o.cost)&&o.cost>0&&Array.isArray(o.prefix)&&o.prefix.length>0&&o.prefix.length<=2&&o.prefix.every(pt)&&['known-purpose','purpose-survey'].includes(o.kind);
const sameAnchor=(a,b)=>a.source===b.source&&same(a.position,b.position);
export function createOwnPurposeAccessJudgment(scope,attest){
 if(!validScope(scope)||typeof attest!=='function')throw TypeError('purpose-access scope/attestation');
 const s=structuredClone(scope),history=[];let lastEvent=0,lastEnd=-Infinity,closed=false;
 function receive(e){
  if(closed)return no('closed');let r;try{r=attest(s,e);}catch{return no('unverified')};
  if(!within(s,r)||!str(r.goal)||!validOption(r.option)||!pt(r.start)||!pt(r.end)||!finite(r.startAt)||!finite(r.endAt)||r.startAt>=r.endAt||r.option.anchor.seenAt>r.startAt||r.startAt<lastEnd-1e-8||!finite(r.paid)||r.paid<=0||r.paid>r.endAt-r.startAt+1e-7||!Number.isSafeInteger(r.event)||r.event<=lastEvent||typeof r.ok!=='boolean'||!str(r.receipt)||history.some(x=>x.receipt===r.receipt))return no('unverified-or-stale');
  history.push(structuredClone(r));if(history.length>R.records)history.shift();lastEvent=r.event;lastEnd=r.endAt;return no('retained');
 }
 function read(q){
  if(closed||!within(s,q)||!str(q.goal)||!pt(q.position)||!finite(q.at)||q.at<lastEnd||typeof q.protected!=='boolean'||typeof q.surveyAllowed!=='boolean'||!Array.isArray(q.options)||q.options.length<1||q.options.length>R.maxOptions||q.options.some(o=>!validOption(o)||o.anchor.seenAt>q.at)||new Set(q.options.map(o=>JSON.stringify(o.action))).size!==q.options.length)return no('invalid-query');
  if(q.protected)return no('protected');
  const base=q.options[0];
  if(base.kind!=='known-purpose')return no('unknown-base-purpose');
  const eligible=history.filter(r=>r.endAt<q.at&&q.at-r.endAt<=R.windowSeconds&&r.goal===q.goal);
  // A successful arrival reopens assessment. Recent effort in a different
  // scene, at a different location, or making real goal progress is not a
  // reason to suppress an approach.
  const recent=[];for(let i=eligible.length-1;i>=0;i--){const r=eligible[i];if(r.ok||d(r.start,q.position)>R.originRadius||r.option.kind!=='known-purpose'||!sameAnchor(r.option.anchor,base.anchor)||d(r.start,base.anchor.position)-d(r.end,base.anchor.position)>2)break;recent.unshift(r);}
  const repeated=recent.filter(r=>same(r.option.action,base.action)||same(r.option.prefix[0],base.prefix[0]));
  const signal={events:recent.map(r=>r.event),baseEvents:repeated.map(r=>r.event),priorPaid:recent.reduce((sum,r)=>sum+r.paid,0)};
  if(recent.length<R.minimumFailures||repeated.length<R.minimumBaseFailures)return no('insufficient-local-failure',{signal});
  const candidates=[];
  for(let i=1;i<q.options.length;i++){
   const o=q.options[i];
   if(o.kind==='purpose-survey'&&!q.surveyAllowed)continue;
   if(o.cost>base.cost*R.maxRelativeCost||same(o.prefix[0],base.prefix[0]))continue;
   const prior=eligible.filter(r=>d(r.start,q.position)<=R.originRadius&&(same(r.option.action,o.action)||same(r.option.prefix[0],o.prefix[0])));
   if(prior.some(r=>!r.ok))continue;
   if(o.kind==='known-purpose'&&d(o.action.target,o.anchor.position)>=d(q.position,o.anchor.position)-2)continue;
   candidates.push({i,kind:o.kind,priorSuccess:prior.some(r=>r.ok),cost:o.cost,advance:d(q.position,o.anchor.position)-d(o.action.target,o.anchor.position)});
  }
  candidates.sort((a,b)=>Number(b.kind==='known-purpose')-Number(a.kind==='known-purpose')||Number(b.priorSuccess)-Number(a.priorSuccess)||a.cost-b.cost||b.advance-a.advance||a.i-b.i);
  return candidates.length?no('eligible-purpose-reassessment',{signal,candidates,index:candidates[0].i}):no('no-distinct-viable-observed-alternative',{signal});
 }
 return Object.freeze({receive,read,inspect:()=>structuredClone(history),close(){closed=true;history.length=0;}});
}
