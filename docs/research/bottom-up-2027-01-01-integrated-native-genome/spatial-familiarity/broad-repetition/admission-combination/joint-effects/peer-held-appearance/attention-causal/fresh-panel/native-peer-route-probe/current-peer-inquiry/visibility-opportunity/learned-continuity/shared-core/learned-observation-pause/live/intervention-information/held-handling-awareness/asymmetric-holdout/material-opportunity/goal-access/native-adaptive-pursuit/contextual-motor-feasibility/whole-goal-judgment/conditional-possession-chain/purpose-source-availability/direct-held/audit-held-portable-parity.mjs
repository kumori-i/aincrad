import fs from 'node:fs';import a from 'node:assert/strict';import {ownHeldPurposeRelief} from './own-held-purpose-relief.mjs';import {blockedPurposeInquiry} from './blocked-purpose-inquiry.mjs';import {purposeNeeds} from './learned-purpose-reassessment.mjs';
const [out,...files]=process.argv.slice(2),lives=[];let checks=0;
for(const file of files){
 const d=JSON.parse(fs.readFileSync(file)),rows=[];
 for(const x of d.inquiryOffers){const known=x.args.knownResult;if(known.reason!=='base-purpose-not-authenticated')continue;const p=d.purposeOffers.find(y=>y.actor===x.actor&&y.t===x.t);a.ok(p);checks++;
  const currentNeeds=purposeNeeds(p.args.body),ref=blockedPurposeInquiry(x.scope,{...x.args,currentNeeds}),indices=x.args.inquiries.map((z,i)=>z.kind==='held'?i:-1).filter(i=>i>=0),options=indices.map(i=>{const z=x.args.inquiries[i];return {target:z.target,motor:z.action.type,held:z.held,currentAdmissible:z.observed===true};});
  // The native host mapped only validated personally sampled feedback.
  const records=x.args.sampleEvidence.map(r=>({...x.scope,target:r.target,motor:'sample',receipt:r.ingestionId,observedAt:r.recognizedAt,adverse:r.effect==='discomfort'||r.pain!=='none',reliefAxes:r.effect==='sustained'&&r.pain==='none'?['energy','hunger','thirst'].filter(k=>r[k]==='easing'):[]}));
  const result=ownHeldPurposeRelief(x.scope,{at:x.args.at,needAxes:currentNeeds,access:{...known.signal,authority:false},protected:false,options,records});
  a.equal(result.index<0?-1:indices[result.index],ref.index);a.equal(result.authority,false);checks+=2;rows.push({actor:x.actor,t:x.t,at:x.args.at,ref:ref.reason,index:ref.index,portable:result.reason,candidates:result.candidates??[]});
 }
 lives.push({seed:d.site.ecologySeed,arm:d.inquiryArm,queries:rows.length,eligible:rows.filter(x=>x.index>=0).length,rows});
}
const result={checks,lives};fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,lives:lives.map(({seed,arm,queries,eligible})=>({seed,arm,queries,eligible}))}));
