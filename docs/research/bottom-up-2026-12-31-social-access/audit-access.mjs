import fs from 'node:fs';import a from 'node:assert/strict';import {attestAccess,accessOpportunity} from './social-access.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k)=>o[k]=(o[k]??0)+1;
const out={sites:[],checks:0};
for(const i of [0,1]){
 const j=read('../native-agency-fresh/shadow/unified-unified-shadow-'+i+'.json'),groups=Object.groupBy(j.frames,x=>x.actor),prior=[],rejected=[],choices=[],counts={};
 for(const c of j.contacts.filter(c=>c.completion.result.code==='HELD_BY_ANOTHER')){
  const f=groups[c.actorId].find(f=>f.t>=c.endTick&&f.t-c.endTick<=15),r=attestAccess(c,f);
  if(r)prior.push(r);else rejected.push({actor:c.actorId,t:c.t,target:c.request.targetId,end:c.endTick,frame:f?.t});
 }
 prior.sort((a,b)=>a.observedAt-b.observedAt);
 for(const [k,m] of j.menus.entries()){
  const b=j.menuBodies[k];a.equal(b.t,m.t);a.equal(b.actor,m.view.actor);out.checks+=2;
  const scope=j.rows.filter(x=>x.actorId===m.view.actor&&x.row.token.epoch===m.view.epoch&&x.t<=m.t).at(-1)?.row.token;
  const f=groups[m.view.actor].findLast(x=>x.t<m.t),z=accessOpportunity(m,b.body,b.lifecycle,scope,prior,f,j.intentionEvents);inc(counts,z.reason);
  if(z.reason!=='eligible')continue;
  a.equal(accessOpportunity(m,b.body,b.lifecycle,scope,[],f,j.intentionEvents).reason,'no-own-distinct-access-experience');
  a.equal(accessOpportunity(m,b.body,b.lifecycle,scope,prior,{...f,grips:[]},j.intentionEvents).reason,'not-currently-visible-held');out.checks+=2;
  const rows=j.rows.filter(r=>r.t===m.t&&r.actorId===m.view.actor);choices.push({actor:m.view.actor,t:m.t,offer:z,control:m.actual,rows:rows.map(r=>r.row)});
 }
 out.sites.push({i,prior,rejected,counts,choices});
}
fs.writeFileSync('access-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks:out.checks,sites:out.sites.map(s=>({i:s.i,prior:s.prior.length,rejected:s.rejected.length,counts:s.counts,choices:s.choices.map(c=>({actor:c.actor,t:c.t,base:c.control,alternative:c.offer.choice.action,evidence:c.offer.evidence,grip:c.offer.grip,rows:c.rows.map(r=>({kind:r.kind,code:r.result?.code}))}))}))},null,2));
