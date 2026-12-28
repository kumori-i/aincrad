const finite=Number.isFinite,point=p=>p&&finite(p.x)&&finite(p.y),N=12,SCALE=24,MAX=.20,MARGIN=.05,LIMIT=64;
const command=x=>typeof x==='string'&&x.length>0&&x.length<=80;
const scope=(s,a,e,c)=>s?.observer===a&&s.epoch===e&&s.scene===c;
export function readGeometry(samples){
 if(!Array.isArray(samples)||samples.length<4||samples.length>240)return null;
 const vs=[];
 for(let i=0;i<samples.length;i++){
  const s=samples[i],g=s?.geometry;
  if(!Number.isSafeInteger(s?.t)||i&&s.t-samples[i-1].t!==15||!point(g?.body)||g.hands?.length!==2||!g.hands.every(point))return null;
  const {body,hands}=g,v={x:(hands[0].x+hands[1].x)/2-body.x,y:(hands[0].y+hands[1].y)/2-body.y};
  if(Math.hypot(v.x,v.y)>SCALE+1e-8)return null;vs.push(v);
 }
 let direction=vs[0];for(const v of vs)if(Math.hypot(v.x,v.y)>Math.hypot(direction.x,direction.y))direction=v;
 const d=Math.hypot(direction.x,direction.y);if(d<2)return null;
 const x=direction.x/d,y=direction.y/d,fv=vs.map(v=>[(v.x*x+v.y*y)/SCALE,(-v.x*y+v.y*x)/SCALE]);const r=[];
 for(let i=0;i<N;i++){const u=i*(fv.length-1)/(N-1),j=Math.floor(u),k=Math.min(j+1,fv.length-1),q=u-j;r.push(fv[j][0]+q*(fv[k][0]-fv[j][0]),fv[j][1]+q*(fv[k][1]-fv[j][1]));}
 return r;
}
export const distance=(a,b)=>Math.sqrt(a.reduce((t,v,i)=>t+(v-b[i])**2,0)/a.length);
export function createMotionMemory(actor,epoch,scene){
 if(typeof actor!=='string'||!Number.isSafeInteger(epoch)||typeof scene!=='string')throw Error('invalid scope');
 let memory=[],lastEnd=-Infinity,lastEvent=0,closed=false;
 function remember(s,ownProof){
  if(closed||!scope(s,actor,epoch,scene)||s.peer!==actor||ownProof?.actor!==actor||ownProof.epoch!==epoch||ownProof.scene!==scene||ownProof.end!==s.end||!command(ownProof.command)||!Number.isSafeInteger(ownProof.event)||ownProof.event<=lastEvent||!Number.isSafeInteger(s.end)||s.begin<lastEnd||!(s.begin<s.end))return {ok:false,reason:'not-new-own-command'};
  const vector=readGeometry(s.samples);if(!vector)return {ok:false,reason:'no-complete-own-geometry'};
  memory.push({label:ownProof.command,event:ownProof.event,end:s.end,vector});if(memory.length>LIMIT)memory.shift();lastEnd=s.end;lastEvent=ownProof.event;return {ok:true};
 }
 function recognize(s){
  if(closed||!scope(s,actor,epoch,scene)||typeof s.peer!=='string'||s.peer===actor||!Number.isSafeInteger(s.begin)||!(s.end>s.begin))return {label:null,reason:'wrong-scope'};
  const v=readGeometry(s.samples);if(!v)return {label:null,reason:'no-visible-motion'};
  const available=memory.filter(e=>e.end<s.begin),nearest=new Map();
  for(const e of available){const d=distance(v,e.vector),old=nearest.get(e.label);if(!old||d<old.distance)nearest.set(e.label,{label:e.label,distance:d,event:e.event,end:e.end});}
  const labels=[...nearest.values()].sort((a,b)=>a.distance-b.distance||a.label.localeCompare(b.label));
  if(labels.length<2)return {label:null,reason:'insufficient-own-classes',classes:labels.length};
  const [a,b]=labels;
  if(a.distance>MAX)return {label:null,reason:'too-dissimilar',nearest:a.distance,margin:b.distance-a.distance};
  if(b.distance-a.distance<MARGIN)return {label:null,reason:'ambiguous',nearest:a.distance,margin:b.distance-a.distance};
  return {label:a.label,reason:'tentative-own-motion-match',distance:a.distance,margin:b.distance-a.distance,ownEvent:a.event,ownEnd:a.end};
 }
 return Object.freeze({remember,recognize,inspect:()=>structuredClone(memory),close(){closed=true;memory=[]}});
}
