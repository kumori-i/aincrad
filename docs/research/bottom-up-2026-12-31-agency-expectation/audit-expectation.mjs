import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createAgencyExpectation} from './agency-expectation.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),movement=new Set(['move','swim','climb']),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,dims=['wetness','thermal','stamina','fatigue'];
const paths=[
 ...['unified-active','unified-shadow'].map(mode=>({cohort:'long-site0',mode,path:'../native-long-life/unified-'+mode+'-0.json',seconds:1920})),
 ...['unified-active','unified-shadow'].map(mode=>({cohort:'enriched-site1',mode,path:'../native-opportunity-enriched/unified-'+mode+'-1.json',seconds:960})),
 ...[0,1].map(i=>({cohort:'sparse-site'+i,mode:'unified-shadow',path:'../native-unified/unified-unified-shadow-'+i+'.json',seconds:960}))
];let checks=0;const runs=[];
const loss=(p,y)=>-Math.log(y?p:1-p);
for(const p of paths){
 const j=read(p.path);a.equal(j.seconds,p.seconds);a.equal(j.proofDiagnostics.length,0);checks+=2;const actors=[];
 for(const actor of ['mira','aster']){
  const frames=j.frames.filter(f=>f.actor===actor),decisions=j.decisions.filter(d=>d.actor===actor),rows=j.rows.filter(r=>r.actorId===actor).map((r,i)=>({...r,i}));
  const groups=[...new Set(frames.map(f=>JSON.stringify([f.epoch,f.scene])))],stats={},episodes=[],contexts=new Set();
  for(const key of groups){
   const [epoch,scene]=JSON.parse(key),fs0=frames.filter(f=>f.epoch===epoch&&f.scene===scene).sort((a,b)=>a.t-b.t),ownRows=rows.filter(x=>x.row.token?.epoch===epoch),sessions=[...new Set(ownRows.map(x=>x.row.token.session))];
   if(sessions.length!==1){inc(stats,'ambiguous-capture');continue;}
   const scope={actor,session:sessions[0],epoch,scene},model=createAgencyExpectation(scope,dims,(_,r)=>r);
   const events=ownRows.map(x=>({t:x.t,row:x.row,order:x.i})).concat(decisions.filter(d=>d.epoch===epoch&&movement.has(d.action.type)).map((d,i)=>({t:d.t,decision:d,order:-100000+i}))).sort((a,b)=>a.t-b.t||a.order-b.order);
   const bodies=j.bodySamples.filter(x=>x.actor===actor&&x.epoch===epoch).sort((a,b)=>a.t-b.t);let ei=0,bi=0,body=null,last=null,active=new Set(),w=null,period=false;
   function cancel(){if(w)inc(stats,'short-censored-window');w=null;}
   for(const f of fs0){
    let intent=active.size>0;
    while(ei<events.length&&events[ei].t<=f.t){
     let e=events[ei++];if(e.decision){if(!last||e.t>last.t)intent=true;continue;}
     const r=e.row,token=JSON.stringify(r.token);
     if(r.kind==='dispatch-return'&&movement.has(r.normalizedRequest?.type)){if(!last||e.t>last.t)intent=true;if(r.admitted&&!r.threw)active.add(token);}
     if(['completion','censored'].includes(r.kind)&&active.has(token)){if(!last||e.t>last.t)intent=true;active.delete(token);}
    }
    while(bi<bodies.length&&bodies[bi].t<=f.t)body=bodies[bi++];
    const o={t:f.t,position:f.position,awake:f.awake,locomotorIntent:intent};
    if(!o.awake||o.locomotorIntent||last&&o.t-last.t!==15){cancel();period=false;last=o;continue;}
    if(!period){
     period=true;inc(stats,'neutral-periods');
     if(!body||o.t-body.t>600||!dims.every(k=>typeof body.body?.[k]==='string')){inc(stats,'missing-context');last=o;continue;}
     const context=Object.fromEntries(dims.map(k=>[k,body.body[k]])),prediction=model.predict({...scope,at:o.t,context});
     a(prediction&&body.t<=o.t);checks++;w={begin:o.t,context,prediction,frames:[o],bodyAt:body.t};last=o;continue;
    }
    if(w){
     w.frames.push(o);
     if(w.frames.length===5){
      const steps=w.frames.slice(1).map((x,i)=>Math.hypot(x.position.x-w.frames[i].position.x,x.position.y-w.frames[i].position.y));
      const first=w.frames[0],end=w.frames.at(-1),net=Math.hypot(end.position.x-first.position.x,end.position.y-first.position.y),path=steps.reduce((a,b)=>a+b,0),discrepancy=steps.every(x=>x>=.6)&&net>=8&&net/path>=.9;
      a(w.frames.every((x,i)=>x.awake&&!x.locomotorIntent&&(i===0||x.t===w.frames[i-1].t+15)));a.equal(end.t-w.begin,60);checks+=2;
      const p0=w.prediction.global,p1=w.prediction.contextual,l0=loss(p0,discrepancy),l1=loss(p1,discrepancy),b0=(p0-Number(discrepancy))**2,b1=(p1-Number(discrepancy))**2;
      inc(stats,'scored');inc(stats,discrepancy?'discrepancy':'below-threshold');inc(stats,'globalLoss',l0);inc(stats,'contextLoss',l1);inc(stats,'globalBrier',b0);inc(stats,'contextBrier',b1);inc(stats,Math.abs(l1-l0)<1e-12?'tie':l1<l0?'better':'worse');if(w.prediction.matches.length)inc(stats,'context-supported');
      contexts.add(JSON.stringify(w.context));
      const rec={...scope,begin:w.begin,end:end.t,context:w.context,discrepancy};a.deepEqual(model.receive(rec),rec);checks++;
      episodes.push({begin:w.begin,end:end.t,bodyAt:w.bodyAt,context:w.context,outcome:discrepancy,net,global:p0,contextual:p1,n:w.prediction.n,matchedDimensions:w.prediction.matches.length,windowHash:hash(w.frames)});
      w=null;
     }
    }
    last=o;
   }
   cancel();model.close();
  }
  actors.push({actor,stats,distinctContexts:contexts.size,episodes});
 }
 runs.push({cohort:p.cohort,mode:p.mode,actors});
}
const out={checks,runs};fs.writeFileSync('expectation-results.json',JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify({checks,runs:runs.map(({cohort,mode,actors})=>({cohort,mode,actors:actors.map(({actor,stats,distinctContexts})=>({actor,stats,distinctContexts}))}))},null,2));
