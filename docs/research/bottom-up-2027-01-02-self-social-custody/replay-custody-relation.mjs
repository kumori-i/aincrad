import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {createNativeCustodyRelationPort,attestPhysicalDelta} from './host/native-custody-relation-port.mjs';
const [out,...paths]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),key=x=>JSON.stringify(x),all=[];
const score=xs=>({n:xs.length,brierBase:xs.reduce((s,x)=>s+x.base.probabilities.reduce((t,p,i)=>t+(p-Number(i-1===x.audit.delta))**2,0),0),brierRelation:xs.reduce((s,x)=>s+x.probabilities.reduce((t,p,i)=>t+(p-Number(i-1===x.audit.delta))**2,0),0),supported:xs.filter(x=>x.supported).length,correctSupported:xs.filter(x=>x.supported&&x.delta===x.audit.delta).length,high:xs.filter(x=>x.supported&&Math.max(...x.probabilities)>=.8).length,highCorrect:xs.filter(x=>x.supported&&Math.max(...x.probabilities)>=.8&&x.delta===x.audit.delta).length});
for(const file of paths){
 const d=read(file);a.ok(d.selfCustodyFrames?.length);const ports=new Map(),ids=new Map(),snapshots=new Map(),streams=new Map(),frames=new Map(),ticks=new Set(),groups=new Map();
 const add=(m,k,x)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(x);ticks.add(k);};
 for(const x of d.goalSnapshots)add(snapshots,x.t,x);
 for(const x of d.rows){add(streams,x.t,x);if(x.row.token){const k=key(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}}
 for(const f of d.selfCustodyFrames)add(frames,f.t,f);
 for(const f of d.selfCustodyFrames){if(ids.has(f.actor))continue;const r=d.rows.find(x=>x.actorId===f.actor&&x.row.token?.epoch===f.epoch);if(!r)continue;const s={actor:f.actor,session:r.row.token.session,epoch:f.epoch},k=key(s);ports.set(k,createNativeCustodyRelationPort(s));ids.set(f.actor,k);}
 for(const t of [...ticks].sort((a,b)=>a-b)){
  for(const {actorId,row} of streams.get(t)??[]){if(!row.token)continue;a.equal(actorId,row.token.actor);const s={actor:actorId,session:row.token.session,epoch:row.token.epoch},k=key(s);if(!ports.has(k)){ports.set(k,createNativeCustodyRelationPort(s));ids.set(actorId,k);}ports.get(k).capture(t,row,snapshots.get(t)??[]);}
  for(const f of frames.get(t)??[])ports.get(ids.get(f.actor))?.frame(f);
 }
 const reports=[...ports.values()].map(x=>x.finish());
 // Freeze private predictions before opening actual peer terminal receipts.
 const privateProof=structuredClone(reports);
 const live=d.custodyRelationLive??[];
 for(const r of privateProof)if(live.length){const l=live.find(x=>key(x.scope)===key(r.scope));a.ok(l);a.deepEqual(l,r);}
 for(const r of reports){
  for(const q of r.queries){
   const o=q.observation,cs=d.rows.filter(x=>x.actorId===o.subject&&x.row.kind==='completion'&&x.row.request?.targetId===o.target&&x.t>o.begin&&x.t<=o.end&&x.row.end.scene===o.scene);
   const evidence=[];
   for(const c of cs){const g=groups.get(key(c.row.token)),req=g?.find(x=>x.row.kind==='request'),dis=g?.find(x=>x.row.kind==='dispatch-return');if(!req||!dis)continue;const before=(snapshots.get(req.t)??[]).filter(x=>x.actor===o.subject&&x.phase==='decision'&&sameAction(x.action,c.row.request)&&x.at===req.row.start.at),after=(snapshots.get(c.t)??[]).filter(x=>x.actor===o.subject&&x.phase==='completion'&&x.receipt?.eventId===c.row.eventId&&key(x.receipt.token)===key(c.row.token));
    if(before.length!==1||after.length!==1)continue;
    const receipt=attestPhysicalDelta({actor:o.subject,session:c.row.token.session,epoch:c.row.token.epoch,scene:o.scene},req,dis,c,before[0],after[0]);if(receipt)evidence.push({...receipt,code:c.row.result.code,motor:c.row.request.type,token:c.row.token});
   }
   q.audit=evidence.length===1?{matched:true,...evidence[0]}:{matched:false,qualifying:evidence.length};
   q.observerEarlierOwnContact=d.decisions.some(x=>x.actor===o.actor&&x.epoch===o.epoch&&x.t<o.begin&&x.action?.targetId===o.target)||d.rows.some(x=>x.actorId===o.actor&&x.row.kind==='completion'&&x.row.request?.targetId===o.target&&x.t<o.begin&&x.row.end?.epoch===o.epoch);
  }
 }
 function sameAction(a,b){return key(a)===key(b);}
 const qs=reports.flatMap(r=>r.queries.filter(q=>q.audit.matched)),qualified=qs.filter(q=>q.supported),beforeOwn=qualified.filter(q=>!q.observerEarlierOwnContact),stats={verified:score(qs),supported:score(qualified),beforeOwn:score(beforeOwn),training:reports.reduce((n,r)=>n+r.training.length,0),perActor:reports.map(r=>({actor:r.scope.actor,training:r.training.length,trainingRelations:Object.fromEntries([...new Set(r.training.map(x=>x.record.relation))].map(k=>[k,r.training.filter(x=>x.record.relation===k).length])),queries:r.queries.length,matched:r.queries.filter(q=>q.audit.matched).length,supported:r.queries.filter(q=>q.audit.matched&&q.supported).length,excluded:r.excluded})),liveExact:live.length?privateProof.reduce((n,r)=>n+r.frameCount+r.training.length+r.queries.length,0):0};
 all.push({seed:d.site.ecologySeed,seconds:d.seconds,rawSha256:d.rawSha256,reports,stats});console.log(JSON.stringify({seed:d.site.ecologySeed,stats}));
}
fs.writeFileSync(out,zlib.gzipSync(JSON.stringify({lives:all}),{level:9}));
