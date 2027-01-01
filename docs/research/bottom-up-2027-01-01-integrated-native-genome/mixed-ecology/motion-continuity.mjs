// Diagnostic prediction from only the individual's consecutive local
// observations. No environment velocity or entity type is exposed.
const R=Object.freeze({trackLimit:64,gap:10,history:16});
const finite=Number.isFinite,str=x=>typeof x==='string'&&x.length>0,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>a.actor===b.actor&&a.epoch===b.epoch&&a.scene===b.scene;
export function createMotionContinuity(scope){
 let lastAt=-Infinity,tracks=new Map(),reliability=new Map(),closed=false;
 const average=xs=>xs.length?xs.reduce((s,x)=>s+x,0)/xs.length:null;
 function frame(f){
  if(closed||!f||!same(scope,f)||!finite(f.at)||f.at<=lastAt||!Array.isArray(f.objects)||new Set(f.objects.map(o=>o.id)).size!==f.objects.length)return null;
  const next=new Map(),forecasts=[];
  for(const o of f.objects){
   if(!str(o.id)||!str(o.cue)||!str(o.motion)||!finite(o.position?.x)||!finite(o.position?.y)||o.held===true||next.size>=R.trackLimit)continue;
   const current={at:f.at,cue:o.cue,motion:o.motion,position:{...o.position}},prev=tracks.get(o.id);
   if(!prev||prev.at>=f.at||f.at-prev.at>R.gap||prev.cue!==o.cue){next.set(o.id,current);continue;}
   if(prev.previous&&prev.at-prev.previous.at>0&&prev.at-prev.previous.at<=R.gap){
    const d=f.at-prev.at,dt=prev.at-prev.previous.at,still={...prev.position},velocity={x:still.x+(prev.position.x-prev.previous.position.x)*d/dt,y:still.y+(prev.position.y-prev.previous.position.y)*d/dt};
    const k=JSON.stringify([prev.cue,prev.motion]),rs=reliability.get(k)??[],s=average(rs.map(x=>x.still)),v=average(rs.map(x=>x.velocity));
    // Conservative equal prior until evidence; zero errors tie at 0.5.
    const weight=s===null||s+v===0?.5:s/(s+v),mix={x:still.x*(1-weight)+velocity.x*weight,y:still.y*(1-weight)+velocity.y*weight};
    const errors={still:dist(still,current.position)**2,velocity:dist(velocity,current.position)**2,mix:dist(mix,current.position)**2};
    forecasts.push({id:o.id,at:f.at,cue:o.cue,priorMotion:prev.motion,motion:o.motion,history:rs.length,weight,prior:[prev.previous,prev].map(x=>({at:x.at,position:x.position})),actual:current.position,errors});
    next.set(o.id,{...current,previous:{at:prev.at,position:prev.position}});
   }else next.set(o.id,{...current,previous:{at:prev.at,position:prev.position}});
  }
  // All simultaneous queries see only the previous frame's reliability.
  for(const f of forecasts){const k=JSON.stringify([f.cue,f.priorMotion]),rs=reliability.get(k)??[];rs.push({still:f.errors.still,velocity:f.errors.velocity});if(rs.length>R.history)rs.shift();reliability.delete(k);reliability.set(k,rs);if(reliability.size>R.trackLimit)reliability.delete(reliability.keys().next().value);}
  lastAt=f.at;tracks=next;return structuredClone(forecasts);
 }
 return Object.freeze({frame,stats:()=>({tracks:tracks.size,contexts:reliability.size}),close(){closed=true;tracks.clear();reliability.clear();}});
}
