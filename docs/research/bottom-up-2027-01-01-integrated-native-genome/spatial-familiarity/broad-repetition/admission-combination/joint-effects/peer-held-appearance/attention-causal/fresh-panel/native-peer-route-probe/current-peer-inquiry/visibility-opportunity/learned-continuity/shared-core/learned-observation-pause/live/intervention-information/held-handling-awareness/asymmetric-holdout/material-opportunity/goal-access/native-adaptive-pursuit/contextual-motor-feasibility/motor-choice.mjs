// This host adapter combines native existing route options with a private
// initial-segment forecast. An unfamiliar action may still be possible;
// abstention isn't a ban or a learned goal failure. No route synthesis.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function contextualMotorChoice(offer,estimates){
 const no=(reason,extra={})=>({reason,index:0,authority:false,...extra});
 const base=offer?.options?.[0],v=estimates?.[0];
 if(!base?.initialMotor||!v||!Array.isArray(offer.options)||offer.options.length!==estimates.length||!Number.isFinite(base.cost)||base.cost<=0||!offer.anchor?.position||!offer.position)return no('invalid-offer');
 if(v.reason!=='local-blocked')return no('no-distinct-local-blockage');
 const current=dist(offer.position,offer.anchor.position),options=[];
 for(let i=1;i<offer.options.length;i++){
  const x=offer.options[i],z=estimates[i];if(!x?.initialMotor||!z||!['local-reached','context-reached'].includes(z.reason)||!Number.isFinite(z.estimate)||x.cost>base.cost*1.5||x.cost<=0)continue;
  // A different endpoint alone is not a new way to get there.
  const b=base.initialMotor,c=x.initialMotor;if(b.motor===c.motor&&same(b.start,c.start)&&same(b.target,c.target))continue;
  const advance=current-dist(x.action.target,offer.anchor.position);if(!(advance>0))continue;
  options.push({index:i,estimatedReach:z.estimate,kind:z.reason,advance,cost:x.cost,score:advance*z.estimate/x.cost});
 }
 if(!options.length)return no('no-supported-alternative');
 options.sort((a,b)=>b.score-a.score||b.estimatedReach-a.estimatedReach||a.cost-b.cost||a.index-b.index);
 return no('eligible-contextual-reassessment',{index:options[0].index,options,baseEvents:v.local.observations});
}
