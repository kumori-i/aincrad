// Observation-only private body trajectory learner. No supplied meanings or reward.
export const RULES=Object.freeze({cadence:10,horizon:30,limit:256,prior:.10,mass:4,minimum:3,directionThreshold:.35,directionShare:2/3});
const str=x=>typeof x==='string'&&x.length>0&&x.length<128;
const key=x=>JSON.stringify(x),clone=structuredClone;
const dwellBin=n=>n<=2?n:n<=4?3:n<=8?4:5;
export function createBodyHorizon(actor,epoch,dimensions){
 if(!str(actor)||!Number.isSafeInteger(epoch)||epoch<0||!Array.isArray(dimensions)||new Set(dimensions).size!==dimensions.length||!dimensions.length||dimensions.some(d=>!str(d)||d==='activity'))throw Error('invalid scope');
 const R=RULES;let last=null,pending=[],records=[],trajectory={},closed=false;
 function reset(){last=null;pending=[];records=[];trajectory={};}
 function observe(q){
  if(closed||q?.actor!==actor||q.epoch!==epoch||q.lifecycle!=='AWAKE'||!Number.isFinite(q.at)||!q.body||dimensions.some(d=>!str(q.body[d])))return null;
  if(last!==null&&q.at<=last)return null;
  if(last!==null&&Math.abs(q.at-last-R.cadence)>1e-8)reset();
  for(const d of dimensions){
   const from=q.body[d],p=trajectory[d];
   trajectory[d]=!p?{from,tenure:1,previous:null}:p.from===from?{...p,tenure:p.tenure+1}:{from,tenure:1,previous:p.from};
  }
  const estimates={};
  for(const d of dimensions){
   const z=trajectory[d],past=records.filter(r=>r.ended<q.at).map(r=>r.dimensions[d]),state=past.filter(r=>r.from===z.from),dwell=state.filter(r=>dwellBin(r.tenure)===dwellBin(z.tenure)&&(r.previous===null)===(z.previous===null)),history=dwell.filter(r=>r.previous===z.previous);
   const changed=r=>r.from!==r.after;const smooth=(rs,p)=>(rs.filter(changed).length+R.mass*p)/(rs.length+R.mass);
   const general=smooth(past,R.prior),stateP=smooth(state,general),dwellP=smooth(dwell,stateP),historyP=smooth(history,dwellP);
   const transitions=history.filter(changed),counts={};for(const r of transitions)counts[r.after]=(counts[r.after]??0)+1;
   const ranked=Object.entries(counts).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
   const direction=transitions.length>=R.minimum&&historyP>=R.directionThreshold&&ranked[0]?.[1]/transitions.length>=R.directionShare?ranked[0][0]:null;
   estimates[d]={...clone(z),general,state:stateP,dwell:dwellP,history:historyP,direction,historyCount:history.length,changes:transitions.length};
  }
  const due=pending.filter(p=>Math.abs(q.at-p.at-R.horizon)<1e-8);
  if(due.length>1)throw Error('duplicate horizon');
  const resolved=due.map(p=>({at:p.at,ended:q.at,dimensions:Object.fromEntries(dimensions.map(d=>[d,{...p.trajectory[d],after:q.body[d]}])),estimates:p.estimates}));
  for(const r of resolved){records.push(clone(r));if(records.length>R.limit)records.shift();}
  pending=pending.filter(p=>q.at-p.at<R.horizon-1e-8);
  pending.push({at:q.at,trajectory:clone(trajectory),estimates:clone(estimates)});last=q.at;
  return {forecast:{at:q.at,estimates},resolved};
 }
 return Object.freeze({observe,reset,inspect:()=>clone(records),close(){reset();closed=true;}});
}
