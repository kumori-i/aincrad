// Generic personally observed temporal contact state. Samples contain
// only already observable qualitative contact state, not hidden action.
const K=['actor','session','epoch','scene'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch),match=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]),no=reason=>({reason,authority:false});
export const CONTACT_PHASE_RULES=Object.freeze({historyLimit:64});
export function deriveOwnVisibleContactPhase(scope,q,samples,attest){
 if(!valid(scope)||!match(scope,q)||!str(q.source)||!stamp(q.t)||!stamp(q.cadence)||q.cadence===0||!stamp(q.horizon)||q.horizon===0||!Array.isArray(samples)||!samples.length||samples.length>CONTACT_PHASE_RULES.historyLimit||typeof attest!=='function')return no('invalid-scope-or-window');
 const h=attest(scope,samples);if(!h||!same(h,samples))return no('unattested-own-samples');
 let last=-1;for(const x of h){if(!match(scope,x)||!stamp(x.t)||x.t<=last||x.t>=q.t||x.authority!==false||x.provenance!=='own-visible-contact-sample'||!['contact','no-contact','unknown'].includes(x.contact)||x.source!==null&&!str(x.source)||typeof x.awake!=='boolean')return no('invalid-foreign-or-future-sample');last=x.t;}
 const now=h.at(-1);if(!now.awake||now.source!==q.source||q.t-now.t>q.cadence||now.contact==='unknown')return no('no-current-confirmed-contact-state');
 if(now.contact==='no-contact')return {reason:'own-visible-contact-phase',authority:false,phase:'no-contact',onsetObserved:false,elapsedLowerBoundTicks:0,context:'no-contact'};
 let first=now,known=false;for(let i=h.length-2;i>=0;i--){const x=h[i];if(first.t-x.t!==q.cadence||!x.awake||x.source!==q.source||x.contact==='unknown')break;if(x.contact==='no-contact'){known=true;break;}first=x;}
 const age=now.t-first.t,phase=known?'observed-onset':'censored-contact',context=known?(age<q.horizon/2?'recent-contact':'sustained-contact'):'contact-onset-unknown';
 return {reason:'own-visible-contact-phase',authority:false,phase,onsetObserved:known,elapsedLowerBoundTicks:age,context};
}
