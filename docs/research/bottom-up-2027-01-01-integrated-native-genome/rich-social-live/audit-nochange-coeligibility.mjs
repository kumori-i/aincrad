// No action activation. Identify whether a social observation supplies a
// distinct decision opportunity beyond the already available own-learning
// proposal. A different result in a social-vs-native test is not evidence
// of social specificity if own evidence already selected the same action.
import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './native-prediction-port.mjs';
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);let checks=0;
const report=JSON.parse(fs.readFileSync('rich-nochange-results.json')),rows=[];
const paths=process.argv.slice(2);
a.equal(paths.length,report.results.length);
for(let i=0;i<paths.length;i++){
 const d=JSON.parse(fs.readFileSync(paths[i])),result=report.results[i];
 a.equal(d.site.ecologySeed,result.summary.seed);checks++;
 for(const {record,validation,menus} of result.records)for(const m of menus.filter(x=>x.offeredAlternatives.length)){
  const proposal=d.proposals.find(x=>x.actor===record.actor&&x.t===m.t),menu=d.menus.find(x=>x.view.actor===record.actor&&x.t===m.t);
  a.ok(menu&&m.t>record.t);checks++;
  const options=m.offeredAlternatives.map(o=>{
   const c=proposal&&same(proposal.proposal.choice?.action,o.action),prior=c?proposal.proposal.proposal?.evidence:null;
   const paid=d.contacts.filter(q=>q.actorId===record.actor&&q.t>=m.t&&q.start.scene===record.scene&&q.request.targetId===record.source).map(q=>({q,r:attest(record.actor,q)}));
   const base=paid.find(({q})=>q.t===m.t),later=paid.find(({r,q})=>q.t>m.t&&same(q.request,o.action)&&r&&['custody-acquired','material-detached'].includes(r.effect));
   return {action:o.action,gap:o.gap,sameExistingProposal:!!c,proposalKind:proposal?.proposal.kind??null,priorOwn:prior,base:base?{request:base.q.request,result:base.q.completion.result.code,truth:base.r}:null,later:later?{t:later.q.t,request:later.q.request,result:later.q.completion.result.code,truth:later.r}:null};
  });
  rows.push({seed:d.site.ecologySeed,arm:d.thermalArm,record,validation,menu:m,options,distinctSocialOpportunity:options.some(x=>!x.sameExistingProposal)});
 }
}
fs.writeFileSync('rich-nochange-coeligibility.json',JSON.stringify({checks,authority:false,rows},null,2)+'\n');
console.log(JSON.stringify(rows.map(x=>({seed:x.seed,arm:x.arm,at:x.menu.at,distinctSocialOpportunity:x.distinctSocialOpportunity,options:x.options.map(o=>({same:o.sameExistingProposal,kind:o.proposalKind,base:o.base?.truth?.effect,later:o.later?.truth?.effect}))}))));
