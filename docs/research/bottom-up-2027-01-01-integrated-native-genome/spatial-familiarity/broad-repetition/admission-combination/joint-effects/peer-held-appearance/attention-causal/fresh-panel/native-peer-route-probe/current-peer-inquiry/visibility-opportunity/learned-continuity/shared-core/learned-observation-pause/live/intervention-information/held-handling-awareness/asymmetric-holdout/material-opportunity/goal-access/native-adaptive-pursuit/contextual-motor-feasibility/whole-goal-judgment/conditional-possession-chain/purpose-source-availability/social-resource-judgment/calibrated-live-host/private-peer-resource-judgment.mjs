// Read-only, individual evidence of whether material may be exhausted.
// Own physically attested examples, shared numeric sensory representation.
// No peer terminal labels, recipe, object category, hidden inventory or reward.
export const PEER_RESOURCE_JUDGMENT_RULES=Object.freeze({ownLimit:128,beliefLimit:64,minimumFrames:4,maxFrames:240,frameTicks:15,resampledPoints:8,maxPoseDistance:2.5,maxDurationRatio:2,minimumDistinct:3,priorMass:2,highProbability:.8});
const R=PEER_RESOURCE_JUDGMENT_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,int=x=>Number.isSafeInteger(x)&&x>=0,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),same=(s,x)=>x&&K.every(k=>s[k]===x[k]),valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&int(s.epoch);
const no=(reason,more={})=>({reason,authority:false,uncertain:true,...more});
const appearance=o=>o?.appearance&&['shape','color','texture'].every(k=>str(o.appearance[k]))?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
function vector(frames,target,scope,subject){
 if(!str(target)||!Array.isArray(frames)||frames.length<R.minimumFrames||frames.length>R.maxFrames)return null;
 const x=[],cue=appearance(frames[0]?.item);if(!cue)return null;
 for(const [i,f] of frames.entries()){
  if(f?.actor!==scope.actor||f?.scene!==scope.scene||f?.epoch!==scope.epoch||f?.subject!==subject||!int(f?.t)||i&&f.t-frames[i-1].t!==R.frameTicks||f.visibility!=='handling'||f.item?.id!==target||appearance(f.item)!==cue||!point(f.item.position)||!point(f.geometry?.body))return null;
  const v=[f.item.position.x-f.geometry.body.x,f.item.position.y-f.geometry.body.y];if(Math.hypot(...v)>24+1e-8)return null;x.push(v);
 }
 const v=Array.from({length:R.resampledPoints},(_,i)=>{const u=i*(x.length-1)/(R.resampledPoints-1),j=Math.floor(u),k=Math.min(x.length-1,j+1),t=u-j;return x[j].map((y,l)=>y*(1-t)+x[k][l]*t);}).flat();
 const radius=frames[0].item.outlineRadius,outline=Number.isInteger(radius)&&radius>=1&&radius<=12&&frames.every(f=>f.item.outlineRadius===radius)?radius:null;
 return {cue,v,outline,frames:x.length,start:frames[0].t,end:frames.at(-1).t};
}
const distance=(a,b)=>Math.sqrt(a.reduce((s,x,i)=>s+(x-b[i])**2,0)/a.length);
const historyBand=n=>Math.min(n,3);
// Average rate per distinct own target, not each repeated encounter. Every
// local expert must be supported by at least 3 distinct physically experienced
// targets; a single repeatedly consumed object cannot dominate.
function rate(rows){
 const ids=new Map();for(const r of rows){const x=ids.get(r.target)??{n:0,y:0,events:[]};x.n++;x.y+=Number(r.depleted);x.events.push(r.event);ids.set(r.target,x);}
 const n=ids.size,y=[...ids.values()].reduce((s,x)=>s+x.y/x.n,0),probability=(y+R.priorMass/2)/(n+R.priorMass);
 return {probability,distinct:n,examples:rows.length,events:[...ids.values()].flatMap(x=>x.events),supported:n>=R.minimumDistinct};
}
function forecast(earlier,z,history,exclude=null){
 const a=earlier.filter(x=>x.target!==exclude),pose=a.filter(x=>distance(x.v,z.v)<=R.maxPoseDistance&&Math.max(x.frames,z.frames)/Math.min(x.frames,z.frames)<=R.maxDurationRatio),look=pose.filter(x=>x.cue===z.cue),hist=look.filter(x=>historyBand(x.history)===historyBand(history));
 const all=rate(a),p=rate(pose),l=rate(look),h=rate(hist),size=rate(z.outline===null?[]:pose.filter(x=>x.outline===z.outline));
 const neutral={probability:.5,distinct:0,examples:0,events:[],supported:true};
 const marginal=all.supported?all:neutral;
 const local=p.supported?p:marginal,lookLocal=l.supported?l:local,historyLocal=h.supported?h:lookLocal;
 return {neutral,marginal,pose:local,appearance:lookLocal,history:historyLocal,extent:size.supported?size:local,localSupport:{marginal:all,pose:p,appearance:l,history:h,extent:size}};
}
export function createPrivatePeerResourceJudgment(scope,{attestOwn,attestSight}={}){
 if(!valid(scope)||typeof attestOwn!=='function'||typeof attestSight!=='function')throw TypeError('invalid private scope or own ports');
 const s=structuredClone(scope),records=[],beliefs=new Map();let lastEnd=-1,lastEvent=0,lastObserved=-1,closed=false;
 function remember(o,receipt){
  if(closed)return no('closed');
  let q;try{q=attestOwn(s,receipt)}catch{return no('unattested-own-result');}
  if(!same(s,q)||q.kind!=='own-paid-held-effect'||!str(q.target)||!int(q.start)||!int(q.end)||q.start>=q.end||q.start<lastEnd||!int(q.event)||q.event<=lastEvent||!Number.isFinite(q.paid)||q.paid<=0||typeof q.depleted!=='boolean'||q.heldBefore!==true||!int(o?.history)||o.history>R.ownLimit)return no('unattested-or-stale-own-result');
  const z=vector(o.frames,q.target,s,s.actor);
  if(!z||z.start<=q.start||z.end>=q.end||z.start-q.start>R.frameTicks||q.end-z.end>R.frameTicks)return no('incomplete-own-gesture');
  const r={...s,target:q.target,event:q.event,start:q.start,end:q.end,paid:q.paid,depleted:q.depleted,history:o.history,cue:z.cue,v:z.v,outline:z.outline,frames:z.frames};
  records.push(r);if(records.length>R.ownLimit)records.shift();lastEnd=q.end;lastEvent=q.event;
  return no('retained-own-paid-effect',{record:structuredClone(r)});
 }
 function observe(o){
  if(closed||!same(s,o)||!str(o.peer)||o.peer===s.actor||!str(o.target)||!int(o.history)||o.history>R.ownLimit)return no('invalid-observer-query');
  const z=vector(o.frames,o.target,s,o.peer);
  if(!z||z.start<=lastObserved||!o.before||o.before.t!==z.start-R.frameTicks||o.before.peer!==o.peer||o.before.actor!==s.actor||o.before.epoch!==s.epoch||o.before.scene!==s.scene||o.before.visibility!=='still'||!Array.isArray(o.after)||o.after.length!==2||o.after.some((f,i)=>f.peer!==o.peer||f.actor!==s.actor||f.epoch!==s.epoch||f.scene!==s.scene||f.t!==z.end+(i+1)*R.frameTicks||f.visibility!=='still'||f.itemVisible!==false||f.unknownSlot!==false))return no('unknown-visual-continuity');
  // The learner never trusts a peer result. Direct later sight can rebut, not
  // certify a disappearance. Restrict prior knowledge to before the first frame.
  lastObserved=z.start;const e=forecast(records.filter(x=>x.end<z.start),z,o.history,o.target);
  const p=e.pose.probability,r={peer:o.peer,target:o.target,start:z.start,end:o.after[1].t,prediction:e,earlier:records.filter(x=>x.end<z.start&&x.target!==o.target).length,reopenedAt:null,belief:p>=R.highProbability&&e.localSupport.pose.supported?'possible-depletion':p<=1-R.highProbability&&e.localSupport.pose.supported?'possible-retained-material':'unresolved'};
  beliefs.delete(o.target);beliefs.set(o.target,r);if(beliefs.size>R.beliefLimit)beliefs.delete(beliefs.keys().next().value);
  return no('tentative-observer-expectation',{record:structuredClone(r)});
 }
 function sight(receipt){
  if(closed)return no('closed');let q;try{q=attestSight(s,receipt)}catch{return no('unattested-sight');}
  const r=q&&beliefs.get(q.target);
  if(!same(s,q)||q.kind!=='own-positive-identity-sight'||!r||!int(q.t)||q.t<=r.end||r.reopenedAt!==null&&q.t<=r.reopenedAt)return no('no-newer-positive-sight');
  r.reopenedAt=q.t;return no('reopened-by-positive-sight',{target:q.target,t:q.t});
 }
 function read(target,t){const r=beliefs.get(target);return !closed&&r&&int(t)&&t>r.end?no(r.reopenedAt!==null&&r.reopenedAt<=t?'newer-positive-sight':'tentative-only',{record:structuredClone(r)}):no('no-earlier-observation');}
 return Object.freeze({remember,observe,sight,read,inspect:()=>({records:structuredClone(records),beliefs:structuredClone([...beliefs.values()])}),close(){closed=true;records.length=0;beliefs.clear();}});
}

