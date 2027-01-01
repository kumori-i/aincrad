import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createConsolidatingBodyChain} from './consolidating-body-chain.mjs';
const key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),needs=['hunger','thirst','energy'];let checks=0;const out=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),forecasts=new Map(d.forecasts.map(f=>[key(f.token),f])),contacts=new Map(d.contacts.map(c=>[key(c.completion.token),c])),models=new Map(),reports=[],counts={},inc=(k,n=1)=>counts[k]=(counts[k]??0)+n;
 const rows=[...d.chainReceipts],liveLog=new Map((d.archiveChainQueries??[]).map(f=>[key(f.token),f]));let i=0;
 const get=s=>{const k=key([s.actor,s.session,s.epoch]);if(!models.has(k))models.set(k,createConsolidatingBodyChain(s.actor,s.session,s.epoch,(_,x)=>x));return models.get(k);};
 const match=(paths,path,need)=>paths.find(p=>p.outputCue===path.outputCue&&p.secondMotor===path.secondMotor)?.effects[need]?.reason??'insufficient-evidence';
 for(const q of d.chainQueries){
  while(i<rows.length&&rows[i].t<q.t){a.ok(get(rows[i].record).receive(rows[i].record));checks++;i++;}
  const f=forecasts.get(key(q.token));a.ok(f);eq(f.query.target,q.source);eq(f.query.motor,q.motor);eq(f.query.at,q.at);
  function eq(x,y){a.deepEqual(x,y);checks++;}
  const scope={actor:q.actorId,session:q.token.session,epoch:q.token.epoch,scene:q.scene},model=get(scope),x=model.expect({...scope,at:q.at,sourceTarget:q.source,sourceCue:f.query.cue,firstMotor:q.motor});
  a.deepEqual(x.baseline,q.expectation,'exact live recent chain expectation');checks++;inc('forecasts');if(d.archiveChainQueries){const live=liveLog.get(key(q.token));a.ok(live);a.deepEqual(live.expectation,x,'exact actual private archive forecast');a.deepEqual(live.query,{...scope,at:q.at,sourceTarget:q.source,sourceCue:f.query.cue,firstMotor:q.motor});checks+=3;}
  const c=contacts.get(key(q.token)),event=c?.completion?.eventId,actual=event?rows.filter(r=>r.t>q.t&&r.record.actor===scope.actor&&r.record.session===scope.session&&r.record.epoch===scope.epoch&&r.record.scene===scope.scene&&r.record.sourceTarget===q.source&&r.record.firstMotor===q.motor&&r.record.firstEvent===event).map(r=>r.record):[];
  if(model.stats().archived){inc('after-archive');}
  const added=[],veto=[];
  for(const p of x.consolidated.paths)for(const n of needs){
   const e=p.effects[n],old=match(x.baseline.paths,p,n);
   if(e.archivedSupports.length)inc('archive-support-channel');
   if(e.archivedHarms.length)inc('archive-harm-channel');
   if(e.reason==='conditional-relief'&&old!=='conditional-relief'){
    const confirmation=actual.filter(r=>r.outputCue===p.outputCue&&r.secondMotor===p.secondMotor&&r[n]==='easing'&&r.pain==='none'&&r.effect!=='discomfort');
    const adverse=actual.filter(r=>r.outputCue===p.outputCue&&r.secondMotor===p.secondMotor&&(r.pain!=='none'||r.effect==='discomfort'));
    const unchanged=actual.filter(r=>r.outputCue===p.outputCue&&r.secondMotor===p.secondMotor&&r[n]==='unchanged'&&r.pain==='none'&&r.effect!=='discomfort');
    added.push({need:n,path:p.outputCue,motor:p.secondMotor,old,supports:e.supports,archivedSupports:e.archivedSupports,confirmed:confirmation.map(r=>({event:r.recognitionEvent,at:r.recognizedAt})),adverse:adverse.map(r=>r.recognitionEvent),unchanged:unchanged.map(r=>r.recognitionEvent)});
    inc('added-channel');if(confirmation.length)inc('added-confirmed-channel');if(adverse.length)inc('added-adverse-channel');if(!confirmation.length&&!adverse.length&&!unchanged.length)inc('added-unresolved-channel');
   }
   if(old==='conditional-relief'&&e.reason!=='conditional-relief'){veto.push({need:n,path:p.outputCue,reason:e.reason,archivedHarms:e.archivedHarms});inc('archive-veto-channel');}
  }
  if(added.length||veto.length)reports.push({actor:q.actorId,t:q.t,at:q.at,source:q.source,motor:q.motor,added,veto,actualRecords:actual.map(r=>({event:r.recognitionEvent,effect:r.effect,at:r.recognizedAt,outputCue:r.outputCue,hunger:r.hunger,energy:r.energy,thirst:r.thirst}))});
 }
 while(i<rows.length){a.ok(get(rows[i].record).receive(rows[i].record));checks++;i++;}
 const stats={};for(const [k,m] of models){const [actor,session,epoch]=JSON.parse(k),native=d.chainStats[actor];if(native&&native.records.every(r=>r.session===session&&r.epoch===epoch)){a.deepEqual(m.inspect(),native.records,'exact final recent chains');checks++;}const old=m.inspectArchive();if(d.bodyArchiveStats&&native&&native.records.every(r=>r.session===session&&r.epoch===epoch)){a.deepEqual(d.bodyArchiveStats[actor],{stats:m.stats(),archive:old,recent:m.inspect()},'exact final live body archive');checks++;}stats[k]={...m.stats(),archiveHash:hash(old),oldestArchivedTime:old.length?Math.min(...old.map(x=>x[7])):null};}
 if(d.archiveChainQueries){a.equal(d.archiveChainQueries.length,counts.forecasts);checks++;}const r={seed:d.site.ecologySeed,seconds:d.seconds,actualLive:d.archiveChainQueries!==undefined,counts,stats,reports,authority:false};out.push(r);console.log(JSON.stringify({seed:r.seed,counts:r.counts,stats:r.stats,changedQueries:r.reports.length}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,out,authority:false},null,2)+'\n');
