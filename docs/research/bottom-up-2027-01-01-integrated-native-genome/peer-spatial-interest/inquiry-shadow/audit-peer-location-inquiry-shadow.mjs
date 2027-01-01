import fs from 'node:fs';import a from 'node:assert/strict';import {assessPeerLocationInquiry} from './peer-location-inquiry.mjs';import {assessSpatialNovelty} from './spatial-novelty-arbitration.mjs';
const key=JSON.stringify,same=(a,b)=>key(a)===key(b);let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},out=[];
for(let i=3;i<process.argv.length;i+=2){
 const d=JSON.parse(fs.readFileSync(process.argv[i])),peer=JSON.parse(fs.readFileSync(process.argv[i+1])).out[0];eq(d.site.ecologySeed,peer.seed);eq(d.noveltyArm,peer.arm);eq(d.proofDiagnostics.length,0);
 const byMenu=new Map(),counts={},offers=[],inc=k=>counts[k]=(counts[k]??0)+1;
 for(const p of peer.opportunities){const k=key([p.actor,p.t]);if(!byMenu.has(k))byMenu.set(k,[]);byMenu.get(k).push(p);}
 for(const q of d.noveltyQueries){
  const peers=byMenu.get(key([q.actor,q.t]));if(!peers?.length)continue;
  const evidence=peers.map(p=>{eq(p.scope,q.scope);ok(p.cue.confirmedAt<q.v.at);const w=peer.records.find(r=>r.actor===p.actor&&r.session===p.scope.session&&r.epoch===p.scope.epoch&&r.scene===p.scope.scene&&r.peer===p.cue.peer&&r.cue.id===p.cue.id&&r.confirmedAt===p.cue.confirmedAt);ok(w);eq(w.cue.position,p.cue.position);return {...p.scope,...p.cue};});
  const z=assessPeerLocationInquiry(q.scope,q.v,evidence,(_,r)=>q.v.routes.find(x=>same(x,r))??null,(_,w)=>evidence.find(x=>same(x,w))??null);
  eq(z.authority,false);inc(z.reason);if(z.reason!=='eligible-peer-location-inquiry')continue;
  eq(assessSpatialNovelty(q.scope,q.v,(_,r)=>q.v.routes.find(x=>same(x,r))??null).reason,'no-new-route-outranks-ordinary-option');
  const m=d.menus.find(m=>m.view.actor===q.actor&&m.t===q.t);ok(m);eq(m.actualMatch,true);eq(m.actual,z.base.action);
  const req=d.rows.filter(r=>r.actorId===q.actor&&r.t===q.t&&r.row.kind==='request');eq(req.length,1);const rs=d.rows.filter(r=>r.actorId===q.actor&&same(r.row.token,req[0].row.token)),dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');ok(dis);if(dis.row.admitted)eq(dis.row.normalizedRequest,m.actual);if(end)eq(end.row.request,m.actual);
  offers.push({actor:q.actor,t:q.t,at:q.v.at,scope:q.scope,body:q.v.body,choice:z.choice,base:z.base,observation:z.observation,actual:m.actual,receipt:{admitted:dis.row.admitted,code:end?.row.result.code??null,duration:end?.row.result.durationSeconds??0,ok:end?.row.result.ok??false}});
 }
 out.push({seed:d.site.ecologySeed,arm:d.noveltyArm,counts,offers});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out,interpretation:'read-only peer visit near-tie hypothetical differences, actual incumbent receipts only; no selected social route or effect'},null,2)+'\n');console.log(JSON.stringify(out.map(r=>({seed:r.seed,arm:r.arm,counts:r.counts,offers:r.offers.length,first:r.offers[0]}))));
