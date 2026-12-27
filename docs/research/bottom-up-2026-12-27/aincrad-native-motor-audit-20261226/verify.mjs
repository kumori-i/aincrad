import a from 'node:assert/strict';import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p)),norm=o=>JSON.parse(JSON.stringify(o,(k,v)=>k==='worldId'?'<world>':v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const close=(a1,b,tol=1e-7)=>a.ok(Math.abs(a1-b)<tol,`${a1} vs ${b}`);
const summary=[];let checks=0;
function check(name,fn){fn();checks++;console.log('PASS',name);}
for(const [i,mode] of [[2,'active'],[2,'shadow'],[4,'active'],[4,'shadow'],[0,'active']]){
 const j=read(mode+'-'+i+'.json'),old=read('../aincrad-native-route-active-20261226/'+mode+'-'+i+'.json');
 check(i+' '+mode+' exact prior action and actor state',()=>{for(const k of Object.keys(old))a.deepEqual(norm(j[k]),norm(old[k]));});
 const traces=j.motorAudit.filter(x=>x.kind==='move-finished');
 check(i+' '+mode+' exact native receipt linkage and paid-window arithmetic',()=>{
  for(const m of traces){
   const c=j.rows.find(x=>x.actorId===m.actor&&x.row.kind==='completion'&&x.row.eventId===m.eventId);
   a.ok(c);a.deepEqual(c.row.request,m.request);a.equal(c.row.end.at,m.at);a.deepEqual(c.row.end.position,m.finish);a.equal(c.row.result.code,m.result.code);a.equal(c.row.result.durationSeconds,m.result.durationSeconds);
   if(!m.track)continue;
   const ws=m.track.waypoints; a.ok(ws.length>0);for(let k=0;k<ws.length;k++){const w=ws[k];a.ok(Number.isFinite(w.paid)&&w.paid>=0&&w.paid<=w.wall+1e-7);a.ok(w.steps>0);close(w.netToward,dist(w.origin,w.target)-dist(w.finish,w.target));a.ok(w.minDistance<=dist(w.finish,w.target)+1e-7);a.ok(w.maxDistance>=dist(w.finish,w.target)-1e-7);if(k)a.ok(w.index>ws[k-1].index);}
   close(ws.reduce((n,w)=>n+w.gross,0),m.result.distance??0);
  }
 });
 const events=j.motorAudit.filter(x=>x.kind==='timeout-evaluated'),accepted=j.motorAudit.filter(x=>x.kind==='timeout-entry-retained'),offered=j.motorAudit.filter(x=>x.kind==='timeout-block-offered');
 check(i+' '+mode+' native timeout admission and expiry evidence',()=>{
  for(const x of events){const m=traces.find(m=>m.actor===x.actor&&m.eventId===x.eventId);a.ok(m&&m.result.code==='ACTION_TIMEOUT');const saved=accepted.find(y=>y.actor===x.actor&&y.eventId===x.eventId);a.equal(!!saved,x.reasons.length===0);
   if(x.window){const w=m.track?.waypoints.find(w=>w.index===x.window.index);a.ok(w);close(w.paid,x.window.paid);a.deepEqual(w.target,x.window.target);}
  }
  for(const x of offered){for(const key of x.keys){const latest=accepted.filter(y=>y.actor===x.actor&&y.key===key&&y.at<=x.at).at(-1);a.ok(latest&&latest.entries.length===2);}}
 });
 const gate=j.gate;const chosenMove=gate?j.moves.find(m=>m.entry.t===gate.entry.t&&m.entry.view.actor===gate.entry.view.actor):null;
 const target=chosenMove?.completion?traces.find(m=>m.actor===gate.entry.view.actor&&m.eventId===chosenMove.completion.eventId):null;
 const gateTimeout=target?events.find(x=>x.actor===target.actor&&x.eventId===target.eventId):null;
 const reasons={};for(const x of events)for(const reason of x.reasons)reasons[reason]=(reasons[reason]??0)+1;
 summary.push({i,mode,counts:{moves:traces.length,timeouts:events.length,accepted:accepted.length,pairs:accepted.filter(x=>x.entries.length===2).length,blockQueries:offered.length},reasons,gate:target?{actor:target.actor,at:gate.entry.at,eventId:target.eventId,code:target.result.code,actualDistance:target.result.distance,qualitative:target.result.movement,source:chosenMove.choice.origin.objectId,waypoints:target.track?.waypoints,timeout:gateTimeout??null}:null,retained:accepted,expired:j.motorAudit.filter(x=>x.kind==='timeout-entry-expired'||x.kind==='timeout-entry-cleared-by-success')});
}
fs.writeFileSync('summary.json',JSON.stringify({checks,summary},null,2)+'\n');
for(const s of summary)console.log(JSON.stringify({i:s.i,mode:s.mode,counts:s.counts,reasons:s.reasons,gate:s.gate}));
