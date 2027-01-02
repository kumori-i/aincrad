// When learned access fails, a purpose can motivate a tentative experiment
// with an already held material or a genuinely nearby unfamiliar source.
// Prior own paid outcomes and specifically matching visible detail are
// required; no food label, reward, recipe or action authority.
const K=['actor','session','epoch','scene'],match=(s,r)=>r&&K.every(k=>r[k]===s[k]),str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite,no=(reason,extra={})=>({reason,authority:false,index:-1,...extra});
export const PURPOSE_INQUIRY_RULES=Object.freeze({maximumOptions:64,minimumDistinctIngestions:2});
export function blockedPurposeInquiry(scope,{at,knownResult,currentNeeds,inquiries,bodyEvidence,sourceEvidence,sampleEvidence}={}){
 if(!scope||!finite(at)||!knownResult||!Array.isArray(inquiries)||inquiries.length>PURPOSE_INQUIRY_RULES.maximumOptions||!Array.isArray(bodyEvidence)||!Array.isArray(sourceEvidence)||!Array.isArray(sampleEvidence))return no('invalid-observed-inquiry');
 // When the original method's full chain is not independently
 // authenticated, do not infer its benefit. A currently held exact
 // material with prior actually authenticated bodily relief can still
 // satisfy the PRESENT need. This is a separate stronger direct
 // opportunity, not a relaxed source-chain or appearance inference.
 const directOnly=knownResult.reason==='base-purpose-not-authenticated'&&knownResult.authority===false&&Array.isArray(knownResult.signal?.events)&&knownResult.signal.events.length>=3&&Array.isArray(currentNeeds)&&currentNeeds.length>0;
 const ordinary=knownResult.reason==='no-supported-alternative-method'&&knownResult.authority===false&&Array.isArray(knownResult.actualNeeds)&&knownResult.actualNeeds.length>0;
 if(!ordinary&&!directOnly)return no('preserve-known-or-unsupported-purpose');
 const needs=directOnly?currentNeeds:knownResult.actualNeeds,priorBody=bodyEvidence.filter(r=>match(scope,r)&&r.recognizedAt<at),priorSource=sourceEvidence.filter(r=>match(scope,r)&&r.completedAt<at),priorSample=sampleEvidence.filter(r=>match(scope,r)&&r.recognizedAt<at),out=[],evaluations=[];
 for(let i=0;i<inquiries.length;i++){
  const o=inquiries[i];let reason='eligible',support=[],outputCue=null;
  if(!o||!str(o.target)||!o.action||o.action.targetId!==o.target||!str(o.action.type)||!['held','contact'].includes(o.kind)||o.observed!==true)reason='invalid-current-option';
  else if(o.kind==='held'){
   if(o.action.type!=='sample'||o.held!==true)reason='not-current-held-sample';
   else{const earlier=priorSample.filter(r=>r.target===o.target);if(earlier.some(r=>r.effect==='discomfort'||r.pain!=='none'))reason='own-held-adverse';
    else{support=earlier.filter(r=>r.effect==='sustained'&&r.pain==='none'&&needs.some(n=>r[n]==='easing'));if(!support.length)reason='no-own-held-relevant-effect';}}
  }else{
   if(directOnly)reason='uncertain-base-preserve-novelty';
   else if(o.held!==false||!str(o.cue)||!str(o.detail)||o.untried!==true)reason='not-new-visible-detail-option';
   else{
    const earlier=priorSource.filter(r=>r.source!==o.target&&r.sourceCue===o.cue&&r.detail===o.detail&&r.motor===o.action.type);
    if(!earlier.length)reason='no-exact-detail-own-physical-outcome';
    else{
     const cues=new Set(earlier.map(r=>r.outputCue));
     if(cues.size!==1)reason='conflicting-exact-detail-output';
     else{
      outputCue=earlier[0].outputCue;
      const linked=priorBody.filter(r=>r.sourceTarget!==o.target&&r.sourceCue===o.cue&&r.firstMotor===o.action.type&&r.outputCue===outputCue&&r.secondMotor==='sample'&&earlier.some(x=>x.source===r.sourceTarget&&x.event===String(r.firstEvent)&&x.output===r.outputTarget));
      if(linked.some(r=>r.effect==='discomfort'||r.pain!=='none'))reason='own-body-adverse';
      else{
       support=linked.filter(r=>r.effect==='sustained'&&r.pain==='none'&&needs.some(n=>r[n]==='easing'));
       // Two prior distinct own ingestions derived from the matching
       // physical source association, not two feedback messages.
       if(new Set(support.map(r=>r.ingestionId)).size<PURPOSE_INQUIRY_RULES.minimumDistinctIngestions)reason='insufficient-matching-detail-body-consequence';
      }
     }
    }
   }
  }
  evaluations.push({index:i,reason,events:support.map(r=>r.recognitionEvent??r.actionId),outputCue});
  if(reason==='eligible')out.push({index:i,kind:o.kind,support,outputCue});
 }
 out.sort((a,b)=>Number(b.kind==='held')-Number(a.kind==='held')||b.support.length-a.support.length||a.index-b.index);
 return out.length?{reason:'eligible-blocked-purpose-inquiry',authority:false,index:out[0].index,needs,directOnly,evaluations,candidates:out}:no('no-supported-local-inquiry',{evaluations});
}
