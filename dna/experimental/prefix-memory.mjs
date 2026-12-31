import {radialVector,radiusAt} from './radial-memory.mjs';
import {calibrateOwnMotion} from './own-motion-calibration.mjs';
const MAX=.20,MARGIN=.05,LIMIT=64,finite=Number.isFinite;
const distance=(a,b)=>Math.sqrt(a.reduce((t,v,i)=>t+(v-b[i])**2,0)/a.length);
export function prefixWindows(frames,channel){
 const out=[],rejected={},add=k=>rejected[k]=(rejected[k]??0)+1;
 const scope=(x,y)=>x&&y&&x.actor===y.actor&&x.epoch===y.epoch&&x.scene===y.scene&&x.awake&&y.awake&&y.t-x.t===15&&(channel==='own'||x.peer?.id&&x.peer.id===y.peer?.id);
 for(let i=0;i<frames.length;){
  const sample=radiusAt(frames[i],channel);
  if(sample?.source!=='local'){i++;continue;}
  const from=i;while(i+1<frames.length&&scope(frames[i],frames[i+1])&&radiusAt(frames[i+1],channel)?.source==='local')i++;
  const to=i++,f=frames[from],l=frames[to],p=frames[from-1],pp=frames[from-2];
  let begin=null,offsets=[];
  if(scope(p,f)&&p[channel+'Motor']?.visibility==='still'&&!radiusAt(p,channel)){begin=p;offsets=[0];}
  else if(scope(pp,p)&&scope(p,f)&&pp[channel+'Motor']?.visibility==='still'&&!radiusAt(pp,channel)&&p[channel+'Motor']?.visibility==='unknown'&&!radiusAt(p,channel)){begin=pp;offsets=[0,1];}
  if(!begin){add('no-observed-still-onset');continue;}
  const samples=frames.slice(from,to+1).map(z=>({t:z.t,...radiusAt(z,channel)}));
  if(samples.length<4){add('short');continue;}
  out.push({observer:f.actor,peer:channel==='own'?f.actor:f.peer.id,epoch:f.epoch,scene:f.scene,begin:begin.t,first:f.t,last:l.t,end:l.t+15,offsets,samples});
 }
 return {windows:out,rejected};
}
function rank(v,prior,begin){
 const nearest=new Map();for(const e of prior){const d=distance(v,e.vector),old=nearest.get(e.label);if(!old||d<old.distance)nearest.set(e.label,{label:e.label,distance:d,event:e.event,end:e.end});}
 const labels=[...nearest.values()].sort((a,b)=>a.distance-b.distance||a.label.localeCompare(b.label));let p;
 if(labels.length<2)p={label:null,reason:'insufficient-own-classes',classes:labels.length};
 else{const [a,b]=labels;p=a.distance>MAX?{label:null,reason:'too-dissimilar',nearest:a.distance,margin:b.distance-a.distance}:b.distance-a.distance<MARGIN?{label:null,reason:'ambiguous',nearest:a.distance,margin:b.distance-a.distance}:{label:a.label,reason:'tentative-own-motion-match',distance:a.distance,margin:b.distance-a.distance,ownEvent:a.event,ownEnd:a.end};}
 return {baseline:p,calibrated:calibrateOwnMotion(p,prior,begin)};
}
export function createPrefixMemory(actor,epoch,scene){
 if(typeof actor!=='string'||!Number.isSafeInteger(epoch)||typeof scene!=='string')throw Error('invalid scope');
 const scope=s=>s?.observer===actor&&s.epoch===epoch&&s.scene===scene;let memory=[],lastEnd=-Infinity,lastEvent=0,closed=false;
 function remember(s,proof){
  if(closed||!scope(s)||s.peer!==actor||proof?.actor!==actor||proof.epoch!==epoch||proof.scene!==scene||proof.end!==s.end||typeof proof.command!=='string'||!proof.command||!Number.isSafeInteger(proof.event)||proof.event<=lastEvent||!Number.isSafeInteger(s.end)||s.begin<lastEnd||!(s.begin<s.end)||!radialVector(s.samples))return false;
  memory.push({label:proof.command,event:proof.event,end:s.end,source:s.source,samples:structuredClone(s.samples)});if(memory.length>LIMIT)memory.shift();lastEnd=s.end;lastEvent=proof.event;return true;
 }
 function recognize(s,{directedOnly=false}={}){
  if(closed||!scope(s)||typeof s.peer!=='string'||s.peer===actor||!Number.isSafeInteger(s.begin)||!Array.isArray(s.offsets)||!([0].toString()===s.offsets.toString()||[0,1].toString()===s.offsets.toString()))return {label:null,reason:'scope-or-onset'};
  const vector=radialVector(s.samples);if(!vector||s.samples[0].t<=s.begin||s.samples.at(-1).t>=s.end)return {label:null,reason:'no-visible-prefix'};
  const variants=s.offsets.map(offset=>{
   const prior=memory.filter(e=>e.end<s.begin&&(!directedOnly||e.source==='directed')&&e.samples.length>=s.samples.length+offset).map(e=>({...e,vector:radialVector(e.samples.slice(offset,offset+s.samples.length))})).filter(e=>e.vector);
   return {offset,...rank(vector,prior,s.begin)};
  });
  const label=variants[0].calibrated.label;
  return label&&variants.every(v=>v.calibrated.label===label)?{label,reason:'tentative-consistent-prefix',variants}:{label:null,reason:'insufficient-or-ambiguous-onset',variants};
 }
 return Object.freeze({remember,recognize,inspect:()=>structuredClone(memory),close(){closed=true;memory=[];}});
}
