// Research variant: bounded detailed records plus compact conservative retired
// identity filter. Never equate archived/ambiguous evidence with a new place.
// Private, bounded memory of visible locations. The name, appearance and
// location are observed, not a semantic class or affordance. No path or
// action authority; "unvisited" means no personally witnessed near
// encounter in a continuously retained record, not a claim of full world
// or missing-life knowledge.
const K=['actor','session','epoch','scene'],R=Object.freeze({step:15,near:40,vision:400,limit:128,minSightings:2,archiveBits:32768,archiveHashes:4,maxArchiveFill:0.75});
export const CONSOLIDATED_LOCATION_RULES=R;
const str=x=>typeof x==='string'&&x.length>0&&x.length<=512,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),appearance=c=>c?.appearance&&['shape','texture','color'].every(k=>str(c.appearance[k]))?['shape','texture','color'].map(k=>c.appearance[k]):null,scopeOk=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,x)=>x&&K.every(k=>x[k]===s[k]);
const by=(x,y)=>x.id.localeCompare(y.id),no=reason=>({reason,authority:false,candidates:[]});
export function createConsolidatedLocationFamiliarity(scope){
 if(!scopeOk(scope))throw new TypeError('invalid own spatial familiarity scope');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),records=new Map(),recent=new Map(),counts={},archive=new Uint32Array(R.archiveBits/32);let archiveSetBits=0;let lastTick=-1,lastAt=-1,lastPosition=null,closed=false,saturated=false;
 const inc=k=>counts[k]=(counts[k]??0)+1;
 // Deterministic scoped Bloom filter. False positives only abstain; no
 // eviction loses the fact that an identity was previously encountered
 // or retired under uncertainty. No acquired memory is shared/saved.
 const indices=id=>{
  let h=2166136261,u=0x9e3779b9;
  for(let i=0;i<id.length;i++){const c=id.charCodeAt(i);h=Math.imul(h^c,16777619);u=Math.imul(u+c+0x7f4a7c15,2246822519);}
  h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;
  u^=u>>>16;u=Math.imul(u,0x846ca68b);u=(u^(u>>>16))|1;
  return Array.from({length:R.archiveHashes},(_,i)=>(h+Math.imul(i,u))&(R.archiveBits-1));
 };
 const archived=id=>indices(id).every(n=>(archive[n>>>5]&(1<<(n&31)))!==0);
 function retire(id){for(const n of indices(id)){const mask=1<<(n&31),i=n>>>5;if((archive[i]&mask)===0){archive[i]|=mask;archiveSetBits++;}}inc('retired-identity');if(archiveSetBits/R.archiveBits>=R.maxArchiveFill)saturated=true;}

 function receive(f){
  if(closed||!match(s,f)||!Number.isSafeInteger(f.t)||f.t<0||!Number.isFinite(f.at)||f.at<0||f.t<=lastTick||f.at<=lastAt)return no('scope-or-clock');
  const continuous=f.t-lastTick===R.step;lastTick=f.t;lastAt=f.at;lastPosition=null;
  const valid=f.awake===true&&point(f.position)&&Array.isArray(f.cues)&&f.cues.length<=R.limit&&f.cues.every(c=>str(c.id)&&appearance(c)&&c.motion==='still'&&point(c.position)&&dist(f.position,c.position)<=R.vision+1e-8)&&new Set(f.cues.map(c=>c.id)).size===f.cues.length;
  if(!valid){recent.clear();inc('unknown-frame');return no('unknown-frame');}
  const before=continuous?new Map(recent):new Map();recent.clear();lastPosition={...f.position};
  const currentIds=new Set(f.cues.map(c=>c.id));
  for(const c of f.cues){
   const d=dist(f.position,c.position),ap=appearance(c),prior=records.get(c.id);
   if(prior&&(!same(prior.appearance,ap)||!same(prior.position,c.position))){
    prior.ambiguous=true;inc('identity-change');continue;
   }
   if(!prior&&archived(c.id)){inc('retired-or-uncertain');continue;}
   if(!prior&&records.size>=R.limit){
    const oldest=[...records.values()].filter(r=>!currentIds.has(r.id)).sort((a,b)=>a.lastTick-b.lastTick||a.id.localeCompare(b.id))[0];
    if(!oldest){inc('no-retirable-record');continue;}
    // Archive even an unvisited identity: its old detailed state has
    // become uncertain, and reappearance must not fabricate novelty.
    retire(oldest.id);records.delete(oldest.id);
   }
   if(saturated&&!prior){inc('archive-limit');continue;}
   const r=prior??{id:c.id,appearance:ap,position:{...c.position},firstTick:f.t,firstAt:f.at,lastTick:f.t,lastAt:f.at,sightings:0,nearTick:null,nearAt:null,ambiguous:false};
   r.lastTick=f.t;r.lastAt=f.at;r.sightings++;if(d<=R.near&&r.nearTick===null){r.nearTick=f.t;r.nearAt=f.at;inc('first-near-observation');}
   records.set(c.id,r);recent.set(c.id,{continuity:(before.get(c.id)?.continuity??0)+1,distance:d});
  }
  return {reason:'recorded',authority:false,records:records.size};
 }
 function query(q){
  if(closed||!match(s,q)||!Number.isSafeInteger(q.t)||q.t<=lastTick||q.t-lastTick>R.step||!Number.isFinite(q.at)||q.at<=lastAt||!point(q.position)||!point(lastPosition)||!same(q.position,lastPosition))return no('scope-stale-or-moved');
  if(saturated)return no('archive-limit');
  const candidates=[];
  for(const [id,seen] of recent){
   const r=records.get(id);if(r.ambiguous||r.nearTick!==null||seen.continuity<R.minSightings||seen.distance<=R.near)continue;
   candidates.push({...s,id,appearance:[...r.appearance],position:{...r.position},distance:seen.distance,sightings:r.sightings,continuousWitnesses:seen.continuity,firstSeenAt:r.firstAt,lastSeenAt:r.lastAt,provenance:'own-visible-location-no-observed-near-encounter',authority:false});
  }
  candidates.sort(by);
  return {reason:candidates.length?'personally-visible-unvisited':'no-current-unvisited-location',authority:false,candidates};
 }
 return Object.freeze({receive,query,inspect:()=>structuredClone([...records.values()].sort(by)),stats:()=>({...counts,retained:records.size,saturated,archiveSetBits,archiveFill:archiveSetBits/R.archiveBits,archiveBytes:archive.byteLength}),close(){closed=true;records.clear();recent.clear();archive.fill(0);archiveSetBits=0;lastPosition=null;}});
}
