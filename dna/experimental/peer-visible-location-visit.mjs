// A private observer's tentative knowledge that a visible peer approached a
// visible location. No access to peer motor intent, route, private memory,
// body outcome or meaning. A near encounter is not proof of interaction or
// benefit. No action authority; use only after host verifies current own
// opportunity and separate own exposure/priority mechanisms.
export const PEER_LOCATION_VISIT_RULES=Object.freeze({step:15,near:40,outsideMargin:8,vision:400,maxStep:80,minNearFrames:2,limit:64,locationLimit:128});
const R=PEER_LOCATION_VISIT_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),match=(s,x)=>x&&K.every(k=>x[k]===s[k]),scopeOk=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,appearance=c=>c?.appearance&&['shape','texture','color'].every(k=>str(c.appearance[k]))?['shape','texture','color'].map(k=>c.appearance[k]):null;
const no=reason=>({reason,authority:false,candidates:[]});
export function createPeerVisibleLocationVisit(scope){
 if(!scopeOk(scope))throw new TypeError('observer scope');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),records=[],locations=new Map(),pending=new Map(),counts={};let prev=null,lastTick=-1,lastAt=-1,lastVisible=null,closed=false,saturated=false;
 const inc=k=>counts[k]=(counts[k]??0)+1;
 function sameCue(a,b){return a&&b&&a.id===b.id&&same(a.position,b.position)&&same(appearance(a),appearance(b));}
 function receive(f){
  if(closed||!match(s,f)||!Number.isSafeInteger(f.t)||f.t<0||f.t<=lastTick||!Number.isFinite(f.at)||f.at<=lastAt)return no('scope-or-clock');
  lastTick=f.t;lastAt=f.at;lastVisible=null;
  if(f.awake!==true||!point(f.position)||!Array.isArray(f.cues)||f.cues.length>R.locationLimit||!f.cues.every(c=>str(c.id)&&appearance(c)&&point(c.position)&&c.motion==='still'&&dist(f.position,c.position)<=R.vision+1e-8)||new Set(f.cues.map(c=>c.id)).size!==f.cues.length){
   prev=null;pending.clear();inc('unknown-own-frame');return no('unknown-own-frame');
  }
  for(const c of f.cues){
   const old=locations.get(c.id);
   if(old&&(!same(old.position,c.position)||!same(old.appearance,appearance(c)))){old.ambiguous=true;pending.delete(c.id);continue;}
   if(!old&&locations.size>=R.locationLimit){saturated=true;continue;}
   const r=old??{id:c.id,position:{...c.position},appearance:appearance(c),ownNear:false,ambiguous:false};
   if(dist(f.position,c.position)<=R.near)r.ownNear=true;locations.set(c.id,r);
  }
  const visiblePeer=f.peer&&str(f.peer.id)&&f.peer.id!==s.actor&&point(f.peer.position)&&dist(f.position,f.peer.position)<=R.vision;
  const snapshot={...s,t:f.t,at:f.at,position:{...f.position},cues:structuredClone(f.cues),peer:visiblePeer?{id:f.peer.id,position:{...f.peer.position}}:null};
  lastVisible=snapshot;
  if(!visiblePeer||!prev?.peer||prev.peer.id!==snapshot.peer.id||f.t-prev.t!==R.step||dist(f.position,prev.position)>R.maxStep||dist(snapshot.peer.position,prev.peer.position)>R.maxStep||saturated){
   pending.clear();prev=snapshot;inc('no-continuous-peer');return no('no-continuous-peer');
  }
  const near=snapshot.cues.filter(c=>dist(snapshot.peer.position,c.position)<=R.near),earlierNear=prev.cues.filter(c=>dist(prev.peer.position,c.position)<=R.near);
  if(near.length!==1){pending.clear();prev=snapshot;inc(near.length?'ambiguous-peer-location':'peer-not-near');return no(near.length?'ambiguous-peer-location':'peer-not-near');}
  const c=near[0],old=prev.cues.find(q=>sameCue(q,c)),known=locations.get(c.id);
  if(!old||!known||known.ambiguous||known.ownNear||dist(prev.position,c.position)<=R.near||dist(snapshot.position,c.position)<=R.near||earlierNear.some(q=>q.id!==c.id)){
    pending.clear();prev=snapshot;inc('unknown-or-own-near');return no('unknown-or-own-near');
  }
  let p=pending.get(c.id);
  if(p){
   if(!sameCue(p.cue,c)||p.peer!==snapshot.peer.id||dist(prev.peer.position,c.position)>R.near){pending.clear();prev=snapshot;return no('broken-entry');}
   p.nearFrames++;p.lastTick=f.t;
  }else if(dist(prev.peer.position,c.position)>R.near+R.outsideMargin){
   pending.clear();p={...s,peer:snapshot.peer.id,cue:structuredClone(c),priorTick:prev.t,entryTick:f.t,entryAt:f.at,peerBefore:{...prev.peer.position},peerAtEntry:{...snapshot.peer.position},observerAtEntry:{...f.position},nearFrames:1,lastTick:f.t};pending.set(c.id,p);
  }
  if(!p||p.nearFrames<R.minNearFrames){prev=snapshot;return no('entry-unconfirmed');}
  const r={...p,confirmedAt:f.at,confirmedTick:f.t,peerAtConfirmation:{...snapshot.peer.position},observerAtConfirmation:{...f.position},provenance:'personally-visible-peer-near-encounter',uncertain:true,authority:false};
  records.push(r);if(records.length>R.limit)records.shift();pending.clear();inc('confirmed-visible-visit');prev=snapshot;
  return {reason:'confirmed-visible-visit',authority:false,record:structuredClone(r)};
 }
 function query(q){
  if(closed||saturated||!match(s,q)||!lastVisible||!Number.isSafeInteger(q.t)||q.t<=lastTick||q.t-lastTick>R.step||!Number.isFinite(q.at)||q.at<=lastAt||!point(q.position)||!same(q.position,lastVisible.position))return no('scope-stale-or-moved');
  const out=[];for(const c of lastVisible.cues){const l=locations.get(c.id);if(!l||l.ownNear||l.ambiguous||dist(q.position,c.position)<=R.near)continue;const r=records.findLast(x=>sameCue(x.cue,c)&&x.confirmedTick<q.t&&x.confirmedAt<q.at);if(r)out.push({id:c.id,position:{...c.position},appearance:appearance(c),peer:r.peer,confirmedAt:r.confirmedAt,provenance:r.provenance,authority:false});}
  out.sort((a,b)=>a.id.localeCompare(b.id));return {reason:out.length?'visible-peer-visited-current-location':'no-prior-visible-peer-visit',authority:false,candidates:out};
 }
 return Object.freeze({receive,query,inspect:()=>structuredClone(records),stats:()=>({...counts,retained:records.length,locations:locations.size,saturated}),close(){closed=true;records.length=0;locations.clear();pending.clear();prev=null;lastVisible=null;}});
}
