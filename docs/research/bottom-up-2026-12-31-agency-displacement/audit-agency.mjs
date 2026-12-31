import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createAgencyDisplacement} from './agency-displacement.mjs';import {createOzarkWorldGeometry} from '../native-long-life/source/src/ozark-world-geometry.js';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),movement=new Set(['move','swim','climb']),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const paths=[
 ...['unified-active','unified-shadow'].map(mode=>({cohort:'long-site0',mode,path:'../native-long-life/unified-'+mode+'-0.json',seconds:1920})),
 ...['unified-active','unified-shadow'].map(mode=>({cohort:'enriched-site1',mode,path:'../native-opportunity-enriched/unified-'+mode+'-1.json',seconds:960})),
 ...[0,1].map(i=>({cohort:'sparse-site'+i,mode:'unified-shadow',path:'../native-unified/unified-unified-shadow-'+i+'.json',seconds:960}))
];let checks=0;const runs=[],g=createOzarkWorldGeometry();
for(const p of paths){
 const j=read(p.path);a.equal(j.seconds,p.seconds);a.equal(j.proofDiagnostics.length,0);checks+=2;const actors=[];
 for(const actor of ['mira','aster']){
  const frames=j.frames.filter(f=>f.actor===actor),decisions=j.decisions.filter(d=>d.actor===actor),rows=j.rows.filter(r=>r.actorId===actor).map((r,i)=>({...r,i}));
  const groups=[...new Set(frames.map(f=>JSON.stringify([f.epoch,f.scene])))];const counters={},episodes=[],maskedOnsets=[];
  for(const key of groups){
   const [epoch,scene]=JSON.parse(key),fs0=frames.filter(f=>f.epoch===epoch&&f.scene===scene).sort((a,b)=>a.t-b.t),ownRows=rows.filter(x=>x.row.token?.epoch===epoch),sessions=[...new Set(ownRows.map(x=>x.row.token.session))];
   // Refuse any ambiguous recorded capture identity rather than combine lives.
   if(sessions.length!==1){inc(counters,'ambiguous-capture-group');continue}
   const events=ownRows.map(x=>({t:x.t,row:x.row,order:x.i})).concat(decisions.filter(d=>d.epoch===epoch&&movement.has(d.action.type)).map((d,i)=>({t:d.t,decision:d,order:-100000+i}))).sort((a,b)=>a.t-b.t||a.order-b.order);
   const model=createAgencyDisplacement(actor,epoch,scene),intentMasked=createAgencyDisplacement(actor,epoch,scene),positionMasked=createAgencyDisplacement(actor,epoch,scene),allIntent=createAgencyDisplacement(actor,epoch,scene);
   let ei=0,last=null,active=new Set(),observations=new Map(),onsets=[];
   for(const f of fs0){
    let intent=active.size>0;
    while(ei<events.length&&events[ei].t<=f.t){
     let e=events[ei++];if(e.decision){if(!last||e.t>last.t)intent=true;continue}
     const r=e.row,token=JSON.stringify(r.token);
     if(r.kind==='dispatch-return'&&movement.has(r.normalizedRequest?.type)){if(!last||e.t>last.t)intent=true;if(r.admitted&&!r.threw)active.add(token);}
     if(['completion','censored'].includes(r.kind)&&active.has(token)){if(!last||e.t>last.t)intent=true;active.delete(token)}
    }
    const o={actor,epoch,scene,t:f.t,position:f.position,awake:f.awake,locomotorIntent:intent};observations.set(f.t,o);
    const z=model.ingest(o);inc(counters,z.reason);
    const masked=intentMasked.ingest({...o,locomotorIntent:false});
    if(masked.reason==='unexpected-displacement'){const e=masked.event,within=[...observations.values()].filter(x=>x.t>=e.begin&&x.t<=e.observedAt);const realCommand=within.some(x=>x.locomotorIntent);inc(counters,'intent-masked-signal');if(realCommand)inc(counters,'intent-masked-overlap-real-command');maskedOnsets.push({t:e.observedAt,realCommand});}
    a.notEqual(positionMasked.ingest({...o,position:{x:0,y:0}}).reason,'unexpected-displacement');a.notEqual(allIntent.ingest({...o,locomotorIntent:true}).reason,'unexpected-displacement');checks+=2;
    if(z.reason==='unexpected-displacement'){
     const e=z.event,within=[...observations.values()].filter(x=>x.t>=e.begin&&x.t<=e.observedAt);
     a(within.length>=5&&within.every(x=>x.awake&&!x.locomotorIntent&&x.actor===actor&&x.epoch===epoch));a(within.every((x,i)=>i===0||x.t-within[i-1].t===15));checks+=2;
     let offlineGround='unknown';try{offlineGround=g.classify(e.detectedPosition.x,e.detectedPosition.y).reason}catch{}
     onsets.push({...e,offlineGround,windowHash:hash(within)});
    }
    last=f;
   }
   model.close();intentMasked.close();positionMasked.close();allIntent.close();
   const retained=model.inspect(),byId=new Map(retained.map(r=>[r.id,r]));
   for(const o of onsets){
    const r=byId.get(o.id);
    if(r){a(r.end>=o.observedAt&&r.net>=0);checks++;const within=decisions.filter(d=>d.epoch===epoch&&d.t>=r.begin&&d.t<=r.end);const actions={};for(const d of within)inc(actions,d.action.type);episodes.push({...o,...r,actions});}
    else episodes.push({...o,retention:'evicted-after-bounded-memory'});
   }
  }
  actors.push({actor,counters,episodes,maskedOnsets});
 }
 runs.push({cohort:p.cohort,mode:p.mode,seconds:p.seconds,actors});
}
const out={checks,runs};fs.writeFileSync('agency-results.json',JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify({checks,runs:runs.map(r=>({cohort:r.cohort,mode:r.mode,actors:r.actors.map(a=>({actor:a.actor,counters:a.counters,episodes:a.episodes.length,maxNet:Math.max(0,...a.episodes.map(e=>e.net??e.initialNet)),first:a.episodes[0]??null}))}))},null,2));
