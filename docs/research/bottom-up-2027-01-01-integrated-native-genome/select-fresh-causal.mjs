import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const hs=[900,900,480,480],groups=[['peer-inquiry','peer-motion'],['acquisition','continuation','intention'],['predictive-curiosity','agency'],['custody-reuse','detach-reuse']];
const inputs=[],options=[];
for(let i=0;i<hs.length;i++){
 const j=read('fresh/fresh-unified-shadow-'+i+'.json');a.equal(j.seconds,hs[i]);a.equal(j.proofDiagnostics.length,0);
 const p=j.proposals.map(q=>{a.equal(q.selected,0);return {site:i,t:q.t,actor:q.actor,kind:q.proposal.kind,base:q.base.action,offer:q.proposal.choice.action,evidenceHash:hash(q.proposal)};});
 for(const q of j.agencyOffers){a.equal(q.activation,'shadow');p.push({site:i,t:q.t,actor:q.actor,kind:'agency',base:q.base.action,offer:q.offer.choice.action,evidenceHash:hash(q.offer)});}
 inputs.push({site:i,seconds:j.seconds,proposals:p.length,hash:hash(p)});
 options.push(...p.filter(q=>groups.some(g=>g.includes(q.kind))));
}
options.sort((x,y)=>groups.findIndex(g=>g.includes(x.kind))-groups.findIndex(g=>g.includes(y.kind))||x.site-y.site||x.t-y.t);
const selected=options[0]??null;
const horizon=selected?Math.min(hs[selected.site],Math.ceil((selected.t/60+120)/60)*60):null;
const out={inputs,counts:Object.fromEntries(groups.flat().map(k=>[k,options.filter(x=>x.kind===k).length])),selected,horizon};
fs.writeFileSync('fresh-causal-selection.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
