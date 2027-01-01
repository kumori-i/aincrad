import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {cue} from './peer-cue.mjs';
const key=x=>JSON.stringify(x),inc=(o,k)=>o[k]=(o[k]??0)+1,hash=x=>createHash('sha256').update(key(x)).digest('hex');
const files=['../native-seeded-long/fresh/seeded-long-0.json','../native-seeded-habitat/fresh/seeded-admission-withheld-1.json','../native-repeated-source/fresh/repeated-admission-withheld-0.json','../native-repeated-source/fresh/repeated-admission-withheld-1.json'];
const results=[];let checks=0;
for(const file of files){
 const j=JSON.parse(fs.readFileSync(file,'utf8')),groups=new Map(),counts={},qualified=[],contexts={},contrasts=[];
 a.equal(j.proofDiagnostics.length,0);checks++;
 for(const x of j.rows){const k=key(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
 for(const rs of groups.values()){
  const req=rs.filter(x=>x.row.kind==='request'),disp=rs.filter(x=>x.row.kind==='dispatch-return'),cs=rs.filter(x=>x.row.kind==='completion'&&x.row.request?.type==='sample');
  if(cs.length!==1)continue;
  inc(counts,'sample-completions');if(req.length!==1||disp.length!==1){inc(counts,'missing-capture');continue;}
  const b=req[0],d=disp[0].row,c=cs[0].row,t=c.token,r=c.result;
  if(!rs.every(x=>x.actorId===t.actor)||d.admitted!==true||d.threw!==false||c.link!=='exact-active-or-synchronous-request'||r?.ok!==true||r.code!=='SWALLOWED'||!r.ingestionId||!(r.durationSeconds>0&&r.durationSeconds<=c.end.at-b.row.start.at+1e-8)||!(b.row.recordSequence<d.recordSequence&&d.recordSequence<c.recordSequence)||key(d.normalizedRequest)!==key(c.request)||b.row.start.scene!==c.end.scene||b.row.start.epoch!==t.epoch||c.end.epoch!==t.epoch){inc(counts,'unqualified-sample');continue;}
  const ms=j.menus.filter(m=>m.t===b.t&&m.view.actor===t.actor&&m.view.epoch===t.epoch&&m.at===b.row.start.at&&m.actualMatch===true&&key(m.actual)===key(c.request));
  if(ms.length!==1){inc(counts,'no-exact-sample-menu');continue;}
  const v=ms[0].view,os=v.objects.filter(o=>o.id===c.request.targetId&&o.scene===v.scene);
  if(v.scene!==c.end.scene||!v.inventory.includes(c.request.targetId)||os.length!==1||!cue(os[0])||typeof os[0].appearance.smell!=='string'||!os[0].appearance.smell.length){inc(counts,'unknown-local-context');continue;}
  const effects=j.chainReceipts.filter(x=>{const z=x.record;return z.actor===t.actor&&z.session===t.session&&z.epoch===t.epoch&&z.scene===v.scene&&z.secondEvent===c.eventId&&z.outputTarget===c.request.targetId&&z.ingestionId===r.ingestionId&&z.sampledAt===c.end.at&&z.recognizedAt>z.sampledAt;}).map(x=>x.record);
  if(!effects.length){inc(counts,'no-qualified-later-feedback');continue;}
  if(!effects.every(z=>z.outputCue===cue(os[0]))){inc(counts,'changed-visual-context');continue;}checks++;
  const ex={actor:t.actor,session:t.session,epoch:t.epoch,scene:v.scene,at:b.row.start.at,event:c.eventId,output:c.request.targetId,visual:cue(os[0]),odor:os[0].appearance.smell,ingestion:r.ingestionId,feedback:effects.map(z=>({at:z.recognizedAt,event:z.recognitionEvent,effect:z.effect,hunger:z.hunger,energy:z.energy,thirst:z.thirst,pain:z.pain}))};qualified.push(ex);
  const k=key([ex.visual,ex.odor]),ctx=contexts[k]??={samples:0,outcomes:{}};ctx.samples++;for(const f of ex.feedback)inc(ctx.outcomes,f.effect);
 }
 for(const q of qualified){
  const prior=qualified.filter(p=>['actor','session','epoch','scene','visual'].every(k=>p[k]===q[k])&&p.ingestion!==q.ingestion&&p.odor!==q.odor&&p.feedback.some(f=>f.at<q.at));
  if(prior.length)contrasts.push({current:q,prior:prior.map(p=>({...p,feedback:p.feedback.filter(f=>f.at<q.at)}))});
 }
 results.push({file,counts,qualified:qualified.length,contextCounts:contexts,contrasts,recordsHash:hash(qualified)});
 console.log(JSON.stringify({file,counts,qualified:qualified.length,contextCount:Object.keys(contexts).length,contrasts:contrasts.length}));
}
fs.writeFileSync('ordinary-context-results.json',JSON.stringify({checks,results},null,2)+'\n');
