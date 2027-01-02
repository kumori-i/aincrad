// Bounded individual semantic hypothesis history, distinct from a transient
// intention and from own confirmed experience. A tentative observation may
// be recalled long after a route becomes irrelevant; it never establishes
// availability, reward, or the other individual's private result.
export const HYPOTHESIS_ARCHIVE_RULES=Object.freeze({limit:128,maxKinds:16});
const R=HYPOTHESIS_ARCHIVE_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,time=x=>Number.isFinite(x)&&x>=0,same=(s,x)=>x&&K.every(k=>s[k]===x[k]),no=(reason,extra={})=>({reason,authority:false,guaranteed:false,...extra});
export function createPrivateHypothesisArchive(scope,attest){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||typeof attest!=='function')throw TypeError('invalid private hypothesis scope');
 const s=structuredClone(scope),records=[],seen=new Set();let closed=false,lastAt=-1;
 function receive(raw){
  if(closed)return no('closed');let e;try{e=attest(s,raw);}catch{return no('unattested');}
  if(!same(s,e)||!['identity','kind','source','cue','peer','provenance'].every(k=>str(e[k]))||e.peer===s.actor||!time(e.at)||e.at<lastAt||e.tentative!==true||e.guaranteed!==false||!Array.isArray(e.possible)||!e.possible.length||new Set(e.possible).size!==e.possible.length||e.possible.length>R.maxKinds||!e.possible.every(str))return no('unverified-hypothesis');
  if(seen.has(e.identity))return no('duplicate-hypothesis');
  const r={...s,...Object.fromEntries(['identity','kind','source','cue','peer','provenance','at','possible','tentative','guaranteed'].map(k=>[k,structuredClone(e[k])]))};records.push(r);seen.add(r.identity);lastAt=r.at;
  if(records.length>R.limit){const old=records.shift();seen.delete(old.identity);}
  return no('retained-private-hypothesis',{record:structuredClone(r)});
 }
 function recall(q){
  if(closed||!same(s,q)||!['target','cue','kind'].every(k=>str(q[k]))||!time(q.at)||q.present!==true)return no('invalid-or-unobserved-current-target');
  const earlier=records.filter(x=>x.at<q.at&&x.kind===q.kind&&x.cue===q.cue);
  if(!earlier.length)return no('no-prior-hypothesis');
  const groups=new Map();for(const x of earlier){if(!groups.has(x.source))groups.set(x.source,[]);groups.get(x.source).push(x);}
  const exact=earlier.filter(x=>x.source===q.target),distinct=[...groups.keys()],possible=[...new Set(earlier.flatMap(x=>x.possible))];
  return no('tentative-recalled-hypothesis',{level:exact.length?'same-previously-observed-identity':distinct.length>=2?'repeated-cue-hypotheses':'single-cue-hypothesis',distinctSources:distinct,possible,oldestSeconds:q.at-earlier[0].at,newestSeconds:q.at-earlier.at(-1).at,provenance:'observed-hypothesis-not-own-effect',evidence:structuredClone(earlier),present:q.present});
 }
 return Object.freeze({receive,recall,inspect:()=>structuredClone(records),close(){closed=true;records.length=0;seen.clear();}});
}