// Calibration helper: a numerical private held-effect example may act as
// a query BEFORE its actual terminal label is scored. Use only the earlier
// attested same-scope records; the current example's depleted field is never
// read. Same scoring kernel as observer prediction, not another classifier.
export function forecastOwnResourceFromPrivatePrefix(scope,records,current){
 if(!valid(scope)||!same(scope,current)||!str(current.target)||!int(current.start)||!int(current.history)||current.history>R.ownLimit||!str(current.cue)||!Array.isArray(current.v)||current.v.length!==2*R.resampledPoints||!current.v.every(Number.isFinite)||!int(current.frames)||current.frames<R.minimumFrames||current.frames>R.maxFrames||!(current.outline===null||Number.isInteger(current.outline)&&current.outline>=1&&current.outline<=12)||!Array.isArray(records))return no('invalid-own-prefix-query');
 const earlier=records.filter(r=>same(scope,r)&&str(r.target)&&int(r.end)&&r.end<current.start&&str(r.cue)&&Array.isArray(r.v)&&r.v.length===2*R.resampledPoints&&r.v.every(Number.isFinite)&&int(r.frames)&&r.frames>=R.minimumFrames&&r.frames<=R.maxFrames&&int(r.history)&&typeof r.depleted==='boolean').slice(-R.ownLimit);
 return no('own-prefix-forecast',{prediction:forecast(earlier,current,current.history,current.target),earlier:earlier.filter(r=>r.target!==current.target).map(r=>r.event)});
}
