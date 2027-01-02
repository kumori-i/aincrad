// Local observer-only projection of the visible co-change. A sustained
// newly visible loose object at the same visibly decremented source is
// tentative association; no action label from peer or output reward.
const cue=o=>o?.appearance&&JSON.stringify([o.appearance.shape,o.appearance.color,o.appearance.texture]),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function visibleLooseOutput(scope,{before:b,after:n,confirm:a,ownReach,ownTargets=[],details=[]}={}){
 if(!b||!n||!a||!b.awake||!n.awake||!a.awake||b.actor!==scope.actor||n.actor!==scope.actor||a.actor!==scope.actor||b.epoch!==scope.epoch||n.epoch!==scope.epoch||a.epoch!==scope.epoch||b.scene!==scope.scene||n.scene!==scope.scene||a.scene!==scope.scene||n.t-b.t!==15||a.t-n.t!==15||!b.peer||n.peer?.id!==b.peer.id||a.peer?.id!==b.peer.id||dist(b.position,n.position)>1e-6||dist(n.position,a.position)>1e-6||b.peerMotor?.visibility!=='pose')return no('no-continuous-local-peer-motion');
 const changes=b.objects.filter(x=>x.count>0).flatMap(x=>{const y=n.objects.find(o=>o.id===x.id);return y&&same(x.position,y.position)&&cue(x)===cue(y)&&y.count===x.count-1?[x]:[]});
 if(changes.length!==1)return no('ambiguous-visible-source-change');
 const source=changes[0],outputs=n.objects.filter(o=>o.count>0&&o.motion==='still'&&cue(o)&&o.id!==source.id&&!b.objects.some(q=>q.id===o.id)&&dist(o.position,source.position)<=1e-6&&a.objects.some(q=>q.id===o.id&&cue(q)===cue(o)&&same(q.position,o.position))&&!(n.grips??[]).some(g=>g.visibility==='occupied'&&g.body?.id===o.id));
 if(outputs.length!==1)return no('no-unique-persistent-co-located-output');
 if(!Array.isArray(ownReach)||!ownReach.length||ownReach.some(x=>!Number.isFinite(x)||x<0)||dist(b.peer.position,source.position)>Math.max(...ownReach)+1e-6)return no('outside-earlier-own-reach');
 if(ownTargets.includes(source.id))return no('own-operation-overlap');
 const out=outputs[0],d=details.findLast(x=>x.id===source.id&&x.cue===cue(source)&&x.t<=n.t&&n.t-x.t<=600);
 return no('tentative-visible-loose-output',{record:{...scope,peer:b.peer.id,event:String(n.t)+':'+source.id,source:source.id,sourceCue:cue(source),detail:typeof d?.detail==='string'&&d.detail?d.detail:null,output:out.id,outputCue:cue(out),at:a.at,continuous:true,provenance:'visible-cochange-not-own-experience'}});
}
