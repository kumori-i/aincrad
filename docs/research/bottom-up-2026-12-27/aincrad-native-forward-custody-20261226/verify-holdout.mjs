import a from 'node:assert/strict';import fs from 'node:fs';import {classifyNativeOutcome} from './native-counterevidence.mjs';
const r=p=>JSON.parse(fs.readFileSync(p)),norm=o=>JSON.parse(JSON.stringify(o,(k,v)=>k==='worldId'?'<world>':v)),match=(a,b)=>a?.type===b?.type&&a?.targetId===b?.targetId;
const doActive=process.argv.includes('--active');let checks=0;const test=(s,f)=>{f();checks++;console.log('PASS',s)};
const cases=[],reasons={};
const short=c=>c?{actor:c.actorId,start:c.start.elapsed,end:c.end.elapsed,event:c.completion.eventId,request:c.request,result:c.completion.result,outcome:classifyNativeOutcome(c.actorId,c).kind??null}:null;
const contact=(j,g,act)=>j.contacts.find(c=>c.actorId===g.actor&&c.start.elapsed===g.at&&match(c.request,act));
function firstChange(j,actor,target,at){return j.contacts.find(c=>c.actorId===actor&&c.request.targetId===target&&c.start.elapsed>=at&&classifyNativeOutcome(actor,c).kind==='change');}
for(const i of r('panel.json').keys()){
 const re=r('reversed-shadow-'+i+'.json'),st=r('stable-shadow-'+i+'.json');
 test('site '+i+' fixed world pre-switch trajectories identical',()=>{a.deepEqual(re.rows.filter(x=>x.t<3600),st.rows.filter(x=>x.t<3600));a.deepEqual(re.contacts.filter(x=>x.endTick<3600),st.contacts.filter(x=>x.endTick<3600));});
 for(const law of ['reversed','stable']){
  const s=law==='reversed'?re:st;
  test(law+' '+i+' no native proof-retention error and every observed displacement has experiment',()=>{a.deepEqual(s.proofDiagnostics,[]);for(const c of s.contacts.filter(c=>c.completion.result.code==='piece_displaced'))a.ok(c.liveExperiment&&c.liveExperiment.resultObjectId===c.completion.result.resultObjectId);});
  for(const [k,v] of Object.entries(s.stats.reasons))reasons[k]=(reasons[k]??0)+v;
  for(const x of s.contradictions){
    const c=s.contacts.find(c=>c.actorId===x.record.actor&&c.completion.eventId===x.record.event);
    const p=s.contacts.find(c=>c.actorId===x.record.actor&&c.completion.eventId===x.prior.priorEvent);
    a.ok(c&&p);a.equal(classifyNativeOutcome(c.actorId,c).kind,'unchanged');a.equal(classifyNativeOutcome(p.actorId,p).kind,'change');a.equal(c.request.type,p.request.type);a.ok(p.end.elapsed<c.start.elapsed);
  }
  const e={i,law,knownBeforeSwitch:s.accepted.filter(x=>x.kind==='change'&&x.at<60).length,afterSwitch:s.accepted.filter(x=>x.kind==='change'&&x.at>=60).length,contradictions:s.contradictions.map(x=>({actor:x.record.actor,at:x.record.at,verb:x.record.verb,cue:x.record.cue,source:x.record.target,prior:x.prior})),opportunities:s.opportunities.filter(x=>x.eligible).length,stats:s.stats,first:s.first?{t:s.first.t,actor:s.first.actor,at:s.first.at,proposal:s.first.proposal,previouslyTried:s.first.previouslyTried}:null};
  if(!doActive){cases.push(e);continue;}
  const b=r(law+'-active-'+i+'.json'),g=b.first,h=s.first;
  test(law+' '+i+' active proof retention remains clean',()=>{a.deepEqual(b.proofDiagnostics,[]);for(const c of b.contacts.filter(c=>c.completion.result.code==='piece_displaced'))a.ok(c.liveExperiment&&c.liveExperiment.resultObjectId===c.completion.result.resultObjectId);});
  if(!g||!h){test(law+' '+i+' no eligible gate: exact active vs withheld path',()=>{a.equal(g,h);a.deepEqual(b.rows,s.rows);a.deepEqual(b.contacts,s.contacts);a.deepEqual(norm(b.final),norm(s.final));a.deepEqual(b.accepted,s.accepted);a.deepEqual(b.contradictions,s.contradictions)});cases.push({...e,status:'no eligible intervention'});continue;}
  test(law+' '+i+' matched actual gate and pre-gate prefix',()=>{
   for(const k of ['t','at','actor','proposal','choices','currentObjects','physiology','foodEffects','previouslyTried','eligible'])a.deepEqual(norm(g[k]),norm(h[k]));
   a.deepEqual(b.rows.filter(x=>x.t<g.t),s.rows.filter(x=>x.t<g.t));a.deepEqual(b.contacts.filter(x=>x.endTick<g.t),s.contacts.filter(x=>x.endTick<g.t));
   a.equal(g.candidateChosen,true);a.equal(h.baseMatched,true);a.equal(h.candidateChosen,false);a.equal(g.need,'understanding');
  });
  const rev=g.proposal.question,evidence=g.proposal.evidence;
  const old=b.contacts.find(c=>c.actorId===g.actor&&c.completion.eventId===rev.prior),bad=b.contacts.find(c=>c.actorId===g.actor&&c.completion.eventId===rev.event);
  test(law+' '+i+' owned earlier positive and paid contrary',()=>{a.ok(old&&bad);a.equal(classifyNativeOutcome(g.actor,old).kind,'change');a.equal(classifyNativeOutcome(g.actor,bad).kind,'unchanged');a.equal(old.request.type,bad.request.type);a.ok(old.end.elapsed<bad.start.elapsed)});
  const own=evidence?b.contacts.find(c=>c.actorId===g.actor&&c.completion.eventId===evidence.event):null;
  if(g.proposal.kind==='known-reuse')test(law+' '+i+' verified new method prior to distinct target',()=>{a.ok(own);a.equal(classifyNativeOutcome(g.actor,own).kind,'change');a.equal(own.request.type,g.actual.type);a.notEqual(own.request.targetId,g.actual.targetId);a.notEqual(own.request.type,old.request.type);a.ok(own.end.elapsed<g.at);a.ok(g.proposal.gap>0&&g.proposal.gap<1.5)});
  const act=contact(b,g,g.actual),ctl=contact(s,h,h.actual),ac=firstChange(b,g.actor,g.actual.targetId,g.at),sc=firstChange(s,g.actor,g.actual.targetId,g.at);
  test(law+' '+i+' changed choice admitted and paid',()=>{a.ok(act&&ctl);a.ok(act.dispatch.admitted&&ctl.dispatch.admitted);a.ok(act.completion.result.durationSeconds>0&&ctl.completion.result.durationSeconds>0)});
  cases.push({...e,status:act&&classifyNativeOutcome(g.actor,act).kind==='change'?'verified physical result':'changed choice without verified result',kind:g.proposal.kind,previous:short(old),contrary:short(bad),newMethod:short(own),active:short(act),withheld:short(ctl),activeFirst:short(ac),withheldFirst:short(sc),delta:ac&&sc?sc.end.elapsed-ac.end.elapsed:null,controlCensored:!sc});
 }
}
const out={checks,reasons,cases};fs.writeFileSync(doActive?'summary.json':'shadow-summary.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
