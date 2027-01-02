import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {createNativeSocialAccessPort} from './host/native-social-access-port.mjs';
const [out,...paths]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),results=[];
for(const path of paths){
 const tr=read(path),ports=new Map(),ids=new Map(),decisions=new Map(),frames=new Map(),streams=new Map(),ticks=new Set();
 const add=(m,k,x)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(x);ticks.add(k);};
 for(const d of tr.decisions)add(decisions,d.t,d);
 for(const r of tr.rows)add(streams,r.t,r);
 for(const f of tr.frames)add(frames,f.t,f);
 const pose=new Map(tr.heldHandlingFrames.map(p=>[JSON.stringify([p.t,p.actor]),p]));
 // Capture is installed at birth; the first token identifies the same
 // bookkeeping session even if the first native request occurs later.
 for(const f of tr.frames){if(ids.has(f.actor))continue;const first=tr.rows.find(x=>x.actorId===f.actor&&x.row.token?.epoch===f.epoch);if(!first)continue;const s={actor:f.actor,session:first.row.token.session,epoch:f.epoch},k=JSON.stringify(s);ports.set(k,createNativeSocialAccessPort(s));ids.set(f.actor,k);}

 for(const t of [...ticks].sort((x,y)=>x-y)){
  for(const {actorId,row} of streams.get(t)??[]){if(!row.token)continue;a.equal(row.token.actor,actorId);const s={actor:actorId,session:row.token.session,epoch:row.token.epoch},k=JSON.stringify(s);
   if(!ports.has(k)){ports.set(k,createNativeSocialAccessPort(s));ids.set(actorId,k);}
   ports.get(k).capture(t,row,decisions.get(t)??[]);
  }
  // Same-tick frame is captured AFTER decisions and never leaks into the
  // request. All later learned records also require strict earlier end.
  for(const f of frames.get(t)??[]){const p=pose.get(JSON.stringify([f.t,f.actor])),port=ports.get(ids.get(f.actor));if(port&&p)port.frame(f,p);}
 }
 const actors=[...ports.values()].map(p=>p.finish()),total={attempts:0,receipts:0,contexts:{},codes:{},brier:{base:0,context:0},supported:{n:0,base:0,context:0,high:0,highRefused:0},distinctTargets:0};
 for(const r of actors){total.attempts+=r.attempts.length;total.receipts+=r.results.length;total.distinctTargets+=new Set(r.results.map(x=>x.target)).size;
  for(const q of r.results){const k=q.context.kind,c=total.contexts[k]??={n:0,refused:0,targets:new Set(),supported:0,correctHigh:0,high:0};c.n++;c.refused+=+q.refused;c.targets.add(q.target);const pred=q.prediction,y=+q.refused,b=(pred.base.probability-y)**2,v=(pred.probability-y)**2;total.codes[q.audit.code]=(total.codes[q.audit.code]??0)+1;total.brier.base+=b;total.brier.context+=v;
   if(pred.supported){a.ok(pred.local.distinct>=3);a.ok(pred.local.examples.every(x=>x.target!==q.target));c.supported++;total.supported.n++;total.supported.base+=b;total.supported.context+=v;if(pred.probability>=.8){c.high++;c.correctHigh+=y;total.supported.high++;total.supported.highRefused+=y;}}
  }
 }
 for(const c of Object.values(total.contexts))c.targets=c.targets.size;
 const v={seed:tr.site.ecologySeed,seconds:tr.seconds,rawSha256:tr.rawSha256,total,actors};results.push(v);console.log(JSON.stringify({seed:v.seed,seconds:v.seconds,total}));
}
fs.writeFileSync(out,zlib.gzipSync(JSON.stringify({lives:results}),{level:9}));
