// Read-only screen of actual optional menus; cannot count a potential menu
// as a behavior change. Actual peer labels are not used for selection.
import fs from 'node:fs';import zlib from 'node:zlib';import path from 'node:path';import {pathToFileURL} from 'node:url';import {tentativeObservedCustodyInquiry as choose} from './host/tentative-observed-custody-inquiry.mjs';
const [out,tracePath,proofPath,work]=process.argv.slice(2),mod=f=>import(pathToFileURL(path.resolve(work,f))),{classifyTypedOutcome}=await mod('typed-outcome.mjs'),{bodyAllows,cue}=await mod('peer-cue.mjs'),{DISCOVERY_RULES}=await mod('source/src/discovery-config.js'),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),d=read(tracePath),proof=read(proofPath).lives[0],key=x=>JSON.stringify(x),body=new Map(d.menuBodies.map(x=>[key([x.actor,x.t]),x])),report=[],reasons={};
let relevantMenus=0,matchingBase=0,qualified=0,priorSupportedReleases=0;
for(const r of proof.reports)priorSupportedReleases+=r.queries.filter(q=>q.supported&&q.delta===-1&&q.probabilities[0]>=.75&&q.probabilities[0]>q.base.probabilities[0]).length;
for(const m of d.menus){
 if(!m.view||!m.trace?.choices?.length)continue;
 const r=proof.reports.find(x=>x.scope.actor===m.view.actor&&x.scope.epoch===m.view.epoch);if(!r)continue;
 const s={...r.scope,scene:m.view.scene},obs=r.queries.filter(q=>q.observation.scene===s.scene&&q.observation.end<m.t&&m.t-q.observation.end<=3600);
 if(!obs.some(q=>q.supported&&q.delta===-1&&q.probabilities[0]>=.75&&m.trace.choices.some(c=>c.action?.targetId===q.observation.target)))continue;
 relevantMenus++;
 const bs=body.get(key([m.view.actor,m.t]));if(!bs||!m.actualMatch||m.need!=='understanding'||m.trace.selected!==0||key(m.actual)!==key(m.trace.choices[0].action))continue;matchingBase++;
 const motor=m.trace.choices[0]?.action?.type,earlier=[];
 for(const c of d.contacts.filter(c=>c.actorId===s.actor&&c.endTick<m.t&&c.request.type===motor)){
  const v=classifyTypedOutcome(s.actor,c);
  if(!v.ok||v.token.session!==s.session||v.token.epoch!==s.epoch||v.evidence.sourceBefore.scene!==s.scene||c.completion.result.ok!==true||c.completion.result.code!=='object_held'||c.completion.result.materialId!==v.request.targetId)continue;
  earlier.push({...s,target:v.request.targetId,motor:v.request.type,cue:cue(v.evidence.sourceBefore),delta:1,ok:true,at:v.clock.endedAt,paid:v.clock.paidSeconds,event:v.eventId});
 }
 const previousTargets=[...new Set(d.decisions.filter(x=>x.actor===s.actor&&x.epoch===s.epoch&&x.t<m.t&&x.action?.targetId).map(x=>x.action.targetId))];
 const args={at:m.at,tick:m.t,view:m.view,choices:m.trace.choices,sequence:m.trace.sequence,freeHand:m.trace.freeHand,bodySafe:bodyAllows(bs.body,bs.lifecycle),protectedRank:false,observations:obs.map(({audit,observerEarlierOwnContact,...q})=>q),earlier,previousTargets,reach:DISCOVERY_RULES.reach};
 const z=choose(s,args);reasons[z.reason]=(reasons[z.reason]??0)+1;if(z.index>0)qualified++;
 report.push({s,at:m.at,t:m.t,args,z,actual:m.actual});
}
const summary={seed:d.site.ecologySeed,priorSupportedReleases,relevantMenus,matchingBase,qualified,reasons,report};
fs.writeFileSync(out,zlib.gzipSync(JSON.stringify(summary),{level:9}));console.log(JSON.stringify({...summary,report:undefined}));
