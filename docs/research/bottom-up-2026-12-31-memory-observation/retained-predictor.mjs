// Same private actor-owned outcome posterior; only record allocation varies.
export const RETENTION_RULES=Object.freeze({recentBudget:32,anchorBudget:32,anchorPerGroup:2,totalBudget:64});
const finite=Number.isFinite,nonempty=x=>typeof x==='string'&&x.length>0;
const sameTarget=(a,b)=>a.scene===b.scene&&a.motor===b.motor&&a.target===b.target;
const group=r=>JSON.stringify([r.scene,r.cue,r.motor,r.effect]);
const distinct=rs=>[...new Map(rs.map(r=>[r.target,r])).values()];
export function createRetainedPredictor(actor,session,epoch,categories,attest,policy='recent64'){
 if(!nonempty(actor)||!nonempty(session)||!Number.isSafeInteger(epoch)||!Array.isArray(categories)||categories.length<2||!categories.every(nonempty)||new Set(categories).size!==categories.length||typeof attest!=='function'||!['recent64','consolidated64','recent256'].includes(policy))throw new TypeError('invalid retention config');
 const labels=[...categories];let recent=[],anchors=[],serial=0,event=0,last=-Infinity,closed=false,peak=0;
 const cap=policy==='recent256'?256:64,scope=q=>q?.actor===actor&&q.session===session&&q.epoch===epoch;
 const query=q=>scope(q)&&nonempty(q.scene)&&nonempty(q.target)&&nonempty(q.cue)&&nonempty(q.motor)&&finite(q.at)&&Number.isSafeInteger(q.sequence)&&q.sequence>0;
 const records=()=>[...recent,...anchors].sort((a,b)=>a.sequence-b.sequence);
 function anchor(r){
  // A more recent observation of the same target/motor is authoritative.
  if(recent.some(x=>sameTarget(x,r))||anchors.some(x=>sameTarget(x,r)&&x.sequence>r.sequence))return;
  anchors=anchors.filter(x=>!sameTarget(x,r));anchors.push(r);
  let peers=anchors.filter(x=>group(x)===group(r)).sort((a,b)=>a.sequence-b.sequence);
  if(peers.length>RETENTION_RULES.anchorPerGroup){const drop=peers[0];anchors=anchors.filter(x=>x!==drop);}
  if(anchors.length>RETENTION_RULES.anchorBudget){
   const counts=new Map();for(const x of anchors)counts.set(group(x),(counts.get(group(x))??0)+1);
   const evict=[...anchors].sort((a,b)=>counts.get(group(b))-counts.get(group(a))||a.sequence-b.sequence)[0];
   anchors=anchors.filter(x=>x!==evict);
  }
 }
 function receive(raw){
  const token=raw?.completion?.token,id=raw?.completion?.eventId;
  if(closed||!scope(token)||!Number.isSafeInteger(token.sequence)||token.sequence<=serial||!Number.isSafeInteger(id)||id<=event)return null;
  const r=attest(actor,raw);
  if(!r||!query(r)||r.sequence!==token.sequence||r.event!==id||r.target!==raw.request?.targetId||r.motor!==raw.request?.type||!finite(r.startedAt)||r.startedAt<last||r.at<=r.startedAt||!finite(r.paid)||r.paid<=0||!labels.includes(r.effect))return null;
  serial=r.sequence;event=r.event;last=r.at;
  if(policy==='consolidated64'){
   anchors=anchors.filter(x=>!sameTarget(x,r));recent.push(structuredClone(r));
   if(recent.length>RETENTION_RULES.recentBudget)anchor(recent.shift());
  }else{recent.push(structuredClone(r));if(recent.length>cap)recent.shift();}
  peak=Math.max(peak,recent.length+anchors.length);return structuredClone(r);
 }
 function predict(q){
  if(closed||!query(q))return null;
  const earlier=records().filter(r=>r.scene===q.scene&&r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence),base={};
  for(const mode of ['cueMotor','motor','cue','uniform']){
   const matching=earlier.filter(r=>mode!=='uniform'&&(mode==='motor'||mode==='cueMotor'?r.motor===q.motor:true)&&(mode==='cue'||mode==='cueMotor'?r.cue===q.cue:true));
   const unique=distinct(matching),counts=labels.map(k=>unique.filter(r=>r.effect===k).length),total=unique.length+labels.length;
   base[mode]={probabilities:counts.map(n=>(n+1)/total),count:unique.length,events:unique.map(r=>r.event)};
  }
  const specific=base.cueMotor,fallback=specific.count?specific:base.motor;
  if(!specific.count)return {...base,fallback:structuredClone(fallback),hierarchical:{...structuredClone(base.motor),specificCount:0,otherCount:base.motor.count,specificEvents:[],otherEvents:[...base.motor.events]}};
  const motor=earlier.filter(r=>r.motor===q.motor),context=distinct(motor.filter(r=>r.cue===q.cue)),other=distinct(motor.filter(r=>r.cue!==q.cue&&!context.some(c=>c.target===r.target)));
  const prior=labels.map(l=>(1+other.filter(r=>r.effect===l).length)/(labels.length+other.length)),mass=3;
  const probabilities=labels.map((l,i)=>(context.filter(r=>r.effect===l).length+mass*prior[i])/(context.length+mass));
  return {...base,fallback:structuredClone(fallback),hierarchical:{probabilities,count:context.length+other.length,specificCount:context.length,otherCount:other.length,specificEvents:context.map(r=>r.event),otherEvents:other.map(r=>r.event)}};
 }
 return Object.freeze({receive,predict,inspect:()=>structuredClone(records()),stats:()=>({policy,recent:recent.length,anchors:anchors.length,peak,cap}),close(){closed=true;recent=[];anchors=[];}});
}
