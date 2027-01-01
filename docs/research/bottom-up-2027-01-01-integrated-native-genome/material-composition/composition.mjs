// Pure research association: no choice authority, no food labels.
// Inputs are host-attested, previously observed private records.
export const COMPOSITION_RULES=Object.freeze({limit:64,minimumDistinctMaterials:2,minimumDistinctIngestions:2});
const keys=['actor','session','epoch','scene'],same=(q,r)=>r&&keys.every(k=>q[k]===r[k]),str=x=>typeof x==='string'&&x.length>0,time=x=>Number.isFinite(x)&&x>=0;
const unique=xs=>[...new Set(xs)],positive=r=>['material-detached','custody-acquired'].includes(r.effect)&&r.held===true;
const no=reason=>({reason,uncertain:true,support:[]});
export function composeMaterialHypothesis(physical,body,q){
 if(!Array.isArray(physical)||!Array.isArray(body)||!q||!['actor','session','scene','sourceTarget','sourceCue','firstMotor','secondMotor'].every(k=>str(q[k]))||!Number.isSafeInteger(q.epoch)||q.epoch<0||!time(q.at)||!Array.isArray(q.needs)||!q.needs.length||!q.needs.every(k=>['hunger','thirst','energy'].includes(k)))return no('invalid-query');
 const own=physical.filter(r=>same(q,r)&&time(r.at)&&r.at<q.at&&Number.isSafeInteger(r.event)).sort((a,b)=>a.event-b.event).slice(-COMPOSITION_RULES.limit);
 const later=body.filter(r=>same(q,r)&&time(r.recognizedAt)&&r.recognizedAt<q.at&&Number.isSafeInteger(r.recognitionEvent)).sort((a,b)=>a.recognitionEvent-b.recognitionEvent).slice(-COMPOSITION_RULES.limit);
 if(later.some(r=>r.sourceCue===q.sourceCue&&r.firstMotor===q.firstMotor&&r.secondMotor===q.secondMotor))return no('already-learned-direct-path');
 let link,outputCue;
 if(q.heldTarget!==undefined){
  if(!str(q.heldTarget)||!str(q.outputCue)||!Number.isSafeInteger(q.acquisitionEvent))return no('invalid-held-query');
  const hits=own.filter(r=>r.event===q.acquisitionEvent&&r.target===q.sourceTarget&&r.cue===q.sourceCue&&r.motor===q.firstMotor&&r.outputTarget===q.heldTarget&&r.outputCue===q.outputCue&&positive(r));
  if(hits.length!==1)return no('no-exact-held-link');
  link=hits;outputCue=q.outputCue;
 }else{
  const matches=own.filter(r=>r.target!==q.sourceTarget&&r.cue===q.sourceCue&&r.motor===q.firstMotor);
  if(!matches.length||!positive(matches.at(-1)))return no('no-latest-positive-link');
  link=matches.filter(positive);const cues=unique(link.map(r=>r.outputCue));
  if(cues.length!==1||!str(cues[0])||link.some(r=>!str(r.outputTarget)))return no('ambiguous-material-link');outputCue=cues[0];
 }
 const material=later.filter(r=>r.outputCue===outputCue&&r.secondMotor===q.secondMotor);
 if(material.some(r=>r.effect==='discomfort'||r.pain!=='none'))return no('own-adverse');
 const independent=material.filter(r=>r.sourceTarget!==q.sourceTarget&&r.outputTarget!==q.heldTarget&&(r.sourceCue!==q.sourceCue||r.firstMotor!==q.firstMotor)&&str(r.outputTarget)&&str(r.ingestionId));
 const support=q.needs.flatMap(need=>{
  const rs=independent.filter(r=>r[need]==='easing');
  return unique(rs.map(r=>r.ingestionId)).length>=COMPOSITION_RULES.minimumDistinctIngestions&&unique(rs.map(r=>r.outputTarget)).length>=COMPOSITION_RULES.minimumDistinctMaterials?[{need,evidence:rs}]:[];
 });
 return support.length?{reason:'composed-material-hypothesis',uncertain:true,outputCue,link:structuredClone(link),support:structuredClone(support)}:no('insufficient-independent-material-feedback');
}
