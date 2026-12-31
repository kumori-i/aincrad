import {radiusAt} from './radial-memory.mjs';
export function prefixWindowsAny(frames,channel){
 const out=[],rejected={},add=k=>rejected[k]=(rejected[k]??0)+1;
 const scope=(x,y)=>x&&y&&x.actor===y.actor&&x.epoch===y.epoch&&x.scene===y.scene&&x.awake&&y.awake&&y.t-x.t===15&&(channel==='own'||x.peer?.id&&x.peer.id===y.peer?.id);
 for(let i=0;i<frames.length;){
  const sample=radiusAt(frames[i],channel);
  if(!sample){i++;continue;}
  const from=i;while(i+1<frames.length&&scope(frames[i],frames[i+1])&&radiusAt(frames[i+1],channel)?.source===sample.source)i++;
  const to=i++,f=frames[from],l=frames[to],p=frames[from-1],pp=frames[from-2];
  let begin=null,offsets=[];
  if(scope(p,f)&&p[channel+'Motor']?.visibility==='still'&&!radiusAt(p,channel)){begin=p;offsets=[0];}
  else if(scope(pp,p)&&scope(p,f)&&pp[channel+'Motor']?.visibility==='still'&&!radiusAt(pp,channel)&&p[channel+'Motor']?.visibility==='unknown'&&!radiusAt(p,channel)){begin=pp;offsets=[0,1];}
  if(!begin){add('no-observed-still-onset');continue;}
  const samples=frames.slice(from,to+1).map(z=>({t:z.t,...radiusAt(z,channel)}));
  if(samples.length<4){add('short');continue;}
  out.push({observer:f.actor,peer:channel==='own'?f.actor:f.peer.id,epoch:f.epoch,scene:f.scene,begin:begin.t,first:f.t,last:l.t,end:l.t+15,offsets,source:sample.source,samples});
 }
 return {windows:out,rejected};
}
