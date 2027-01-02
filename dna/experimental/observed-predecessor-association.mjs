// Read-only inference of an observed predecessor of newly held material.
// A quantity decrement and new custody are a tentative temporal relation,
// never a secret source ID, inferred motor label, or positive reward.
// Positions are visible sensory coordinates in the host adapter; the
// distance bound comes from the observer's own prior physical experience.
const str=x=>typeof x==='string'&&x.length>0&&x.length<=256,finite=Number.isFinite,pt=p=>p&&finite(p.x)&&finite(p.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function observedPredecessorAssociation({before,after,visiblePeer,observerStill,peerHandling,ownPriorReach}={}){
 if(!before||!after||!Array.isArray(before.objects)||!Array.isArray(after.objects)||!pt(visiblePeer)||typeof observerStill!=='boolean'||typeof peerHandling!=='boolean'||!finite(before.at)||!finite(after.at)||after.at<=before.at||!str(after.newHeld)||before.newHeld===after.newHeld)return no('invalid-observation-window');
 if(!observerStill||!peerHandling)return no('ambiguous-observed-actor');
 if(!finite(ownPriorReach)||ownPriorReach<=0)return no('insufficient-own-reach-experience');
 const changes=[];for(const b of before.objects){
  if(!str(b.id)||!pt(b.position)||!str(b.cue)||!Number.isSafeInteger(b.count)||b.count<1)continue;
  const c=after.objects.find(x=>x.id===b.id);if(!c||!same(c.position,b.position)||c.cue!==b.cue||!Number.isSafeInteger(c.count)||c.count!==b.count-1||c.count<0)continue;
  changes.push({source:b.id,cue:b.cue,distance:dist(visiblePeer,b.position)});
 }
 if(changes.length!==1)return no('ambiguous-or-unseen-predecessor',{count:changes.length});
 const x=changes[0];if(x.distance>ownPriorReach+1e-8)return no('outside-own-experienced-reach');
 return no('tentative-visible-predecessor',{...x,output:after.newHeld,provenance:'co-observed-change-not-experienced'});
}
