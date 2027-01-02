// Physical body-facing projection: orientation derived from last actual
// displacement, not the agent's goal, command, intended path or peer
// state. This is still an authored 2D host sensory representation.
const pt=x=>x&&Number.isFinite(x.x)&&Number.isFinite(x.y),key=x=>JSON.stringify([x.id,x.epoch,x.scene]);
export function createObservedHeading(){
 const byActor=new Map();return Object.freeze({update(actors){
  for(const a of actors){if(!pt(a.position))continue;const k=key(a),old=byActor.get(a.id);let angle=old?.key===k?old.angle:0;
   if(old?.key===k){const dx=a.position.x-old.position.x,dy=a.position.y-old.position.y;if(Math.hypot(dx,dy)>1e-6)angle=Math.atan2(dy,dx);}
   byActor.set(a.id,{key:k,angle,position:{...a.position}});
  }
 },angle(a){const x=byActor.get(a.id);return x?.key===key(a)?x.angle:0;}});
}
export function rotateHeldPose(pose,phi){
 if(pose?.visibility!=='handling'||!Number.isFinite(phi))return pose;
 const b=pose.geometry.body,c=Math.cos(phi),s=Math.sin(phi),rot=p=>({x:b.x+c*(p.x-b.x)-s*(p.y-b.y),y:b.y+s*(p.x-b.x)+c*(p.y-b.y)});
 return {visibility:'handling',geometry:{body:{...b},hands:pose.geometry.hands.map(rot)},item:{id:pose.item.id,appearance:structuredClone(pose.item.appearance),position:rot(pose.item.position)}};
}
export function normalizedVector(x){
 if(!Array.isArray(x)||x.length!==16||!x.every(Number.isFinite)||Math.hypot(x[0],x[1])<2)return null;
 const phi=-Math.atan2(x[1],x[0]),c=Math.cos(phi),s=Math.sin(phi),out=[];for(let i=0;i<x.length;i+=2)out.push(c*x[i]-s*x[i+1],s*x[i]+c*x[i+1]);return out;
}
// Private comparative categorical prediction appraisal. No external
// reward: actual own known motor is the calibration truth; abstention
// is distinct from error. Select only if more correct and no more
// wrong than raw under at least four earlier comparable observations.
export function chooseOrientationExpert(calibrations){
 const records=calibrations.slice(-64),count=records.length,stats={raw:{correct:0,wrong:0,abstain:0},normalized:{correct:0,wrong:0,abstain:0}};
 for(const r of records)for(const k of ['raw','normalized']){const z=r[k];stats[k][z.reason!=='tentative-own-pattern-match'?'abstain':z.motor===r.actual?'correct':'wrong']++;}
 const use=count>=4&&stats.normalized.correct>stats.raw.correct&&stats.normalized.wrong<=stats.raw.wrong;
 return {selected:use?'normalized':'raw',count,stats,authority:false};
}
