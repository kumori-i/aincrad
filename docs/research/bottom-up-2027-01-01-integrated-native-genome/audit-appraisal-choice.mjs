import fs from 'node:fs';import a from 'node:assert/strict';import {APPRAISAL_RULES as R} from './native/functional-appraisal.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,channels=Object.keys(R.halfLives);
const panel=read('fresh/fresh-panel.json'),out={sites:[],checks:0};
for(let i=0;i<panel.length;i++){
 const path='fresh/fresh-unified-shadow-'+i+'.json';if(!fs.existsSync(path)){out.sites.push({i,status:'pending'});continue;}
 const j=read(path),counts={},eligible=[],allProposals=new Map(j.proposals.map(p=>[p.actor+':'+p.t,p])),agency=new Map(j.agencyOffers.map(p=>[p.actor+':'+p.t,p]));
 for(const [k,m] of j.menus.entries()){
  const b=j.menuBodies[k];a.equal(b.t,m.t);a.equal(b.actor,m.view.actor);out.checks+=2;
  const tok=j.rows.findLast(x=>x.actorId===m.view.actor&&x.row.token.epoch===m.view.epoch&&x.t<=m.t)?.row.token;
  const prior=j.appraisalEvents.filter(e=>e.actor===m.view.actor&&e.epoch===m.view.epoch&&e.session===tok?.session&&e.scene===m.view.scene&&e.at<m.at),last=prior.at(-1);
  const signals=Object.fromEntries(channels.map(c=>[c,last?last.after[c]*2**(-(m.at-last.at)/R.halfLives[c]):0]));
  const recent=channels.filter(c=>{const x=prior.findLast(e=>e.channel===c);return x&&m.at-x.at<=R.halfLives[c];});
  const p=allProposals.get(m.view.actor+':'+m.t),g=agency.get(m.view.actor+':'+m.t);
  const candidates=[...(p?.proposal?.coeligible??[]),...(g?[{module:'agency',kind:'agency-inquiry',index:g.offer.index}]:[])],unique=[...new Set(candidates.map(x=>x.index))];
  inc(counts,'menus');for(const c of recent)inc(counts,'recent:'+c);
  if(!candidates.length){for(const c of recent)inc(counts,'no-existing-alternative:'+c);continue;}
  inc(counts,'existing-proposal');for(const c of recent)inc(counts,'proposal-with:'+c);
  if(unique.length<2)continue;
  inc(counts,'coeligible-different-indices');for(const c of recent)inc(counts,'coeligible-with:'+c);
  eligible.push({actor:m.view.actor,t:m.t,base:m.actual,signals,recent,candidates,choices:unique.map(index=>({index,action:m.trace.choices[index].action,score:m.trace.choices[index].score})),body:b.body,proposal:p?.proposal.kind??null});
 }
 out.sites.push({i,counts,eligible});
}
fs.writeFileSync('appraisal-choice-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks:out.checks,sites:out.sites.map(s=>({...s,eligible:s.eligible?.map(x=>({actor:x.actor,t:x.t,recent:x.recent,candidates:x.candidates}))}))},null,2));
