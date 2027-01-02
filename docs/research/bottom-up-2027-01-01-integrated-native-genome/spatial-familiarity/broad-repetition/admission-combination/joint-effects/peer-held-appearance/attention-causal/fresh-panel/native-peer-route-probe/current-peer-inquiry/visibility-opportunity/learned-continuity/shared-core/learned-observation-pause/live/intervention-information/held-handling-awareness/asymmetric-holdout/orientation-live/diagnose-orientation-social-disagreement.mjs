import fs from 'node:fs';import a from 'node:assert/strict';import {cue,bodyAllows} from './peer-cue.mjs';import {attest} from './native-prediction-port.mjs';
const keys=['actor','session','epoch','scene'],same=(s,x)=>x&&keys.every(k=>s[k]===x[k]),inc=(o,k)=>o[k]=(o[k]??0)+1,contact=new Set(['inspect_object','grasp','pull','strike']),motors=new Set(['inspect_object','strike','pull']);let checks=0;const ok=x=>{a.ok(x);checks++},eq=(x,y)=>{a.deepEqual(x,y);checks++};const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),mem={adaptive:[],raw:[],normalized:[]},counts={},opportunities=[];eq(d.proofDiagnostics.length,0);
 for(const p of d.heldGestureLive)for(const q of p.queries){
  const prev=d.heldHandlingFrames.find(x=>x.actor===q.actor&&x.t===q.start-15),next=d.heldHandlingFrames.find(x=>x.actor===q.actor&&x.t===q.end+15),last=d.heldHandlingFrames.find(x=>x.actor===q.actor&&x.t===q.end),after=d.frames.find(x=>x.actor===q.actor&&x.t===q.end+15);
  if(prev?.peer.visibility!=='still'||next?.peer.visibility!=='still'||!last||!after)continue;ok(last.peer.item.id===q.target&&after.peer?.id===q.peer);
  for(const [name,z] of [['adaptive',q.prediction],['raw',q.raw],['normalized',q.normalized]]){
   if(z.reason!=='tentative-own-pattern-match'||!motors.has(z.motor))continue;
   const events=z.options[0].events;ok(events.every(event=>p.templates.some(r=>r.event===event&&r.end<q.start&&r.motor===z.motor)));
   mem[name].push({...p.scope,scene:last.scene,peer:q.peer,target:q.target,cue:cue(last.peer.item),motor:z.motor,t:after.t,at:after.at,events,expert:q.expert.selected});
  }
 }
 for(const q of d.sampleQueries){
  const m=d.menus.find(y=>y.t===q.t&&y.view.actor===q.actor),b=d.menuBodies.find(y=>y.t===q.t&&y.actor===q.actor);if(!m||!b||q.reason==='eligible'||!m.actualMatch||m.need!=='understanding'||m.trace.selected!==0||m.trace.sequence===0||m.trace.freeHand===0||!bodyAllows(b.body,b.lifecycle))continue;
  const s=q.scope,base=m.trace.choices[0],v=m.view;if(!contact.has(base.action?.type))continue;const baseCue=cue(v.objects.find(x=>x.id===base.action.targetId&&x.scene===s.scene)),prior=d.contacts.filter(x=>x.actorId===q.actor&&x.endTick<q.t).map(x=>attest(q.actor,x)).filter(r=>same(s,r));
  if(baseCue&&prior.some(r=>r.cue===baseCue&&r.motor===base.action.type&&['custody-acquired','material-detached'].includes(r.effect)))continue;
  const attempts=d.decisions.filter(x=>x.actor===q.actor&&x.epoch===s.epoch&&x.t<q.t&&motors.has(x.action?.type)).map(x=>{const menu=d.menus.find(y=>y.t===x.t&&y.view.actor===q.actor&&y.view.scene===s.scene);if(!menu)return null;const o=menu.view.objects.find(y=>y.id===x.action.targetId&&y.scene===s.scene);return {motor:x.action.type,target:x.action.targetId,cue:cue(o)};}).filter(Boolean);
  const choices={adaptive:[],raw:[],normalized:[]};
  for(const [index,c] of m.trace.choices.entries()){
   if(!index||index===m.trace.sequence||index===m.trace.freeHand||!motors.has(c.action?.type)||!v.inventory.includes(c.action.targetId))continue;
   const gap=base.score-c.score,os=v.objects.filter(x=>x.id===c.action.targetId&&x.scene===s.scene),o=os[0],k=cue(o);if(!(gap>0&&gap<1.5)||os.length!==1||!k)continue;
   if(attempts.some(x=>x.motor===c.action.type&&(x.target===o.id||x.cue===k||x.cue===null))||prior.some(x=>x.motor===c.action.type&&x.cue===k))continue;
   for(const name of Object.keys(mem)){
    const w=mem[name].findLast(x=>same(s,x)&&x.t<q.t&&q.t-x.t<=3600&&x.motor===c.action.type&&x.cue===k&&x.target!==o.id);
    if(w)choices[name].push({index,gap,action:c.action,witness:w});
   }
  }
  for(const name of Object.keys(choices)){choices[name].sort((a,b)=>a.gap-b.gap||a.index-b.index);if(choices[name].length)inc(counts,name+'-eligible');}
  if(Object.values(choices).some(x=>x.length)){const adaptive=choices.adaptive[0],raw=choices.raw[0],normalized=choices.normalized[0];if(adaptive&&!raw)inc(counts,'adaptive-only-vs-raw');if(raw&&!adaptive)inc(counts,'raw-only-vs-adaptive');opportunities.push({scope:s,t:q.t,at:m.at,ordinary:m.actual,adaptive:adaptive??null,raw:raw??null,normalized:normalized??null,authority:false});}
 }
 out.push({seed:d.site.ecologySeed,records:Object.fromEntries(Object.entries(mem).map(([k,v])=>[k,v.length])),counts,opportunities});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,records:x.records,counts:x.counts,opportunities:x.opportunities.length}))}));
