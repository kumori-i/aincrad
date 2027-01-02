// Quantifies an alternative source of learning evidence: positive visible
// identity transitions, not absence. No peer private records, inventory
// or action labels. Actual later own receipts are used only to audit
// opportunities; this is not a new behavior or a proof of release intent.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
const [out,...pairs]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),key=x=>JSON.stringify(x),dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),lives=[];
for(let i=0;i<pairs.length;i+=2){
 const d=read(pairs[i]),p=read(pairs[i+1]).lives[0],poses=new Map(d.heldHandlingFrames.map(x=>[key([x.actor,x.t]),x])),actors=[];
 for(const v of p.actors){
  const s=v.scope,fs=d.frames.filter(f=>f.actor===s.actor&&f.epoch===s.epoch),first=new Map(),moves=[],lastPositive=new Map(),uniquePeer=new Set(),reappeared=new Map();let prev=null,prevView=null;
  for(const f of fs){
   const peer=poses.get(key([f.actor,f.t]))?.peer,world=new Set(f.objectIds),carried=new Set();
   if(f.awake&&f.peer?.id){for(const g of f.grips??[])if(g.visibility==='occupied')carried.add(g.body.id);if(peer?.visibility==='handling')carried.add(peer.item.id);}
   for(const id of carried){if(world.has(id))continue;const k=key([f.scene,id]);uniquePeer.add(k);
    if(!first.has(k))first.set(k,{target:id,scene:f.scene,t:f.t,peer:f.peer.id,observerOwnEarlier:v.results.filter(x=>x.target===id&&x.scene===f.scene&&x.end<f.t).length});
    lastPositive.set(k,{t:f.t,peer:f.peer.id});
   }
   const continuous=prev&&prev.t+15===f.t&&prev.awake&&f.awake&&prev.scene===f.scene&&prev.peer?.id&&prev.peer.id===f.peer?.id&&dist(prev.position,f.position)<=8&&dist(prev.peer.position,f.peer.position)<=20;
   if(continuous){
    for(const id of carried)if(!world.has(id)&&prevView.world.has(id)&&!prevView.carried.has(id))moves.push({kind:'positive-loose-to-peer-presentation',target:id,scene:f.scene,peer:f.peer.id,from:prev.t,to:f.t,observerOwnEarlier:v.results.filter(x=>x.target===id&&x.scene===f.scene&&x.end<prev.t).length});
    for(const id of world)if(!carried.has(id)&&prevView.carried.has(id)&&!prevView.world.has(id))moves.push({kind:'positive-peer-presentation-to-loose',target:id,scene:f.scene,peer:f.peer.id,from:prev.t,to:f.t,observerOwnEarlier:v.results.filter(x=>x.target===id&&x.scene===f.scene&&x.end<prev.t).length});
   }
   for(const id of world){const k=key([f.scene,id]),last=lastPositive.get(k);if(!carried.has(id)&&last&&last.t<f.t&&!reappeared.has(key([k,last.t]))){
     reappeared.set(key([k,last.t]),{target:id,scene:f.scene,previousPositivePeer:last,positiveLooseTick:f.t});lastPositive.delete(k);
   }}
   prev=f;prevView={world,carried};
  }
  // Confirm no own contact prior to first social visual cue; later actual
  // contact is an audit, not an input to sensing.
  const firsts=[...first.values()].map(x=>({...x,laterOwn:v.results.filter(r=>r.target===x.target&&r.scene===x.scene&&r.start>x.t).map(r=>({start:r.start,motor:r.motor,paid:r.paid,refused:r.refused,event:r.event}))}));
  const R=[...reappeared.values()].map(x=>({...x,laterOwn:v.results.filter(r=>r.target===x.target&&r.scene===x.scene&&r.start>x.positiveLooseTick).map(r=>({start:r.start,motor:r.motor,paid:r.paid,refused:r.refused,event:r.event}))}));
  actors.push({scope:s,firsts,moves,reappeared:R});
 }
 const fs=actors.flatMap(x=>x.firsts),ms=actors.flatMap(x=>x.moves),rs=actors.flatMap(x=>x.reappeared),summary={positivePeerIdentityFirsts:fs.length,withoutPriorOwnContact:fs.filter(x=>!x.observerOwnEarlier).length,withoutPriorOwnThenContact:fs.filter(x=>!x.observerOwnEarlier&&x.laterOwn.length).length,continuousLooseToPeer:ms.filter(x=>x.kind==='positive-loose-to-peer-presentation').length,continuousLooseToPeerBeforeOwn:ms.filter(x=>x.kind==='positive-loose-to-peer-presentation'&&!x.observerOwnEarlier).length,continuousPeerToLoose:ms.filter(x=>x.kind==='positive-peer-presentation-to-loose').length,positiveLaterLoose:rs.length,positiveLaterLooseOwnPaid:rs.filter(x=>x.laterOwn.some(y=>y.paid>0)).length};
 lives.push({seed:d.site.ecologySeed,rawSha256:d.rawSha256,actors,summary});console.log(JSON.stringify({seed:d.site.ecologySeed,summary}));
}
fs.writeFileSync(out,zlib.gzipSync(JSON.stringify({lives}),{level:9}));
