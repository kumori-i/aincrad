import fs from 'node:fs';import a from 'node:assert/strict';import {createAvailabilityMemory} from './availability-memory.mjs';import {accessOpportunity} from './access-code-blind.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),ref=read('code-blind-results.json'),out={checks:0,sites:[]};
for(const i of [0,1]){
 const j=read('../native-agency-fresh/shadow/unified-unified-shadow-'+i+'.json'),model=new Map(),events=ref.sites[i].prior,counts={},choices=[];let event=0;
 const key=s=>JSON.stringify([s.actor,s.session,s.epoch,s.scene]),get=s=>{const k=key(s);if(!model.has(k))model.set(k,createAvailabilityMemory(s,(_,r)=>r));return model.get(k)};
 for(const [k,m] of j.menus.entries()){
  const b=j.menuBodies[k];while(event<events.length&&events[event].observedAt<m.t){const r=events[event++],s={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene};a.deepEqual(get(s).receive(r),r);out.checks++;}
  const token=j.rows.filter(x=>x.actorId===m.view.actor&&x.row.token.epoch===m.view.epoch&&x.t<=m.t).at(-1)?.row.token;
  const scope=token&&{actor:token.actor,session:token.session,epoch:token.epoch,scene:m.view.scene},f=j.frames.findLast(x=>x.actor===m.view.actor&&x.t<m.t);
  const prior=scope&&m.trace.choices[0]?.action.targetId?get(scope).prior({...scope,target:m.trace.choices[0].action.targetId,t:m.t,at:m.at}):[];
  const z=accessOpportunity(m,b.body,b.lifecycle,scope,prior,f,j.intentionEvents);counts[z.reason]=(counts[z.reason]??0)+1;
  if(z.reason==='eligible')choices.push({actor:m.view.actor,t:m.t,offer:z});
 }
 a.deepEqual(counts,ref.sites[i].counts);a.deepEqual(choices,ref.sites[i].choices);out.checks+=2;
 out.sites.push({i,counts,choices:choices.length,scopes:[...model].map(([key,m])=>({key,records:m.inspect()}))});
}
fs.writeFileSync('availability-memory-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks:out.checks,sites:out.sites.map(s=>({i:s.i,choices:s.choices,scopes:s.scopes.length}))},null,2));
