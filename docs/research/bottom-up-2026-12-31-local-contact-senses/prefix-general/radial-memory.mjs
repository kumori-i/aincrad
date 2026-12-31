import {calibrateOwnMotion} from './own-motion-calibration.mjs';
const finite=Number.isFinite,point=p=>p&&finite(p.x)&&finite(p.y),N=12,SCALE=24,MAX=.20,MARGIN=.05,LIMIT=64;
export function radiusAt(f,channel){
 const d=f?.[channel+'Motor'],l=f?.[channel+'LocalContact'];
 if(l?.visibility==='radius'&&finite(l.value)&&l.value>=4&&l.value<=SCALE&&d?.visibility==='unknown')return {source:'local',value:l.value};
 if(d?.visibility==='pose'&&l?.visibility!=='radius'&&point(d.geometry?.body)&&d.geometry.hands?.length===2&&d.geometry.hands.every(point)){
  const v=d.geometry.hands.map(h=>Math.hypot(h.x-d.geometry.body.x,h.y-d.geometry.body.y));
  if(v.every(r=>r<=SCALE+1e-8))return {source:'directed',value:(v[0]+v[1])/2};
 }
 return null;
}
export function radialSegments(frames,channel){
 const out=[],rejected={},add=k=>rejected[k]=(rejected[k]??0)+1;
 const scope=(x,y)=>x&&y&&x.actor===y.actor&&x.epoch===y.epoch&&x.scene===y.scene&&x.awake&&y.awake&&y.t-x.t===15&&(channel==='own'||x.peer?.id&&x.peer.id===y.peer?.id);
 for(let i=0;i<frames.length;){
  if(!radiusAt(frames[i],channel)){i++;continue;}
  const from=i;while(i+1<frames.length&&scope(frames[i],frames[i+1])&&radiusAt(frames[i+1],channel))i++;
  const to=i++,f=frames[from],l=frames[to],p=frames[from-1],n=frames[to+1];
  if(!scope(p,f)||!scope(l,n)||p[channel+'Motor']?.visibility!=='still'||n[channel+'Motor']?.visibility!=='still'||radiusAt(p,channel)||radiusAt(n,channel)){add('unseen-boundary');continue;}
  const samples=frames.slice(from,to+1).map(z=>({t:z.t,...radiusAt(z,channel)})),types=new Set(samples.map(x=>x.source));
  if(samples.length<4||types.size!==1){add('short-or-mixed');continue;}
  out.push({observer:f.actor,peer:channel==='own'?f.actor:f.peer.id,epoch:f.epoch,scene:f.scene,begin:p.t,first:f.t,last:l.t,end:n.t,source:samples[0].source,samples});
 }
 return {segments:out,rejected};
}
export function radialVector(samples){
 if(!Array.isArray(samples)||samples.length<4||samples.length>240)return null;
 const v=[];for(let i=0;i<samples.length;i++){const s=samples[i];if(!Number.isSafeInteger(s?.t)||i&&s.t-samples[i-1].t!==15||!finite(s.value)||s.value<0||s.value>SCALE+1e-8)return null;v.push(s.value/SCALE);}
 if(Math.max(...v)-Math.min(...v)<2/SCALE)return null;
 return Array.from({length:N},(_,i)=>{const t=i*(v.length-1)/(N-1),a=Math.floor(t),b=Math.min(a+1,v.length-1),q=t-a;return v[a]+q*(v[b]-v[a]);});
}
const distance=(a,b)=>Math.sqrt(a.reduce((t,v,i)=>t+(v-b[i])**2,0)/a.length);
export function createRadialMemory(actor,epoch,scene){
 if(typeof actor!=='string'||!Number.isSafeInteger(epoch)||typeof scene!=='string')throw Error('invalid scope');
 const scope=s=>s?.observer===actor&&s.epoch===epoch&&s.scene===scene;let memory=[],lastEnd=-Infinity,lastEvent=0,closed=false;
 function remember(s,ownProof){
  if(closed||!scope(s)||s.peer!==actor||ownProof?.actor!==actor||ownProof.epoch!==epoch||ownProof.scene!==scene||ownProof.end!==s.end||typeof ownProof.command!=='string'||!ownProof.command||!Number.isSafeInteger(ownProof.event)||ownProof.event<=lastEvent||!Number.isSafeInteger(s.end)||s.begin<lastEnd||!(s.begin<s.end))return {ok:false,reason:'not-new-own-command'};
  const vector=radialVector(s.samples);if(!vector)return {ok:false,reason:'no-complete-own-radius'};
  memory.push({label:ownProof.command,event:ownProof.event,end:s.end,vector,source:s.source});if(memory.length>LIMIT)memory.shift();lastEnd=s.end;lastEvent=ownProof.event;return {ok:true};
 }
 function recognize(s,{directedOnly=false}={}){
  if(closed||!scope(s)||typeof s.peer!=='string'||s.peer===actor||!Number.isSafeInteger(s.begin)||!(s.end>s.begin))return {baseline:{label:null,reason:'wrong-scope'},calibrated:{label:null,reason:'wrong-scope'}};
  const v=radialVector(s.samples);if(!v)return {baseline:{label:null,reason:'no-visible-motion'},calibrated:{label:null,reason:'no-visible-motion'}};
  const available=memory.filter(e=>e.end<s.begin&&(!directedOnly||e.source==='directed')),nearest=new Map();
  for(const e of available){const d=distance(v,e.vector),old=nearest.get(e.label);if(!old||d<old.distance)nearest.set(e.label,{label:e.label,distance:d,event:e.event,end:e.end});}
  const labels=[...nearest.values()].sort((a,b)=>a.distance-b.distance||a.label.localeCompare(b.label));let result;
  if(labels.length<2)result={label:null,reason:'insufficient-own-classes',classes:labels.length};
  else {const [a,b]=labels;result=a.distance>MAX?{label:null,reason:'too-dissimilar',nearest:a.distance,margin:b.distance-a.distance}:b.distance-a.distance<MARGIN?{label:null,reason:'ambiguous',nearest:a.distance,margin:b.distance-a.distance}:{label:a.label,reason:'tentative-own-motion-match',distance:a.distance,margin:b.distance-a.distance,ownEvent:a.event,ownEnd:a.end};}
  return {baseline:result,calibrated:calibrateOwnMotion(result,available,s.begin)};
 }
 return Object.freeze({remember,recognize,inspect:()=>structuredClone(memory),close(){closed=true;memory=[];}});
}
