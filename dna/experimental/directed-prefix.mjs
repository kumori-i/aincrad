// An explicitly visible still onset followed by continuous directed pose.
import {radiusAt} from './radial-memory.mjs';
export const DIRECTED_PREFIX_RULES=Object.freeze({frameStep:15,minSamples:4});
export function directedPrefixWindows(frames,channel='peer'){
 const out=[],scope=(x,y)=>x&&y&&x.actor===y.actor&&x.epoch===y.epoch&&x.scene===y.scene&&x.awake&&y.awake&&y.t-x.t===DIRECTED_PREFIX_RULES.frameStep&&(channel==='own'||x.peer?.id&&x.peer.id===y.peer?.id);
 for(let i=0;i<frames.length;){
  if(radiusAt(frames[i],channel)?.source!=='directed'){i++;continue;}
  const from=i;while(i+1<frames.length&&scope(frames[i],frames[i+1])&&radiusAt(frames[i+1],channel)?.source==='directed')i++;
  const to=i++,f=frames[from],l=frames[to],p=frames[from-1];
  if(!scope(p,f)||p[channel+'Motor']?.visibility!=='still'||radiusAt(p,channel)||to-from+1<DIRECTED_PREFIX_RULES.minSamples)continue;
  const samples=frames.slice(from,to+1).map(z=>({t:z.t,...radiusAt(z,channel)}));
  out.push({observer:f.actor,peer:channel==='own'?f.actor:f.peer.id,epoch:f.epoch,scene:f.scene,begin:p.t,first:f.t,last:l.t,end:l.t+DIRECTED_PREFIX_RULES.frameStep,offsets:[0],samples});
 }
 return out;
}
