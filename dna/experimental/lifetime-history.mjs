// Historical factual evidence is separate from the body's current action
// authority epoch. A trusted host must prove continuity of the same life.
export const LIFETIME_HISTORY_RULES=Object.freeze({recordLimit:128});
const str=x=>typeof x==='string'&&x.length>0;
const states=new Set(['awake','collapsed','recovering']);
const valid=s=>s&&['actor','life','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0&&states.has(s.state);
const same=(a,b)=>a&&b&&['actor','life','session','epoch','scene','state'].every(k=>a[k]===b[k]);
const scope=(s,r)=>r&&['actor','session','epoch','scene'].every(k=>s[k]===r[k]);
const key=r=>JSON.stringify([r.scene,r.target,r.cue,r.motor]);
const ownView=r=>({actor:r.actor,life:r.life,session:r.session,epoch:r.epoch,scene:r.scene,state:r.state});
export function createLifetimeHistory(initial,categories,attestOutcome,attestTransition){
 if(!valid(initial)||!Array.isArray(categories)||categories.length<2||!categories.every(str)||new Set(categories).size!==categories.length||typeof attestOutcome!=='function'||typeof attestTransition!=='function')throw TypeError('Invalid private lifetime ports');
 const labels=new Set(categories),actor=initial.actor,life=initial.life;let current=ownView(initial),records=[],lastSequence=0,lastAt=-Infinity,evictions=0,transitions=0,closed=false;
 function receive(evidence){
  if(closed||current.state!=='awake')return null;
  const r=attestOutcome(actor,evidence);
  if(!scope(current,r)||r.life!==life||!str(r.target)||!str(r.cue)||!str(r.motor)||!labels.has(r.effect)||!Number.isSafeInteger(r.sequence)||r.sequence<=lastSequence||!Number.isSafeInteger(r.event)||r.event<=0||!Number.isFinite(r.at)||r.at<lastAt||r.at<0)return null;
  if(records.some(x=>x.session===r.session&&x.epoch===r.epoch&&x.event===r.event))return null;
  const q={actor,life,session:current.session,epoch:current.epoch,scene:r.scene,target:r.target,cue:r.cue,motor:r.motor,effect:r.effect,event:r.event,at:r.at};
  lastSequence=r.sequence;lastAt=r.at;
  records=records.filter(x=>key(x)!==key(q));records.push(q);
  if(records.length>LIFETIME_HISTORY_RULES.recordLimit){records.shift();evictions++;}
  return structuredClone(q);
 }
 function transition(evidence){
  if(closed)return false;
  const x=attestTransition(actor,life,structuredClone(current),evidence),to=x?.to;
  if(!x||x.continuity!==true||!valid(to)||!same(current,x.from)||to.actor!==actor||to.life!==life||to.epoch!==current.epoch+1||!Number.isFinite(x.at)||x.at<lastAt||x.at<0)return false;
  const kind=x.kind,ok=kind==='scene'?current.state==='awake'&&to.state==='awake'&&to.scene!==current.scene:
   kind==='collapse'?current.state==='awake'&&to.state==='collapsed'&&to.scene===current.scene:
   kind==='rescue'?current.state==='collapsed'&&to.state==='recovering'&&to.scene===current.scene:
   kind==='recovery'?current.state==='recovering'&&to.state==='awake'&&to.scene===current.scene:false;
  if(!ok)return false;
  current=ownView(to);lastSequence=0;lastAt=x.at;transitions++;return true;
 }
 function historical(q){
  if(closed||current.state!=='awake'||!scope(current,q)||q.life!==life||!str(q.target)||!str(q.cue)||!str(q.motor)||!Number.isFinite(q.at)||q.at<lastAt)return null;
  // A known same-scene appearance and motor may support a tentative
  // prior, never a current proof. Any current own comparable receipt
  // supersedes historical suggestion; do not blindly carry old laws.
  const related=records.filter(r=>r.scene===q.scene&&r.cue===q.cue&&r.motor===q.motor&&r.target!==q.target&&r.at<q.at);
  if(records.some(r=>r.session===current.session&&r.epoch===current.epoch&&r.scene===q.scene&&r.cue===q.cue&&r.motor===q.motor&&r.at<q.at))return {reason:'current-experience-present',evidence:[]};
  const old=related.filter(r=>r.epoch<current.epoch);
  return {reason:old.length?'historical-own-evidence':'no-matching-history',evidence:structuredClone(old),provenance:'historical-only'};
 }
 return Object.freeze({receive,transition,historical,scope:()=>closed?null:structuredClone(current),inspect:()=>structuredClone(records),stats:()=>({records:records.length,evictions,transitions}),close(){closed=true;records=[];current=null;lastSequence=0;lastAt=-Infinity;}});
}
