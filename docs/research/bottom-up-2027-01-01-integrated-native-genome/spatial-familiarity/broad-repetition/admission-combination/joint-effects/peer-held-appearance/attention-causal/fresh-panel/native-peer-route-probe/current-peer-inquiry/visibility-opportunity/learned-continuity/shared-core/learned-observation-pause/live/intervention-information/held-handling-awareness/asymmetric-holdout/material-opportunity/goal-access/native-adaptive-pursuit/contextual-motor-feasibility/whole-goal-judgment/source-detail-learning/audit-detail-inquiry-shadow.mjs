import fs from 'node:fs';import a from 'node:assert/strict';import {bodyAllows,cue,distance} from './peer-cue.mjs';import {createPrivateSourceOutputMemory} from './private-source-output-memory.mjs';import {sourceDetailInquiry} from './source-detail-inquiry.mjs';
const prior=JSON.parse(fs.readFileSync(process.argv[3])),all=[];let checks=0;
for(const file of process.argv.slice(4)){
 const d=JSON.parse(fs.readFileSync(file)),p=prior.lives.find(x=>x.seed===d.site.ecologySeed);a.ok(p);checks++;const ledger=p.rows.map(x=>x.e).sort((a,b)=>a.completedAt-b.completedAt),scopes=d.heldGestureLive.map(x=>x.scope),models=new Map(),key=x=>JSON.stringify([x.actor,x.session,x.epoch,x.scene]),get=s=>{const k=key(s);if(!models.has(k)){let permit=null;const m=createPrivateSourceOutputMemory({actor:s.actor,session:s.session,epoch:s.epoch,scene:s.scene},(_,e)=>e===permit?e:null);models.set(k,{m,receive(v){permit=v;try{return m.receive(v);}finally{permit=null;}}});}return models.get(k);};
 let ix=0;const reasons={},rows=[];
 for(const m of d.menus.slice().sort((a,b)=>a.at-b.at)){
  while(ix<ledger.length&&ledger[ix].completedAt<m.at){a.equal(get(ledger[ix]).receive(ledger[ix]).reason,'retained-own-source-output');checks++;ix++;}
  const s0=scopes.find(x=>x.actor===m.view.actor&&x.epoch===m.view.epoch),body=d.menuBodies.find(x=>x.actor===m.view.actor&&x.t===m.t);if(!s0||!body)continue;
  const s={...s0,scene:m.view.scene},port=get(s).m,options=m.trace.choices.map((c,i)=>{const o=m.view.objects.find(x=>x.id===c.action?.targetId);return {target:c.action?.targetId??null,motor:c.action?.type,cue:cue(o),detail:typeof o?.appearance?.details==='string'&&o.appearance.details?o.appearance.details:null,score:c.score,admissible:!!o&&o.scene===s.scene&&o.count>0&&o.motion==='still'&&distance(m.view.position,o.position)<=80&&!m.view.inventory.includes(o.id)&&i!==m.trace.sequence&&i!==m.trace.freeHand};});
  const forecasts=options.map(o=>port.read({...s,source:o.target,sourceCue:o.cue,detail:o.detail,motor:o.motor,at:m.at})),alreadyTried=options.map(o=>d.decisions.some(x=>x.actor===s.actor&&x.epoch===s.epoch&&x.t<m.t&&x.action?.targetId===o.target&&x.action.type===o.motor));
  const base=options[0],knownBase=port.inspect().some(e=>e.completedAt<m.at&&e.sourceCue===base?.cue&&e.detail===base?.detail&&e.motor===base?.motor);
  const input={options,forecasts,alreadyTried,bodySafe:bodyAllows(body.body,body.lifecycle),protectedRank:!m.actualMatch||m.trace.selected!==0||m.need!=='understanding'||m.trace.sequence===0||m.trace.freeHand===0,knownBase};
  const z=sourceDetailInquiry(input);reasons[z.reason]=(reasons[z.reason]??0)+1;if(z.reason==='eligible-detail-inquiry'){a.equal(m.trace.choices[z.index].action.targetId,z.target);checks++;rows.push({actor:s.actor,t:m.t,at:m.at,result:z,base:m.trace.choices[0].action,forecast:forecasts[z.index]});}
 }
 const r={seed:d.site.ecologySeed,menus:d.menus.length,reasons,eligible:rows.length,rows};all.push(r);console.log(JSON.stringify(r));
}
const total={checks,sites:all.length,menus:all.reduce((s,x)=>s+x.menus,0),eligible:all.reduce((s,x)=>s+x.eligible,0)};fs.writeFileSync(process.argv[2],JSON.stringify({total,lives:all},null,2)+'\n');console.log(JSON.stringify(total));
