import fs from 'node:fs';import a from 'node:assert/strict';import {bodyAllows,cue} from './peer-cue.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {observedAffordanceInquiry} from './observed-affordance-inquiry.mjs';
const proof=JSON.parse(fs.readFileSync(process.argv[3])),all=[];let checks=0;const ok=v=>{a.ok(v);checks++;};
for(const file of process.argv.slice(4)){
 const d=JSON.parse(fs.readFileSync(file)),p=proof.lives.find(x=>x.site===d.site.ecologySeed);ok(p);
 const scopes=d.heldGestureLive.map(x=>x.scope),menuMap=new Map(d.menus.map(x=>[x.view.actor+':'+x.t,x])),contacts=new Map(d.contacts.map(x=>[x.actorId+':'+x.t,x])),own=[],positive=[];
 for(const q of d.decisions){if(!q.action?.targetId)continue;const s0=scopes.find(x=>x.actor===q.actor&&x.epoch===q.epoch),m=menuMap.get(q.actor+':'+q.t),c=contacts.get(q.actor+':'+q.t);if(!s0)continue;const scene=m?.view.scene??c?.start.scene??d.frames.findLast(f=>f.actor===q.actor&&f.epoch===q.epoch&&f.t<=q.t)?.scene;if(!scene)continue;const object=(m?.view.objects??c?.start.objects??[]).find(x=>x.id===q.action.targetId);own.push({...s0,scene,at:q.at,target:q.action.targetId,motor:q.action.type,cue:cue(object)});}
 for(const c of d.contacts){const x=classifyTypedOutcome(c.actorId,c);if(!x.ok||!['custody-acquired','material-detached'].includes(x.effect))continue;const o=c.start.objects.find(x=>x.id===c.request.targetId);if(o)positive.push({actor:c.actorId,session:c.begin.token.session,epoch:c.begin.token.epoch,scene:c.start.scene,at:c.end.elapsed,step:c.request.type,cue:cue(o)});}
 for(const x of d.chainReceipts){const r=x.record;if(r.effect==='sustained'&&r.pain==='none'&&(r.hunger==='easing'||r.energy==='easing'||r.thirst==='easing'))positive.push({actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene,at:r.recognizedAt,step:r.secondMotor,cue:r.outputCue});}
 const ws=p.results.flatMap(r=>r.example?[r.example]:[]),counts={},rows=[];
 for(const m of d.menus){const b=d.menuBodies.find(x=>x.actor===m.view.actor&&x.t===m.t),s0=scopes.find(x=>x.actor===m.view.actor&&x.epoch===m.view.epoch);if(!b||!s0)continue;
  const s={...s0,scene:m.view.scene},options=m.trace.choices.map((c,i)=>{const o=m.view.objects.find(o=>o.id===c.action?.targetId);return {target:c.action?.targetId??null,cue:cue(o),motor:c.action?.type,score:c.score,held:m.view.inventory.includes(c.action?.targetId),admissible:i!==m.trace.sequence&&i!==m.trace.freeHand};});
  const base=options[0],knownBase=positive.some(x=>x.actor===s.actor&&x.session===s.session&&x.epoch===s.epoch&&x.scene===s.scene&&x.at<m.at&&x.step===base?.motor&&x.cue===base?.cue);
  const input={at:m.at,bodySafe:bodyAllows(b.body,b.lifecycle),protectedRank:!m.actualMatch||m.trace.selected!==0||m.need!=='understanding'||m.trace.sequence===0||m.trace.freeHand===0,knownBase,options,observations:ws,ownAttempts:own};
  const z=observedAffordanceInquiry(s,input);counts[z.reason]=(counts[z.reason]??0)+1;if(z.reason==='eligible-tentative-observed-affordance'){ok(m.trace.choices[z.index].action.targetId===z.target&&m.trace.choices[z.index].action.type===z.motor);rows.push({actor:s.actor,t:m.t,at:m.at,result:z,base:m.trace.choices[0].action});}
 }
 const r={seed:d.site.ecologySeed,menus:d.menus.length,observations:ws.length,counts,eligible:rows.length,rows};all.push(r);console.log(JSON.stringify(r));
}
const total={checks,sites:all.length,menus:all.reduce((s,x)=>s+x.menus,0),eligible:all.reduce((s,x)=>s+x.eligible,0)};fs.writeFileSync(process.argv[2],JSON.stringify({total,lives:all},null,2)+'\n');console.log(JSON.stringify(total));
