// Private, tentative motor/source observations. The host attests the
// actual local pose recognition and visible change; no peer truth enters.
export const OBSERVED_MOTOR_RULES=Object.freeze({limit:64,maxAgeTicks:3600});
const keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite,point=p=>p&&finite(p.x)&&finite(p.y);
const same=(s,r)=>r&&keys.every(k=>s[k]===r[k]);
export function createObservedMotorSourceMemory(scope,attest,{limit=64,maxAgeTicks=3600}={}){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||typeof attest!=='function'||!Number.isSafeInteger(limit)||limit<1||limit>1024||!Number.isSafeInteger(maxAgeTicks)||maxAgeTicks<1)throw new TypeError('invalid observed motor scope or bounds');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));
 let rows=[],lastT=-Infinity,lastAt=-Infinity,closed=false;
 function receive(evidence){
  if(closed)return null;const v=attest(s.actor,evidence),q=v?.observation,p=q?.recognition;
  if(!same(s,v)||!q||q.observer!==s.actor||!str(q.peer)||q.peer===s.actor||q.epoch!==s.epoch||q.scene!==s.scene||!str(q.source)||!str(q.appearance)||!point(q.anchor)||!Array.isArray(q.newVisible)||q.reason!=='visible-change-near-peer'||q.provenance!=='observed-not-experienced'||q.uncertain!==true||!Number.isSafeInteger(q.t)||q.t<=lastT||q.t<0||!finite(q.at)||q.at<lastAt||q.at<0||!str(q.motor)||p?.reason!=='tentative-own-motion-match'||p.label!==q.motor||!Number.isSafeInteger(p.ownEvent)||p.ownEvent<1||!Number.isSafeInteger(p.ownEnd)||p.ownEnd>=q.t||!finite(p.distance)||p.distance<0||!finite(p.margin)||p.margin<0||'truth' in q)return null;
  // Preserve the original sensory projection, but never its result-code
  // ground truth or external actor's private data.
  const row=Object.fromEntries(['reason','observer','peer','epoch','scene','t','at','source','appearance','anchor','newVisible','provenance','uncertain','motor','recognition'].map(k=>[k,structuredClone(q[k])]));
  rows.push(row);if(rows.length>limit)rows.shift();lastT=row.t;lastAt=row.at;return structuredClone(row);
 }
 function available(q){
  if(closed||!same(s,q)||!Number.isSafeInteger(q.t)||q.t<lastT||!finite(q.at)||q.at<lastAt)return [];
  return structuredClone(rows.filter(r=>r.t<q.t&&r.at<q.at&&q.t-r.t<=maxAgeTicks));
 }
 return Object.freeze({receive,available,inspect:()=>structuredClone(rows),stats:()=>({records:rows.length,lastT}),close(){closed=true;rows=[];}});
}
