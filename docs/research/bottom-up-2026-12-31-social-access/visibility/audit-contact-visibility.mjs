import fs from 'node:fs';import a from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const out={sites:[],checks:0};
for(const i of [0,1]){
 const j=read('../native-agency-fresh/shadow/unified-unified-shadow-'+i+'.json'),counts={},examples=[];
 const fsByActor=Object.groupBy(j.frames,f=>f.actor);
 for(const c of j.contacts){
  if(!['grasp','pull','strike'].includes(c.request.type)||!c.dispatch.admitted||c.dispatch.threw||!(c.completion.result.durationSeconds>0)||c.liveEvent?.details?.result?.handling?.activeActionSeconds!==c.completion.result.durationSeconds||c.liveExperiment?.actionId!==c.completion.eventId)continue;
  const o=c.start.objects.find(o=>o.id===c.request.targetId),d=o?dist(c.start.position,o.position):null,group=d===null?'missing-start-target':d<=1e-6?'coincident':d<=80?'within-reach':'outside-reach';
  inc(counts,group+':contacts');
  const records=Object.values(fsByActor).flatMap(xs=>xs.filter(f=>f.actor!==c.actorId&&f.t>c.t&&f.t<c.endTick&&f.scene===c.start.scene&&f.awake&&f.peer?.id===c.actorId));
  for(const f of records){a(f.peerMotor?.visibility);out.checks++;inc(counts,group+':'+f.peerMotor.visibility);}
  if(group==='coincident'&&records.length)examples.push({actor:c.actorId,t:c.t,end:c.endTick,target:c.request.targetId,position:c.start.position,count:records.length,pose:records.filter(f=>f.peerMotor.visibility==='pose').length,unknown:records.filter(f=>f.peerMotor.visibility==='unknown').length});
 }
 out.sites.push({i,counts,examples});
}
fs.writeFileSync('contact-visibility-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks:out.checks,sites:out.sites.map(s=>({i:s.i,counts:s.counts,examples:s.examples.length}))},null,2));
