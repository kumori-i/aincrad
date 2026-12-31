import fs from 'node:fs';import a from 'node:assert/strict';import {attestAccess,accessOpportunity} from './access-code-blind.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),ref=read('access-results.json'),out={sites:[],checks:0};
for(const i of [0,1]){
 const j=read('../native-agency-fresh/shadow/unified-unified-shadow-'+i+'.json'),prior=[],counts={},choices=[];
 for(const c of j.contacts){
  const f=j.frames.find(f=>f.actor===c.actorId&&f.t>=c.endTick&&f.t-c.endTick<=15);
  const masked=structuredClone(c);delete masked.completion.result.code;delete masked.dispatch.result.code;
  const r=attestAccess(masked,f);if(r)prior.push(r);
 }
 prior.sort((a,b)=>a.observedAt-b.observedAt);
 a.deepEqual(prior,ref.sites[i].prior);out.checks++;
 for(const [k,m] of j.menus.entries()){
  const b=j.menuBodies[k],scope=j.rows.filter(x=>x.actorId===m.view.actor&&x.row.token.epoch===m.view.epoch&&x.t<=m.t).at(-1)?.row.token;
  const f=j.frames.findLast(x=>x.actor===m.view.actor&&x.t<m.t),z=accessOpportunity(m,b.body,b.lifecycle,scope,prior,f,j.intentionEvents);counts[z.reason]=(counts[z.reason]??0)+1;
  if(z.reason==='eligible')choices.push({actor:m.view.actor,t:m.t,offer:z});
 }
 a.deepEqual(counts,ref.sites[i].counts);a.deepEqual(choices,ref.sites[i].choices.map(({actor,t,offer})=>({actor,t,offer})));out.checks+=2;
 out.sites.push({i,allContacts:j.contacts.length,prior,counts,choices});
}
fs.writeFileSync('code-blind-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks:out.checks,sites:out.sites.map(s=>({i:s.i,allContacts:s.allContacts,prior:s.prior.length,choices:s.choices.length}))},null,2));
