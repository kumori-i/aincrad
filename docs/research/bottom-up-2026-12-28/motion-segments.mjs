const valid=g=>g&&[g.body,...(g.hands??[])].every(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y))&&g.hands?.length===2;
const near=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y)<=20;
export function extractSegments(frames,channel){
 const out=[],rejected={};
 const add=k=>rejected[k]=(rejected[k]??0)+1;
 const scope=(x,y)=>x&&y&&x.actor===y.actor&&x.epoch===y.epoch&&x.scene===y.scene&&y.t-x.t===15&&(channel==='ownMotor'||x.peer?.id&&x.peer.id===y.peer?.id);
 for(let i=0;i<frames.length;){
  if(frames[i][channel]?.visibility!=='pose'){i++;continue;}
  const from=i;while(i+1<frames.length&&scope(frames[i],frames[i+1])&&frames[i+1][channel]?.visibility==='pose')i++;
  const to=i++,f=frames[from],l=frames[to],p=frames[from-1],n=frames[to+1];
  if(!scope(p,f)||!scope(l,n)||p[channel]?.visibility!=='still'||n[channel]?.visibility!=='still'){add('unseen-boundary');continue;}
  const samples=frames.slice(from,to+1).map(z=>({t:z.t,geometry:z[channel].geometry}));
  if(samples.length<4||samples.some((x,k)=>!valid(x.geometry)||k&&!near(samples[k-1].geometry.body,x.geometry.body))){add('short-or-discontinuous');continue;}
  out.push({observer:f.actor,peer:channel==='ownMotor'?f.actor:f.peer.id,epoch:f.epoch,scene:f.scene,begin:p.t,first:f.t,last:l.t,end:n.t,samples});
 }
 return {segments:out,rejected};
}
