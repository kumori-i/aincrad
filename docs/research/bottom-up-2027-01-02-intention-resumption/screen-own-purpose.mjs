// Prospective diagnostic definition, frozen before fresh outcome inspection.
// Identify ordinary self-selected, actually reached new identities with
// own prior paid physical or bodily support. No policy authority.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {attestPhysicalDelta} from '../bottom-up-2027-01-02-self-social-custody/host/native-custody-relation-port.mjs';
const [out,...paths]=process.argv.slice(2),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),cue=o=>o?.appearance?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null,detail=o=>o?.appearance?.details??null,care=['food','rest','water','thermal','survival','safety'],all=[];
for(const path of paths){
 const d=JSON.parse(zlib.gunzipSync(fs.readFileSync(path))),rowsByToken=new Map();for(const x of d.rows){const k=JSON.stringify(x.row.token);if(!rowsByToken.has(k))rowsByToken.set(k,[]);rowsByToken.get(k).push(x);}
 function receipt(x){const p=rowsByToken.get(JSON.stringify(x.row.token));const r=p.find(x=>x.row.kind==='request'),b=p.find(x=>x.row.kind==='dispatch-return');if(!r||!b||b.row.admitted!==true||b.row.threw!==false||x.row.link!=='exact-active-or-synchronous-request'||!same(b.row.normalizedRequest,x.row.request)||r.row.recordSequence>=b.row.recordSequence||b.row.recordSequence>=x.row.recordSequence||!(x.row.result.durationSeconds>0)||x.row.result.durationSeconds>x.row.end.at-r.row.start.at+1e-8)return null;return {r,b,c:x};}
 function contactDelta(x){const q=receipt({t:x.endTick,actorId:x.actorId,row:x.completion});if(!q)return null;const {r,b,c}=q,before=d.goalSnapshots.find(z=>z.actor===x.actorId&&z.t===r.t&&z.phase==='decision'&&same(z.action,c.row.request)),after=d.goalSnapshots.find(z=>z.actor===x.actorId&&z.t===c.t&&z.phase==='completion'&&same(z.receipt?.token,c.row.token)&&z.receipt.eventId===c.row.eventId);return attestPhysicalDelta({actor:x.actorId,session:c.row.token.session,epoch:c.row.token.epoch,scene:c.row.end.scene},r,b,c,before,after);}
 const paid=d.contacts.map(c=>({c,p:contactDelta(c)})).filter(x=>x.p);
 const findings=[],allReached=d.moves.filter(m=>m.outcome?.reason==='reached'&&m.choice?.origin?.objectId);
 for(const m of allReached){
  const actor=m.entry.view.actor,scene=m.entry.view.scene,epoch=m.entry.view.epoch,session=m.completion.token.session,target=m.choice.origin.objectId,t=m.entry.t,at=m.entry.at,c=m.completion,src=m.entry.view.objects.find(x=>x.id===target&&x.scene===scene),after=m.end.objects.find(x=>x.id===target&&x.scene===scene);
  if(!src||!after||!cue(src)||cue(src)!==cue(after)||detail(src)!==detail(after)||after.motion!=='still'||after.count<=0||dist(after.position,m.end.position)>80)continue;
  if(!receipt({t:m.endTick,actorId:actor,row:c})||!c.result.ok||c.result.code!=='ARRIVED'||!d.decisions.some(x=>x.t===t&&x.actor===actor&&x.need==='understanding'&&same(x.action,m.choice.action)))continue;
  if(d.decisions.some(x=>x.actor===actor&&x.epoch===epoch&&x.t<t&&x.action?.targetId===target))continue;
  // Own positive sensory consequences on distinct exact identities. Exact
  // same visible coarse cue and optional detail; no latent species or value.
  const own=paid.filter(z=>z.p.delta===1&&z.p.actor===actor&&z.p.epoch===epoch&&z.p.session===session&&z.p.scene===scene&&z.p.completion<t&&z.p.target!==target&&z.c.request.type&&z.c.start.objects.some(o=>o.id===z.p.target&&cue(o)===cue(src)&&detail(o)===detail(src)));
  const ownBody=d.chainReceipts.filter(z=>z.t<t&&z.record.actor===actor&&z.record.session===session&&z.record.epoch===epoch&&z.record.scene===scene&&z.record.sourceTarget!==target&&z.record.sourceCue===cue(src)&&z.record.recognizedAt<at).filter(z=>{
   const rec=d.contacts.find(x=>x.actorId===actor&&x.completion.eventId===z.record.firstEvent&&x.request.targetId===z.record.sourceTarget&&x.endTick<t&&x.completion.token.session===session);
   return rec?.start.objects.some(o=>o.id===z.record.sourceTarget&&cue(o)===cue(src)&&detail(o)===detail(src));
  });
  const good=ownBody.filter(x=>['sustained','water relief'].includes(x.record.effect)&&x.record.pain==='none'&&['hunger','thirst','energy'].some(k=>x.record[k]==='easing'));
  const adverse=ownBody.filter(x=>x.record.effect==='discomfort'||x.record.pain!=='none');
  if(!own.length&&!good.length)continue;
  const limit=Math.min(Math.round(d.seconds*60),m.endTick+180*60),first=d.decisions.find(x=>x.actor===actor&&x.epoch===epoch&&x.t>m.endTick&&x.t<=limit&&x.action?.targetId===target),until=first?.t??limit;
  const between=d.decisions.filter(x=>x.actor===actor&&x.epoch===epoch&&x.t>m.endTick&&x.t<until),intervening=between.filter(x=>care.includes(x.need)),paidCare=d.rows.filter(z=>z.actorId===actor&&z.t>m.endTick&&z.t<until&&z.row.kind==='completion'&&z.row.result.ok).map(receipt).filter(Boolean).filter(g=>intervening.some(x=>x.t===g.r.t&&same(x.action,g.c.row.request)));
  const earlierMotors=[...new Set([...own.map(x=>x.c.request.type),...good.map(x=>x.record.firstMotor)])];
  const candidates=d.menus.filter(x=>x.view.actor===actor&&x.t>m.endTick&&x.t<=until&&x.view.objects.some(o=>o.id===target&&cue(o)===cue(src)&&detail(o)===detail(src)&&dist(o.position,x.view.position)<=80));
  const afterCare=candidates.filter(x=>paidCare.some(g=>g.c.t<x.t));
  const motorChoices=afterCare.map(m=>({t:m.t,at:m.at,base:m.trace.choices[0],targetOptions:m.trace.choices.map((c,i)=>({index:i,...c})).filter(c=>c.action?.targetId===target&&earlierMotors.includes(c.action.type)),actual:m.actual,sequence:m.trace.sequence,freeHand:m.trace.freeHand})).filter(m=>m.targetOptions.length);
  findings.push({actor,target,t,at,arrivalTick:m.endTick,arrivalAt:m.end.elapsed,cue:cue(src),detail:detail(src),earlierCustody:[...new Set(own.map(z=>z.p.target))],earlierBodily:[...new Set(good.map(z=>z.record.sourceTarget))],earlierBodilyEvents:good.map(z=>({firstEvent:z.record.firstEvent,feedback:z.record.recognitionEvent,source:z.record.sourceTarget,needs:['hunger','thirst','energy'].filter(k=>z.record[k]==='easing')})),adverseBodily:adverse.length,paidCare:paidCare.map(g=>({t:g.c.t,motor:g.c.row.request.type,paid:g.c.row.result.durationSeconds})),firstOwnTargetChoice:first??null,reachableOptionalMenus:candidates.length,afterCareMenus:afterCare.length,priorMotorOffered: motorChoices});
 }
 const counts={reachableRoutes:allReached.length,novelSupportedRoutes:findings.length,ownPhysical:findings.filter(x=>x.earlierCustody.length).length,ownRelief:findings.filter(x=>x.earlierBodily.length&&!x.adverseBodily).length,withPaidCareBeforeFirstAttempt:findings.filter(x=>x.paidCare.length).length,withPaidCareAndNativePriorMotor:findings.filter(x=>x.priorMotorOffered.length).length};
 all.push({seed:d.site.ecologySeed,seconds:d.seconds,rawSha256:d.rawSha256,counts,findings});console.log(d.site.ecologySeed,counts);
}
fs.writeFileSync(out,JSON.stringify(all,null,2)+'\n');
