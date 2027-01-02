import fs from 'node:fs';import a from 'node:assert/strict';import {observedSourceInquiry} from './observed-source-inquiry.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';
const proof=JSON.parse(fs.readFileSync(process.argv[3])),cue=x=>JSON.stringify([x.shape,x.color,x.texture]),all=[];let checks=0;
for(const file of process.argv.slice(4)){
 const d=JSON.parse(fs.readFileSync(file)),p=proof.lives.find(x=>x.seed===d.site.ecologySeed);a.ok(p);checks++;
 const scopes=d.heldGestureLive.map(x=>x.scope),observations=p.rows.map(r=>{const e=d.peerAppearanceObserved.find(x=>x.observer===r.observer&&x.peer===r.peer&&x.t===r.t&&x.target===r.target);a.ok(e);checks++;return {actor:e.observer,session:e.session,epoch:e.epoch,scene:e.scene,t:e.t,at:e.at,peer:e.peer,result:r.result};});
 const outcomes=[];
 for(const c of d.contacts){const p=classifyTypedOutcome(c.actorId,c);if(!p.ok||!['material-detached','custody-acquired'].includes(p.effect))continue;const o=c.start.objects.find(x=>x.id===c.request.targetId);if(!o)continue;outcomes.push({actor:c.actorId,session:c.begin.token.session,epoch:c.begin.token.epoch,scene:c.start.scene,at:c.end.elapsed,t:c.endTick,motor:c.request.type,cue:cue(o.appearance),effect:p.effect});}
 const counts={},rows=[];
 for(const v of d.menus){const b=d.menuBodies.find(x=>x.t===v.t&&x.actor===v.view.actor),s0=scopes.find(x=>x.actor===v.view.actor&&x.epoch===v.view.epoch);if(!b||!s0)continue;const s={...s0,scene:v.view.scene};const entry={...v,body:b.body,lifecycle:b.lifecycle};
 // A shadow only: preserve previously selected native choice. Because a
 // separate research optional priority might exist, require actual base
 // match in this archive, and do not assume a proposal is dispatchable.
 const protectedRank=!v.actualMatch||v.trace.selected!==0||v.need!=='understanding';
 const z=observedSourceInquiry(s,entry,observations,outcomes,d.decisions,protectedRank);counts[z.reason]=(counts[z.reason]??0)+1;if(z.reason==='eligible-tentative-source-inquiry'){a.ok(observations.some(o=>o.actor===s.actor&&o.t===z.witness&&o.t<v.t&&o.result.source===z.source));checks++;rows.push({actor:s.actor,t:v.t,at:v.at,result:z});}
 }
 const r={seed:d.site.ecologySeed,menus:d.menus.length,counts,eligible:rows.length,rows};all.push(r);console.log(JSON.stringify(r));
}
const total={checks,sites:all.length,menus:all.reduce((s,x)=>s+x.menus,0),eligible:all.reduce((s,x)=>s+x.eligible,0)};fs.writeFileSync(process.argv[2],JSON.stringify({total,lives:all},null,2)+'\n');console.log(JSON.stringify(total));
