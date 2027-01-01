// Domain-neutral composition of already attested private evidence. The host
// supplies current need channels and whether an own bodily observation was
// adverse; this does not give a motor or object a prelearned value.
const keys=['actor','session','epoch','scene'],same=(s,r)=>r&&keys.every(k=>s[k]===r[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,int=x=>Number.isSafeInteger(x)&&x>0,at=x=>Number.isFinite(x)&&x>=0;
const validScope=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0;
const paid=r=>at(r.started)&&at(r.at)&&r.started<r.at&&Number.isFinite(r.paid)&&r.paid>0&&r.paid<=r.at-r.started+1e-8;
export function deriveOwnOutputRelevance(scope,q,origin,custody,effects){
 const no=reason=>({reason,motors:[],support:[],guaranteed:false});
 if(!validScope(scope)||!same(scope,q)||!same(scope,origin)||!at(q.at)||!str(q.target)||!str(q.cue)||
 !Array.isArray(q.needs)||!q.needs.length||!q.needs.every(str)||new Set(q.needs).size!==q.needs.length||
 !Array.isArray(custody)||!Array.isArray(effects)||!str(origin.source)||!str(origin.output)||origin.source===origin.output||
 origin.outputState!=='loose'||q.target!==origin.output||q.cue!==origin.outputCue||!int(origin.event)||!paid(origin)||origin.at>=q.at)return no('invalid-or-no-origin');
 const ownCustody=custody.filter(r=>same(scope,r)&&str(r.target)&&str(r.cue)&&str(r.motor)&&r.outputState==='held'&&int(r.event)&&paid(r)&&r.at<q.at);
 if(ownCustody.some(r=>r.target===q.target))return no('already-acquired');
 const grips=ownCustody.filter(r=>r.target!==q.target&&r.cue===q.cue);
 const body=effects.filter(r=>same(scope,r)&&str(r.target)&&r.target!==q.target&&r.cue===q.cue&&int(r.event)&&at(r.sampledAt)&&at(r.observedAt)&&r.sampledAt<r.observedAt&&r.observedAt<q.at&&Array.isArray(r.eases)&&r.eases.every(str)&&typeof r.adverse==='boolean');
 if(body.some(r=>r.adverse))return no('own-adverse');
 const support=body.filter(r=>!r.adverse&&q.needs.some(n=>r.eases.includes(n))).map(r=>({target:r.target,event:r.event,at:r.observedAt,need:q.needs.filter(n=>r.eases.includes(n))}));
 if(!support.length||!grips.length)return no('insufficient-own-evidence');
 const motors=[...new Set(grips.map(r=>r.motor))].sort().map(motor=>({motor,grips:grips.filter(r=>r.motor===motor).map(r=>({event:r.event,target:r.target,at:r.at,motor:r.motor}))}));
 return {reason:'tentative-own-relevance',motors,support,guaranteed:false};
}
