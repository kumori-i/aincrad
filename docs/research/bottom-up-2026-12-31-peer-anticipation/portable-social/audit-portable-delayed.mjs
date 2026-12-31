import fs from 'node:fs';import a from 'node:assert/strict';import {createDelayedSocialMemory} from './delayed-social-memory.mjs';
import {immediateOwnRefusal} from './refusal-proof.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const site=Number(process.argv[2]??0),j=read(site===0?'../../native-local-contact/live-radial/unified-unified-shadow-0.json':'../../native-local-contact/holdout/unified-unified-shadow-1.json'),earlier=read('../peer-anticipation-'+site+'-results.json'),queries=new Map(earlier.reports.map(({validation,...r})=>[r.actor+':'+r.t,r]));
const models=new Map(),current=new Map(),active=new Map(),scopes=new Map(),out=[],counts={},registered=[],hypotheses=[];let i=0,d=0,checks=0;
const rows=[...j.rows].sort((a,b)=>a.t-b.t||a.row.recordSequence-b.row.recordSequence),decisions=[...j.decisions].sort((a,b)=>a.t-b.t);
const rowGroups=Object.groupBy(j.rows,x=>x.actorId+':'+x.t);
const key=t=>JSON.stringify(t),modelKey=s=>JSON.stringify([s.actor,s.session,s.epoch,s.scene]);
for(const f of j.frames){
 while(i<rows.length&&rows[i].t<=f.t){const x=rows[i++],r=x.row,t=r.token;scopes.set(x.actorId,t);if(!active.has(x.actorId))active.set(x.actorId,new Map());const m=active.get(x.actorId),k=key(t);
  if(r.kind==='dispatch-return'&&r.admitted&&r.normalizedRequest?.targetId)m.set(k,r.normalizedRequest.targetId);
  if(r.kind==='completion'||r.kind==='censored')m.delete(k);
 }
 while(d<decisions.length&&decisions[d].t<=f.t){const x=decisions[d++],rs=rowGroups[x.actor+':'+x.t]??[],b=rs.filter(z=>z.row.kind==='request'),c=rs.filter(z=>z.row.kind==='completion'&&JSON.stringify(z.row.request)===JSON.stringify(x.action)),ds=rs.filter(z=>z.row.kind==='dispatch-return');let proof=null;
 if(b.length===1&&c.length===1&&ds.length===1)proof={begin:b[0].row,completion:c[0].row,dispatch:ds[0].row};
 current.get(x.actor)?.ownAction(x,proof);}
 const token=scopes.get(f.actor);if(!token||token.epoch!==f.epoch){inc(counts,'no-own-scope');continue;}
 const scope={actor:f.actor,session:token.session,epoch:f.epoch,scene:f.scene},k=modelKey(scope);
 if(!models.has(k)){const old=current.get(f.actor);if(old)old.close();models.set(k,createDelayedSocialMemory(scope,{attestRefusal:immediateOwnRefusal}));current.set(f.actor,models.get(k));}
 const m=models.get(k),z=m.frame(f);for(const r of z){out.push(r);hypotheses.push({reason:'visible-custody-transition',observer:r.actor,peer:r.peer,epoch:r.epoch,scene:r.scene,t:r.t,at:r.at,source:r.source,cue:r.cue,effect:'custody-observed',provenance:'tentative-observation',motor:null,delayed:true});}
 const q=queries.get(f.actor+':'+f.t);if(q){const activeTargets=[...(active.get(f.actor)?.values()??[])],r=m.register(q,f,activeTargets);inc(counts,r?'registered':'rejected');if(r)registered.push({r,ownActiveTargets:activeTargets});}
}
const modelStats=[...models].map(([k,m])=>({scope:k,stats:m.stats()}));
const results=out.map(r=>{const before=earlier.reports.find(x=>x.actor===r.actor&&x.t===r.queryT&&x.peer===r.peer),v=before?.validation;
 const correct=v?.target===r.source&&v.actualOutcome==='custody-acquired';inc(counts,correct?'original-receipt-corroborates':'later-state-not-established-original');
 if(r.contradiction)inc(counts,'observed-contradiction');a(r.t>r.queryT&&r.delayTicks>=0);checks++;
 return {r,validation:v??null,originalCorroborated:correct};
});
const result={site,checks,counts,stats:modelStats,registered,results,hypotheses};fs.writeFileSync('delayed-refusal-'+site+'-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({site,checks,counts,stats:modelStats,results:results.map(({r,originalCorroborated})=>({actor:r.actor,peer:r.peer,source:r.source,query:r.queryT,disappearance:r.disappearance.t,observed:r.t,delay:r.delayTicks,expected:r.expected,contradiction:r.contradiction,nonphysicalRefusals:r.nonphysicalRefusals,originalCorroborated}))},null,2));
