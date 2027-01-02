// Diagnostic only: match an actual paid/refused motor to the actual late
// optional menu that the native agent saw. No alternative is executed here;
// a separate matched live experiment is required for a causal claim.
import fs from 'node:fs';import zlib from 'node:zlib';import {pathToFileURL} from 'node:url';import path from 'node:path';import {tentativeSocialAccessAlternative as choose} from './host/tentative-social-access-alternative.mjs';
const [out,tracePath,proofPath,work]=process.argv.slice(2),mod=f=>import(pathToFileURL(path.resolve(work,f))),{classifyTypedOutcome}=await mod('typed-outcome.mjs'),{bodyAllows,cue}=await mod('peer-cue.mjs'),{DISCOVERY_RULES}=await mod('source/src/discovery-config.js'),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),d=read(tracePath),proof=read(proofPath).lives[0],key=x=>JSON.stringify(x),menus=new Map(),body=new Map(d.menuBodies.map(x=>[key([x.actor,x.t]),x]));
for(const x of d.menus){const k=key([x.view.actor,x.t]);if(!menus.has(k))menus.set(k,[]);menus.get(k).push(x);}
const rows=[],counts={highOwnPeerRisk:0,highRefused:0,highWorked:0,nativeOptionalBase:0,possible:0},reasons={};
for(const p of proof.actors)for(const q of p.results){
 const pred=q.prediction;if(!pred.supported||!['peer-contact','recent-peer-contact'].includes(pred.context.kind)||pred.probability<.8)continue;
 counts.highOwnPeerRisk++;if(q.refused)counts.highRefused++;else counts.highWorked++;
 const k=key([q.actor,q.start]),bs=body.get(k),ms=menus.get(k)??[],m=ms.find(x=>x.actualMatch&&x.need==='understanding'&&x.trace.selected===0&&x.actual?.type===q.motor&&x.actual.targetId===q.target&&x.trace.choices[0]?.action?.type===q.motor&&x.trace.choices[0].action.targetId===q.target);
 if(!m||!bs)continue;counts.nativeOptionalBase++;
 const scope={...p.scope,scene:q.scene},earlier=[];
 for(const c of d.contacts.filter(c=>c.actorId===q.actor&&c.endTick<q.start&&c.request.type===q.motor)){
  const f=classifyTypedOutcome(q.actor,c);if(!f.ok||f.token.session!==scope.session||f.token.epoch!==scope.epoch||f.evidence.sourceBefore.scene!==scope.scene||c.completion.result.ok!==true)continue;
  earlier.push({...scope,target:f.request.targetId,verb:f.request.type,cue:cue(f.evidence.sourceBefore),ok:true,at:f.clock.endedAt,paid:f.clock.paidSeconds,event:f.eventId});
 }
 const args={at:m.at,tick:q.start,view:m.view,choices:m.trace.choices,sequence:m.trace.sequence,freeHand:m.trace.freeHand,bodySafe:bodyAllows(bs.body,bs.lifecycle),protectedRank:false,risk:{...scope,target:q.target,motor:q.motor,tick:q.start,prediction:pred},earlier,reach:DISCOVERY_RULES.reach};
 const z=choose(scope,args);reasons[z.reason]=(reasons[z.reason]??0)+1;if(z.index>0)counts.possible++;
 rows.push({scope,q,args,result:z});
}
const earlierDepletionGates=(d.socialResourceOffers??[]).filter(x=>x.result.reason==='eligible-tentative-social-alternative');
const accessGates=(d.socialAccessOffers??[]).filter(x=>x.result.reason==='eligible-learned-social-access-alternative');
const summary={seed:d.site.ecologySeed,counts,reasons,earlierDepletionGateCount:earlierDepletionGates.length,actualLiveAccessGateCount:accessGates.length,rows,earlierDepletionGates,accessGates};
fs.writeFileSync(out,zlib.gzipSync(JSON.stringify(summary),{level:9}));console.log(JSON.stringify({seed:summary.seed,counts,reasons,earlierDepletionGateCount:earlierDepletionGates.length,actualLiveAccessGateCount:accessGates.length}));
